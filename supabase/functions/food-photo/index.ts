/**
 * Yemek fotoğrafı → besin listesi (Supabase Edge Function, Deno).
 *
 * Fotoğraftaki besinleri tanır, her birine tahmini bir miktar ve değer verir.
 * Sonuç uygulamada kullanıcıya gösterilir; kullanıcı değiştirmeden hiçbir şey
 * kaydedilmez. Anahtar yalnızca bu işlevin ortam değişkeninde durur.
 *
 * Dağıtım (bir kez, geliştirici makinesinde):
 *   supabase functions deploy food-photo
 *
 * `verify_jwt` açık: yalnızca oturum açmış kullanıcılar çağırabilir.
 */

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const MODEL = Deno.env.get('FOOD_MODEL') ?? 'claude-haiku-5-5';

/** Yaklaşık 4,5 MB'lık bir görsel (base64 büyütmesi dahil). */
const MAX_IMAGE_CHARS = 6_000_000;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_ITEMS = 12;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM = [
  'Sen bir beslenme yardımcısısın. Fotoğraftaki yiyecek ve içecekleri tanı.',
  'Her biri için porsiyonun tahmini miktarını ver: katı besinler için gram (g),',
  'sıvılar için mililitre (ml), yumurta, dilim, adet gibi sayılabilir şeyler için adet.',
  'Değerleri (kcal, protein p, karbonhidrat c, yağ f — gram cinsinden) o tahmini miktara göre ver.',
  'Emin olmadığın bir şeyi uydurma; belirsizse en olası besini yaz. Fotoğrafta yiyecek',
  'yoksa boş liste döndür. Domates ve salatalık gibi birlikte görünen besinleri ayrı ayrı yaz.',
  'Sonucu yalnızca report_foods aracıyla bildir.',
].join(' ');

/**
 * Besin adlarının yazılacağı dil. İstemci `lang` gönderir (uygulamanın arayüz
 * dili); beyaz listede yoksa ya da hiç gönderilmezse (eski istemci) Türkçe.
 * Birim değerleri ('g' | 'ml' | 'adet') her dilde aynı kalır — veri anahtarıdır.
 */
const LANG_NAMES: Record<string, string> = {
  tr: 'Türkçe',
  en: 'İngilizce',
  de: 'Almanca',
  es: 'İspanyolca',
  ar: 'Arapça',
  zh: 'basitleştirilmiş Çince',
  ja: 'Japonca',
};

function langOf(raw: unknown): string {
  return typeof raw === 'string' && raw in LANG_NAMES ? raw : 'tr';
}

/** Türkçede eski talimat aynen kalır; diğer dillerde ad dili eklenir. */
function systemFor(lang: string): string {
  if (lang === 'tr') return SYSTEM;
  return `${SYSTEM} Besin adlarını ${LANG_NAMES[lang]} yaz.`;
}

function reportTool(lang: string) {
  return {
    ...REPORT_TOOL,
    input_schema: {
      ...REPORT_TOOL.input_schema,
      properties: {
        items: {
          ...REPORT_TOOL.input_schema.properties.items,
          items: {
            ...REPORT_TOOL.input_schema.properties.items.items,
            properties: {
              ...REPORT_TOOL.input_schema.properties.items.items.properties,
              name: {
                type: 'string',
                maxLength: 80,
                description: `Besinin ${LANG_NAMES[lang]} adı`,
              },
            },
          },
        },
      },
    },
  };
}

const REPORT_TOOL = {
  name: 'report_foods',
  description: 'Fotoğraftaki besinleri, tahmini miktarları ve besin değerleriyle bildirir.',
  input_schema: {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        maxItems: MAX_ITEMS,
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 80, description: 'Besinin Türkçe adı' },
            amount: { type: 'number', minimum: 0, maximum: 5000 },
            unit: { type: 'string', enum: ['g', 'ml', 'adet'] },
            kcal: { type: 'number', minimum: 0, maximum: 3000 },
            p: { type: 'number', minimum: 0, maximum: 500 },
            c: { type: 'number', minimum: 0, maximum: 500 },
            f: { type: 'number', minimum: 0, maximum: 500 },
          },
          required: ['name', 'amount', 'unit', 'kcal', 'p', 'c', 'f'],
          additionalProperties: false,
        },
      },
    },
    required: ['items'],
    additionalProperties: false,
  },
} as const;

type Item = {
  name: string;
  amount: number;
  unit: 'g' | 'ml' | 'adet';
  kcal: number;
  p: number;
  c: number;
  f: number;
};

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** Modelden gelen her alanı yeniden doğrular; bozuk satırları atar. */
function sanitize(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return [];
  const num = (v: unknown, max: number) => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
  };
  const out: Item[] = [];
  for (const r of raw.slice(0, MAX_ITEMS)) {
    const o = (r ?? {}) as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 80) : '';
    const unit = o.unit === 'g' || o.unit === 'ml' || o.unit === 'adet' ? o.unit : null;
    const amount = num(o.amount, 5000);
    const kcal = num(o.kcal, 3000);
    const p = num(o.p, 500);
    const c = num(o.c, 500);
    const f = num(o.f, 500);
    if (!name || !unit || amount == null || kcal == null || p == null || c == null || f == null) continue;
    out.push({ name, amount, unit, kcal, p, c, f });
  }
  return out;
}

/**
 * Oturum açmış gerçek kullanıcı mı? `verify_jwt` tek başına yetmiyor: uygulamadaki
 * herkese açık anahtar da geçerli sayılıyor ve API kredisini harcayabiliyordu.
 */
async function userId(req: Request): Promise<string | null> {
  const url = Deno.env.get('SUPABASE_URL');
  const authorization = req.headers.get('Authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  if (!url || !authorization.startsWith('Bearer ')) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { Authorization: authorization, apikey } });
    if (!res.ok) return null;
    const id = (await res.json())?.id;
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
}

/**
 * Günlük kullanım hakkı (supabase/schema.sql, take_ai_quota). Sayacı
 * yalnızca sunucu artırır; sayaç okunamazsa model çağrılmaz. Servis anahtarını
 * Supabase bu ortama kendisi koyar.
 */
async function takeQuota(user: string, kind: 'chat' | 'photo' | 'analyze'): Promise<Response | null> {
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  try {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/take_ai_quota`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${service}`,
        apikey: service,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_user: user, p_kind: kind }),
    });
    if (!res.ok) return json(502, { error: 'quota_unavailable' });
    return (await res.json()) === true ? null : json(403, { error: 'daily_limit' });
  } catch {
    return json(502, { error: 'quota_unavailable' });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'Yalnızca POST' });

  const user = await userId(req);
  if (!user) return json(401, { error: 'no_session' });

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json(503, { error: 'not_configured' });

  let body: {
    image?: unknown;
    mime?: unknown;
    name?: unknown;
    amount?: unknown;
    unit?: unknown;
    lang?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Gövde JSON olmalı' });
  }
  const lang = langOf(body.lang);

  /*
   * İki kullanım: fotoğraf (image + mime) ya da yalnızca ad + miktar. Ad modu,
   * kullanıcı fotoğraftaki bir besinin adını değiştirip havuzda olmayan bir ad
   * yazdığında o adın, verilen miktara göre değerlerini tahmin eder.
   */
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  let content: unknown[];
  if (name) {
    const amount = Number(body.amount);
    const unit = body.unit;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 5000 || (unit !== 'g' && unit !== 'ml' && unit !== 'adet')) {
      return json(400, { error: 'bad_amount', detail: 'Miktar ya da birim geçersiz' });
    }
    content = [
      {
        type: 'text',
        text: `"${name}" besini için ${amount} ${unit} miktarındaki besin değerlerini report_foods aracıyla bildir. Tek öğe döndür ve adını "${name}" olarak yaz.`,
      },
    ];
  } else {
    const mime = typeof body.mime === 'string' ? body.mime : '';
    const image = typeof body.image === 'string' ? body.image : '';
    if (!ALLOWED_MIME.includes(mime)) {
      return json(400, { error: 'bad_format', detail: 'Yalnızca JPEG, PNG, WebP ya da GIF' });
    }
    if (!image || image.length > MAX_IMAGE_CHARS) {
      return json(413, { error: 'too_large', detail: 'Fotoğraf çok büyük; daha küçük bir görsel seç' });
    }
    content = [
      { type: 'image', source: { type: 'base64', media_type: mime, data: image } },
      { type: 'text', text: 'Bu öğündeki besinleri report_foods aracıyla bildir.' },
    ];
  }

  const denied = await takeQuota(user, name ? 'analyze' : 'photo');
  if (denied) return denied;

  let upstream: Response;
  try {
    upstream = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1200,
        output_config: { effort: 'low' },
        system: systemFor(lang),
        tools: [lang === 'tr' ? REPORT_TOOL : reportTool(lang)],
        messages: [{ role: 'user', content }],
      }),
    });
  } catch (e) {
    return json(502, { error: 'upstream_unreachable', detail: String(e) });
  }

  if (!upstream.ok) {
    return json(upstream.status === 429 ? 429 : 502, {
      error: upstream.status === 429 ? 'rate_limited' : 'upstream_error',
      status: upstream.status,
    });
  }

  const data = await upstream.json();
  const blocks: unknown[] = Array.isArray(data?.content) ? data.content : [];
  const call = blocks.find(
    (b) => typeof b === 'object' && b !== null && (b as { type?: string }).type === 'tool_use'
  ) as { name?: string; input?: { items?: unknown } } | undefined;

  if (!call || call.name !== 'report_foods') {
    return json(200, { items: [] });
  }
  const items = sanitize(call.input?.items);
  // Ad modunda sonuç tek öğe ve kullanıcının yazdığı addır.
  return json(200, { items: name ? items.slice(0, 1).map((i) => ({ ...i, name })) : items });
});
