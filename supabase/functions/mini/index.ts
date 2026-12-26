/**
 * Mini'nin beyni — Supabase Edge Function (Deno).
 *
 * Neden burada: Anthropic API anahtarı uygulamanın içine konamaz. Uygulama
 * paketi kullanıcının cihazında durur; içine gömülen anahtarı APK'yı açan
 * okur ve fatura bize yazılır. `EXPO_PUBLIC_*` değişkenleri de pakete gömülür,
 * onlar da gizli değildir. Bu yüzden anahtar yalnızca burada, Supabase'in
 * ortam değişkeninde durur; istemci kendi oturum jetonuyla bu işleve sorar.
 *
 * Kurulum (bir kez, geliştirici makinesinde):
 *   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
 *   supabase functions deploy mini
 *
 * `verify_jwt` varsayılan olarak açık: yalnızca oturum açmış kullanıcılar
 * çağırabilir, anonim istek 401 alır.
 */

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

/**
 * Model kimliği ortam değişkeninden okunuyor ki sağlayıcı ya da model
 * değişince yeniden dağıtım gerekmesin — `supabase secrets set MINI_MODEL=...`
 * yeter. Varsayılan: Claude Haiku 5.5 (hızlı, ucuz, araç çağırmada güvenilir).
 */
const MODEL = Deno.env.get('MINI_MODEL') ?? 'claude-haiku-5-5';

/** Kısa sohbet cevapları; yüzen bir yardımcıda uzun cevap zaten okunmuyor. */
const MAX_TOKENS = 2000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/**
 * Mini'nin yapabileceği işler. Araç tanımları BİLEREK sunucuda duruyor:
 * istemciden gelseydi, isteği düzenleyen biri Mini'ye uygulamanın izin
 * vermediği işler tanımlayabilirdi. Buradaki liste `src/mini.ts` içindeki
 * `MINI_ACTIONS` kataloğunun birebir karşılığı — ikisi birlikte güncellenir.
 */
const TOOLS = [
  {
    name: 'water_add',
    description:
      'Kullanıcının içtiği suyu kaydeder. Kullanıcı "bir bardak su içtim", ' +
      '"yarım litre su" gibi bir şey söylediğinde kullan. Bardak 200 ml, ' +
      'şişe 500 ml, litre 1000 ml kabul edilir.',
    input_schema: {
      type: 'object',
      properties: {
        ml: { type: 'integer', minimum: 1, maximum: 3000, description: 'Mililitre cinsinden miktar' },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['ml'],
      additionalProperties: false,
    },
  },
  {
    name: 'meal_state',
    description:
      'Bir öğünü yendi ya da atlandı olarak işaretler. Öğün adını kullanıcının ' +
      'günündeki adlarla eşleştir (Kahvaltı, Öğle, Akşam, Ara öğün gibi).',
    input_schema: {
      type: 'object',
      properties: {
        meal: { type: 'string', description: 'Öğünün adı' },
        state: { type: 'string', enum: ['eaten', 'skipped'] },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['meal', 'state'],
      additionalProperties: false,
    },
  },
  {
    name: 'weight_set',
    description: 'Günün kilosunu kaydeder. Aynı güne ikinci kez yazılırsa günceller.',
    input_schema: {
      type: 'object',
      properties: {
        kg: { type: 'number', minimum: 20, maximum: 400 },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['kg'],
      additionalProperties: false,
    },
  },
  {
    name: 'workout_add',
    description: 'Bir güne antrenman planı ekler.',
    input_schema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['push', 'pull', 'leg', 'pushpull', 'cardio', 'calisthenics', 'pilates', 'run', 'walk', 'swim', 'tennis', 'bike', 'other'],
        },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
        duration: { type: 'integer', minimum: 5, maximum: 300, description: 'Dakika' },
        note: { type: 'string' },
      },
      required: ['type'],
      additionalProperties: false,
    },
  },
  {
    name: 'workout_done',
    description:
      'Bir antrenmanı yapıldı olarak işaretler. Kimlik kullanıcıya görünmediği ' +
      'için varsayılan olarak o günün sıradaki yapılmamış antrenmanı hedeflenir.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
        which: { type: 'string', description: '"next" ya da antrenman kimliği' },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'water_goal',
    description: 'Günlük su hedefini değiştirir.',
    input_schema: {
      type: 'object',
      properties: { ml: { type: 'integer', minimum: 500, maximum: 6000 } },
      required: ['ml'],
      additionalProperties: false,
    },
  },
  {
    name: 'food_add',
    description:
      'Bir öğüne besin ekler. Besin değerlerini gramajına göre tahmin et ' +
      '(ör. 200 g tavuk göğsü ≈ 330 kcal, 62 g protein). Öğün belli değilse önce ask_choice kullan.',
    input_schema: {
      type: 'object',
      properties: {
        meal: { type: 'string', description: 'Öğünün adı (bağlamdaki adlardan biri)' },
        name: { type: 'string', maxLength: 120, description: 'Gramajıyla birlikte besin adı' },
        kcal: { type: 'number', minimum: 0, maximum: 3000 },
        p: { type: 'number', minimum: 0, maximum: 500 },
        c: { type: 'number', minimum: 0, maximum: 500 },
        f: { type: 'number', minimum: 0, maximum: 500 },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['meal', 'name', 'kcal', 'p', 'c', 'f'],
      additionalProperties: false,
    },
  },
  {
    name: 'meal_set',
    description:
      'Bir öğünün o günkü besinlerini tümüyle değiştirir ("akşam yemeğini sil, yerine 400 g kıyma ' +
      've 200 g makarna koy"). Boş liste öğünü boşaltır. Değerleri gramaja göre tahmin et.',
    input_schema: {
      type: 'object',
      properties: {
        meal: { type: 'string', description: 'Öğünün adı' },
        items: {
          type: 'array',
          maxItems: 12,
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', maxLength: 120, description: 'Gramajıyla birlikte besin adı' },
              kcal: { type: 'number', minimum: 0, maximum: 3000 },
              p: { type: 'number', minimum: 0, maximum: 500 },
              c: { type: 'number', minimum: 0, maximum: 500 },
              f: { type: 'number', minimum: 0, maximum: 500 },
            },
            required: ['name', 'kcal', 'p', 'c', 'f'],
            additionalProperties: false,
          },
        },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['meal', 'items'],
      additionalProperties: false,
    },
  },
  {
    name: 'food_remove',
    description: 'Bir öğünden adıyla besin çıkarır. Ad belirsizse önce ask_choice kullan.',
    input_schema: {
      type: 'object',
      properties: {
        meal: { type: 'string', description: 'Öğünün adı' },
        name: { type: 'string', maxLength: 120, description: 'Öğündeki besin adının bir parçası' },
        date: { type: 'string', description: 'YYYY-MM-DD; verilmezse bugün' },
      },
      required: ['meal', 'name'],
      additionalProperties: false,
    },
  },
  {
    name: 'workout_remove',
    description: 'Bir antrenman planını kaldırır. Kimlik bağlamdaki listeden alınır.',
    input_schema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'ask_choice',
    description:
      'Kullanıcıya dokunarak seçeceği seçenekler sunar. Belirsiz bir işte (hangi öğün, ' +
      'hangi antrenman) tahmin etme; bunu kullan. Seçim gelince işi o seçenekle yap.',
    input_schema: {
      type: 'object',
      properties: {
        question: { type: 'string', maxLength: 200 },
        options: {
          type: 'array',
          minItems: 2,
          maxItems: 4,
          items: { type: 'string', maxLength: 40 },
        },
      },
      required: ['question', 'options'],
      additionalProperties: false,
    },
  },
  {
    name: 'app_open',
    description: 'Uygulamanın ilgili bölümünü açar.',
    input_schema: {
      type: 'object',
      properties: {
        tab: {
          type: 'string',
          enum: ['home', 'chart', 'water', 'sport', 'diet', 'menu', 'settings'],
        },
      },
      required: ['tab'],
      additionalProperties: false,
    },
  },
] as const;

/** Araç adı → istemcinin tanıdığı eylem anahtarı. */
const ACTION_KIND: Record<string, string> = {
  water_add: 'water.add',
  meal_state: 'meal.state',
  weight_set: 'weight.set',
  workout_add: 'workout.add',
  workout_done: 'workout.done',
  water_goal: 'water.goal',
  food_add: 'food.add',
  food_remove: 'food.remove',
  meal_set: 'meal.set',
  workout_remove: 'workout.remove',
  ask_choice: 'ask.choice',
  app_open: 'app.open',
};

type Body = {
  messages?: { role?: string; text?: string }[];
  /** Kullanıcının bugünkü durumu — modele bağlam olarak verilir. */
  context?: string;
  system?: string;
};

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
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
  if (!key) {
    // Anahtar kurulmamış: istemci bunu "bağlı değilim" diye gösterir.
    return json(503, { error: 'not_configured' });
  }

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Gövde JSON olmalı' });
  }

  // Gelen mesajları temizle: rol ikiden fazla olamaz, metin dize olmalı.
  // Sohbet uzunluğu da sınırlı — hem maliyet hem de istismar için.
  const cleaned = (body.messages ?? [])
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.text === 'string')
    .slice(-20)
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: String(m.text).slice(0, 4000) }));

  // Anthropic API ilk mesajın kullanıcıdan olmasını istiyor. Arayüz sohbete
  // bir karşılama mesajıyla başlıyor; onu reddetmek yerine baştaki asistan
  // mesajlarını atıyoruz — istemci hata yapsa bile istek ayakta kalsın.
  let start = 0;
  while (start < cleaned.length && cleaned[start].role !== 'user') start++;
  const messages = cleaned.slice(start);

  if (messages.length === 0) {
    return json(400, { error: 'Kullanıcıdan en az bir mesaj gerekli' });
  }

  const system = [
    typeof body.system === 'string' ? body.system.slice(0, 4000) : '',
    typeof body.context === 'string' && body.context
      ? `\n\nKullanıcının bugünkü durumu:\n${body.context.slice(0, 4000)}`
      : '',
  ]
    .join('')
    .trim();

  const denied = await takeQuota(user, 'chat');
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
        max_tokens: MAX_TOKENS,
        // Düşük efor: yüzen bir yardımcıda hız, derinlikten önce gelir.
        // Haiku 5.5'te düşünme zaten açık; kapatmak araç çağrısını
        // görünür metne sızdırabiliyor, o yüzden kapatmıyoruz.
        output_config: { effort: 'low' },
        ...(system ? { system } : {}),
        tools: TOOLS,
        messages,
      }),
    });
  } catch (e) {
    return json(502, { error: 'upstream_unreachable', detail: String(e) });
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => '');
    // Anahtar ya da kota sorunları istemciye ayrıntısıyla taşınmaz.
    return json(upstream.status === 429 ? 429 : 502, {
      error: upstream.status === 429 ? 'rate_limited' : 'upstream_error',
      status: upstream.status,
      detail: detail.slice(0, 500),
    });
  }

  const data = await upstream.json();
  const blocks: unknown[] = Array.isArray(data?.content) ? data.content : [];

  const text = blocks
    .filter((b): b is { type: 'text'; text: string } =>
      typeof b === 'object' && b !== null && (b as { type?: string }).type === 'text'
    )
    .map((b) => b.text)
    .join('\n')
    .trim();

  const actions = blocks
    .filter((b): b is { type: 'tool_use'; name: string; input: Record<string, unknown> } =>
      typeof b === 'object' && b !== null && (b as { type?: string }).type === 'tool_use'
    )
    .map((b) => ({ kind: ACTION_KIND[b.name], args: b.input ?? {} }))
    .filter((a) => !!a.kind);

  return json(200, {
    text,
    actions,
    // Maliyeti izlemek isteyen olursa dursun; kişisel veri taşımaz.
    usage: data?.usage ?? null,
  });
});
