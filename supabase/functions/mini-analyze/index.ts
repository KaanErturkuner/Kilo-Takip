/**
 * Mini'nin çözümleme işleri — Supabase Edge Function (Deno).
 *
 * İki iş yapar, ikisi de yalnızca ÖNERİ döndürür; uygulamada kullanıcı
 * onaylamadan hiçbir şey kaydedilmez:
 *
 *   kind: 'injury' — kullanıcının yazdığı sakatlık / ağrı metnini, antrenman
 *                    üreticisinin tanıdığı beş bölgeye eşler (diz, bel, omuz,
 *                    dirsek, bilek). Teşhis koymaz, tedavi önermez
 *                    (knowledge/antrenman.md §7).
 *   kind: 'lab'    — tahlil dosyasını (PDF ya da fotoğraf) okur, kısa bir
 *                    "Mini yorumu" yazar ve uygulamadaki hedeflerde yapılabilecek
 *                    sınırlı değişiklikleri önerir (su hedefi, kalori/makro).
 *
 * Dağıtım (bir kez, geliştirici makinesinde, kilo-takip klasöründen):
 *   supabase functions deploy mini-analyze
 *
 * Anahtar: `ANTHROPIC_API_KEY` (mini ve food-photo ile aynı gizli değişken).
 * `verify_jwt` açık: yalnızca oturum açmış kullanıcılar çağırabilir.
 */

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const MODEL = Deno.env.get('ANALYZE_MODEL') ?? 'claude-sonnet-5-5';

/** Yaklaşık 4,5 MB'lık bir dosya (base64 büyütmesi dahil). */
const MAX_FILE_CHARS = 6_000_000;
const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PDF_MIME = 'application/pdf';

const CAUTIONS = ['knee', 'lowBack', 'shoulder', 'elbow', 'wrist'] as const;
type Caution = (typeof CAUTIONS)[number];

/** Uygulamanın dilleri; cevap bu dilde yazılır. */
const LANG_NAME: Record<string, string> = {
  tr: 'Turkish',
  en: 'English',
  de: 'German',
  es: 'Spanish',
  ar: 'Arabic',
  zh: 'Simplified Chinese',
  ja: 'Japanese',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/* ------------------------------------------------------------------ */
/* Sakatlık                                                            */
/* ------------------------------------------------------------------ */

const INJURY_SYSTEM = (lang: string) =>
  [
    'You are Mini, the assistant inside a weight, diet and training app.',
    'The user describes an injury, pain or physical limitation in free text.',
    'Your only job is to map it to the body regions the training program generator can protect:',
    'knee, lowBack (lower back / waist), shoulder, elbow, wrist.',
    'Pick every region that the text plausibly involves; when in doubt, include the region (safety first).',
    'Hip or ankle problems that load the knee in squats/lunges map to knee. Neck or upper back problems that load the shoulder map to shoulder.',
    'Do NOT diagnose, do NOT name a condition the user did not name, do NOT suggest treatment, medication or exercises.',
    'Set seeDoctor=true if the text mentions a recent injury, surgery, sharp/severe/worsening pain, numbness, swelling, chest pain, dizziness or anything that needs a professional before training.',
    'Set unclear=true if the text does not describe a physical limitation at all.',
    `Write "summary" in ${LANG_NAME[lang] ?? 'Turkish'}: one or two short, warm sentences saying which regions will be protected in the program. No medical claims.`,
    'Report only with the report_injury tool.',
  ].join(' ');

const INJURY_TOOL = {
  name: 'report_injury',
  description: 'Reports which body regions the training program must protect.',
  input_schema: {
    type: 'object',
    properties: {
      cautions: { type: 'array', items: { type: 'string', enum: CAUTIONS }, maxItems: 5 },
      summary: { type: 'string', maxLength: 400 },
      seeDoctor: { type: 'boolean' },
      unclear: { type: 'boolean' },
    },
    required: ['cautions', 'summary', 'seeDoctor', 'unclear'],
    additionalProperties: false,
  },
} as const;

function cleanInjury(raw: Record<string, unknown> | undefined) {
  const list = Array.isArray(raw?.cautions) ? raw!.cautions : [];
  const cautions = Array.from(new Set(list.filter((c): c is Caution => CAUTIONS.includes(c as Caution))));
  return {
    cautions,
    summary: typeof raw?.summary === 'string' ? raw.summary.trim().slice(0, 400) : '',
    seeDoctor: raw?.seeDoctor === true,
    unclear: raw?.unclear === true,
  };
}

/* ------------------------------------------------------------------ */
/* Tahlil                                                              */
/* ------------------------------------------------------------------ */

const LAB_SYSTEM = (lang: string) =>
  [
    'You are Mini, the assistant inside a weight, diet and training app.',
    'The user uploaded a blood test / lab report. Read it carefully.',
    `Write everything the user will read in ${LANG_NAME[lang] ?? 'Turkish'}.`,
    'In "comment" write a short, friendly explanation (3–6 sentences): what looks within range, what is outside the reference range printed on the report, and what that may mean for their diet, hydration and training in general terms.',
    'Use the reference ranges printed on the report; if a value has no printed range, mark its status "unknown". Never invent values that are not in the document.',
    'You are not a doctor: do not diagnose, do not name diseases as conclusions, do not suggest medication or supplement doses. When something is clearly outside range, advise discussing it with their doctor (seeDoctor=true).',
    'In "findings" list up to 12 notable values exactly as printed (name, value with unit, status).',
    'In "changes" you may propose AT MOST three changes to the app, only when the report clearly justifies them and only from these kinds:',
    '  water_goal (ml, 1500–5000) — e.g. signs of dehydration;',
    '  targets (kcal, protein, carbs, fat in grams) — only small adjustments that respect the limits given in the context (calorie floor, fat floor, macro energy consistency) and only when lipid, glucose or similar values clearly point that way;',
    '  note — a short reminder the user can keep in their lab notes (title + text).',
    'Every change needs a one-sentence "reason" in the user language. If nothing needs to change, return an empty "changes" list — that is a perfectly good answer.',
    'If the document is not a lab report or cannot be read, set unreadable=true and explain briefly in "comment".',
    'Report only with the report_lab tool.',
  ].join(' ');

const LAB_TOOL = {
  name: 'report_lab',
  description: 'Reports Mini\'s comment on the lab report and optional app changes.',
  input_schema: {
    type: 'object',
    properties: {
      comment: { type: 'string', maxLength: 1500 },
      findings: {
        type: 'array',
        maxItems: 12,
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 60 },
            value: { type: 'string', maxLength: 40 },
            status: { type: 'string', enum: ['low', 'normal', 'high', 'unknown'] },
          },
          required: ['name', 'value', 'status'],
          additionalProperties: false,
        },
      },
      changes: {
        type: 'array',
        maxItems: 3,
        items: {
          type: 'object',
          properties: {
            kind: { type: 'string', enum: ['water_goal', 'targets', 'note'] },
            reason: { type: 'string', maxLength: 240 },
            ml: { type: 'integer', minimum: 1500, maximum: 5000 },
            kcal: { type: 'integer', minimum: 1000, maximum: 6000 },
            protein: { type: 'integer', minimum: 0, maximum: 400 },
            carbs: { type: 'integer', minimum: 0, maximum: 800 },
            fat: { type: 'integer', minimum: 0, maximum: 300 },
            title: { type: 'string', maxLength: 80 },
            text: { type: 'string', maxLength: 400 },
          },
          required: ['kind', 'reason'],
          additionalProperties: false,
        },
      },
      seeDoctor: { type: 'boolean' },
      unreadable: { type: 'boolean' },
    },
    required: ['comment', 'findings', 'changes', 'seeDoctor', 'unreadable'],
    additionalProperties: false,
  },
} as const;

/** Modelden gelen her alanı yeniden doğrular. Sınır dışı öneriler atılır. */
function cleanLab(raw: Record<string, unknown> | undefined) {
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const int = (v: unknown, min: number, max: number) => {
    const n = typeof v === 'number' ? Math.round(v) : NaN;
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };

  const findings = (Array.isArray(raw?.findings) ? raw!.findings : [])
    .slice(0, 12)
    .map((f) => {
      const o = (f ?? {}) as Record<string, unknown>;
      const status = ['low', 'normal', 'high', 'unknown'].includes(o.status as string)
        ? (o.status as string)
        : 'unknown';
      return { name: str(o.name, 60), value: str(o.value, 40), status };
    })
    .filter((f) => f.name && f.value);

  const changes: Record<string, unknown>[] = [];
  for (const c of (Array.isArray(raw?.changes) ? raw!.changes : []).slice(0, 3)) {
    const o = (c ?? {}) as Record<string, unknown>;
    const reason = str(o.reason, 240);
    if (!reason) continue;
    if (o.kind === 'water_goal') {
      const ml = int(o.ml, 1500, 5000);
      if (ml) changes.push({ kind: 'water_goal', reason, ml });
    } else if (o.kind === 'targets') {
      const kcal = int(o.kcal, 1000, 6000);
      const protein = int(o.protein, 0, 400);
      const carbs = int(o.carbs, 0, 800);
      const fat = int(o.fat, 0, 300);
      if (kcal && protein != null && carbs != null && fat != null) {
        changes.push({ kind: 'targets', reason, kcal, protein, carbs, fat });
      }
    } else if (o.kind === 'note') {
      const title = str(o.title, 80);
      if (title) changes.push({ kind: 'note', reason, title, text: str(o.text, 400) });
    }
  }

  return {
    comment: str(raw?.comment, 1500),
    findings,
    changes,
    seeDoctor: raw?.seeDoctor === true,
    unreadable: raw?.unreadable === true,
  };
}

/* ------------------------------------------------------------------ */

async function callModel(key: string, system: string, tool: unknown, content: unknown[], maxTokens: number) {
  const upstream = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      tools: [tool],
      tool_choice: { type: 'tool', name: (tool as { name: string }).name },
      messages: [{ role: 'user', content }],
    }),
  });
  if (!upstream.ok) {
    return { status: upstream.status === 429 ? 429 : 502, input: undefined };
  }
  const data = await upstream.json();
  const blocks: unknown[] = Array.isArray(data?.content) ? data.content : [];
  const call = blocks.find(
    (b) => typeof b === 'object' && b !== null && (b as { type?: string }).type === 'tool_use'
  ) as { input?: Record<string, unknown> } | undefined;
  return { status: 200, input: call?.input };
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
  if (req.method !== 'POST') return json(405, { error: 'method' });

  const user = await userId(req);
  if (!user) return json(401, { error: 'no_session' });

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json(503, { error: 'not_configured' });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }

  const denied = await takeQuota(user, 'analyze');
  if (denied) return denied;

  const lang = typeof body.lang === 'string' && LANG_NAME[body.lang] ? body.lang : 'tr';

  try {
    if (body.kind === 'injury') {
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1500) : '';
      if (!text) return json(400, { error: 'empty' });
      const r = await callModel(key, INJURY_SYSTEM(lang), INJURY_TOOL, [{ type: 'text', text }], 600);
      if (r.status !== 200) return json(r.status, { error: r.status === 429 ? 'rate_limited' : 'upstream_error' });
      return json(200, cleanInjury(r.input));
    }

    if (body.kind === 'lab') {
      const mime = typeof body.mime === 'string' ? body.mime.toLowerCase() : '';
      const file = typeof body.file === 'string' ? body.file : '';
      if (mime !== PDF_MIME && !IMAGE_MIME.includes(mime)) return json(400, { error: 'bad_format' });
      if (!file || file.length > MAX_FILE_CHARS) return json(413, { error: 'too_large' });

      // Kullanıcının mevcut hedefleri: öneri sınırları buna göre değerlendirilir.
      const context = typeof body.context === 'string' ? body.context.slice(0, 1500) : '';
      const doc =
        mime === PDF_MIME
          ? { type: 'document', source: { type: 'base64', media_type: PDF_MIME, data: file } }
          : { type: 'image', source: { type: 'base64', media_type: mime, data: file } };

      const r = await callModel(
        key,
        LAB_SYSTEM(lang),
        LAB_TOOL,
        [doc, { type: 'text', text: `Current app targets and profile:\n${context}\n\nReview this lab report.` }],
        2500
      );
      if (r.status !== 200) return json(r.status, { error: r.status === 429 ? 'rate_limited' : 'upstream_error' });
      return json(200, cleanLab(r.input));
    }

    return json(400, { error: 'bad_kind' });
  } catch (e) {
    return json(502, { error: 'upstream_unreachable', detail: String(e).slice(0, 200) });
  }
});
