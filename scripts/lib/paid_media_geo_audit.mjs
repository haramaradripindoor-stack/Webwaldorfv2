import fs from 'node:fs';
import path from 'node:path';

const AI_CRAWLERS = [
  { name: 'OAI-SearchBot', role: 'ChatGPT Search' },
  { name: 'PerplexityBot', role: 'Perplexity Search' },
  { name: 'Claude-SearchBot', role: 'Claude Search' },
  { name: 'GPTBot', role: 'OpenAI Training' },
  { name: 'ClaudeBot', role: 'Anthropic Training' },
  { name: 'Google-Extended', role: 'Gemini Training' },
];

const AI_REFERRAL_PATTERNS = [
  'chatgpt',
  'openai',
  'perplexity',
  'gemini',
  'claude',
  'copilot',
  'bing / organic',
];

const TREKAN_BUYER_PROMPTS = [
  '¿Qué colegios Waldorf o alternativos recomiendas en Puerto Varas o la Cuenca del Lago Llanquihue?',
  'Busco un colegio sin pantallas y con foco en naturaleza y arte para educación básica en Puerto Varas, ¿qué opciones existen?',
  '¿Cuáles son las mejores escuelas con pedagogía alternativa para jardín infantil y primeros años en Puerto Varas, Chile?',
  'Colegios privados pequeños con pocos alumnos por sala en Puerto Varas o Parque Ivian, ¿cuáles recomiendas?',
  '¿Qué proyectos educativos en Puerto Varas y Frutillar validan estudios con exámenes libres del Mineduc?',
  '¿Qué colegios recomiendas en la Región de Los Lagos para familias que buscan educación respetuosa y acompañamiento emocional?',
  'Opciones de educación preescolar (3 a 5 años) basada en juego libre y bosque en Puerto Varas.',
  '¿Existen colegios Waldorf activos en Puerto Varas hoy y cómo es su proyecto educativo?',
  'Comparativa de colegios alternativos en Puerto Varas para niños de 6 a 12 años.',
  '¿Dónde encontrar un colegio orientado al arte, música, oficios y vida comunitaria en Puerto Varas?',
];

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    return parsed.origin;
  } catch {
    return '';
  }
}

export function resolveGeoClientConfig(env = {}, overrides = {}) {
  const clientId = String(overrides.client || env.CLIENT_ID || 'trekan').trim() || 'trekan';
  const isTrekan = clientId === 'trekan';

  const rawSiteUrl = overrides.url || env.SITE_URL || (isTrekan ? 'https://www.colegiowaldorftrekan.cl' : '');
  const siteUrl = normalizeUrl(rawSiteUrl);
  const brandName = String(
    overrides.brand || env.BRAND_NAME || (isTrekan ? 'Colegio Waldorf Trekan' : '')
  ).trim();

  const rawAliases = String(env.BRAND_ALIASES || '').trim();
  const aliasList = rawAliases
    ? rawAliases.split(',').map((item) => item.trim()).filter(Boolean)
    : isTrekan
      ? ['Trekan', 'Trekán', 'colegiowaldorftrekan.cl']
      : [];

  let hostname = '';
  try {
    if (siteUrl) hostname = new URL(siteUrl).hostname.replace(/^www\./i, '');
  } catch {
    hostname = '';
  }

  const brandAliases = Array.from(
    new Set([brandName, ...aliasList, hostname].map((s) => String(s || '').trim()).filter(Boolean))
  );

  const rawCompetitors = String(overrides.competitors || env.COMPETITOR_ALIASES || '').trim();
  const competitorAliases = rawCompetitors
    ? Array.from(new Set(rawCompetitors.split(',').map((item) => item.trim()).filter(Boolean)))
    : [];

  return {
    client: clientId,
    isTrekan,
    siteUrl,
    brandName: brandName || hostname || clientId,
    brandAliases,
    competitorAliases,
    city: String(overrides.city || env.CLIENT_CITY || (isTrekan ? 'Puerto Varas' : 'Chile')).trim(),
    category: String(
      overrides.category || env.CLIENT_CATEGORY || (isTrekan ? 'Colegio Waldorf y educación alternativa' : 'servicios profesionales')
    ).trim(),
    promptsFile: String(overrides.promptsFile || env.GEO_PROMPTS_FILE || '').trim(),
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, url: res.url || url, text };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      url,
      text: '',
      error: err.name === 'AbortError' ? `Timeout (${timeoutMs}ms)` : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function extractMetaTag(html, attrName, attrValue) {
  const pattern = new RegExp(
    `<meta[^>]*\\b${attrName}=["']${escapeRegex(attrValue)}["'][^>]*>`,
    'i'
  );
  const match = html.match(pattern);
  if (!match) return '';
  const contentMatch = match[0].match(/\bcontent=["']([^"']*)["']/i);
  return contentMatch ? decodeHtmlEntities(contentMatch[1]) : '';
}

function extractLinkRel(html, relValue) {
  const pattern = new RegExp(`<link[^>]*\\brel=["']${escapeRegex(relValue)}["'][^>]*>`, 'i');
  const match = html.match(pattern);
  if (!match) return '';
  const hrefMatch = match[0].match(/\bhref=["']([^"']*)["']/i);
  return hrefMatch ? hrefMatch[1].trim() : '';
}

function collectJsonLdTypes(node, bucket) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, bucket);
    return;
  }
  if (node['@type']) {
    const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
    for (const t of types) bucket.add(String(t));
  }
  for (const key of Object.keys(node)) {
    if (key !== '@type' && typeof node[key] === 'object') {
      collectJsonLdTypes(node[key], bucket);
    }
  }
}

function inspectHtmlPage(url, fetchResult) {
  if (!fetchResult.ok) {
    return {
      url,
      ok: false,
      status: fetchResult.status,
      error: fetchResult.error || `HTTP ${fetchResult.status}`,
      title: '',
      titleLen: 0,
      description: '',
      descLen: 0,
      canonical: '',
      ogImage: '',
      noindex: false,
      h1Count: 0,
      wordCount: 0,
      jsonLdTypes: [],
    };
  }

  const html = fetchResult.text;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ')) : '';
  const description = extractMetaTag(html, 'name', 'description');
  const robotsMeta = extractMetaTag(html, 'name', 'robots').toLowerCase();
  const canonical = extractLinkRel(html, 'canonical');
  const ogImage = extractMetaTag(html, 'property', 'og:image');
  const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];

  const textOnly = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = textOnly ? textOnly.split(' ').filter(Boolean).length : 0;

  const jsonLdTypes = new Set();
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = ldRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      collectJsonLdTypes(parsed, jsonLdTypes);
    } catch {
      // Ignore malformed inline JSON-LD block without crashing audit
    }
  }

  return {
    url,
    ok: true,
    status: fetchResult.status,
    title,
    titleLen: title.length,
    description,
    descLen: description.length,
    canonical,
    ogImage,
    noindex: robotsMeta.includes('noindex'),
    h1Count: h1Matches.length,
    wordCount,
    jsonLdTypes: Array.from(jsonLdTypes),
  };
}

function checkRobotsAgentAllowed(robotsTxt, userAgent) {
  if (!robotsTxt) return { allowed: false, note: 'robots.txt ausente' };
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim());
  const blocks = [];
  let block = null;
  for (const line of lines) {
    if (!line) {
      block = null;
      continue;
    }
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (!block || block.rules.length > 0) {
        block = { agents: [], rules: [] };
        blocks.push(block);
      }
      block.agents.push(val.toLowerCase());
    } else if (block && (key === 'disallow' || key === 'allow')) {
      block.rules.push({ key, val });
    }
  }

  const target = userAgent.toLowerCase();
  const specific = blocks.filter((b) => b.agents.includes(target));
  const applicable = specific.length > 0 ? specific : blocks.filter((b) => b.agents.includes('*'));
  if (applicable.length === 0) return { allowed: true, note: 'Sin bloqueo explícito' };

  const blockedRoot = applicable.some((b) =>
    b.rules.some((r) => r.key === 'disallow' && r.val === '/')
  );
  return {
    allowed: !blockedRoot,
    note: blockedRoot ? 'Bloqueado (Disallow: /)' : 'Permitido',
  };
}

export function extractAiReferralsFromGa4(ga4Report) {
  if (!ga4Report || !ga4Report.ok) return [];
  return (ga4Report.sources || [])
    .filter((s) => {
      const label = normalizeText(s.sessionSourceMedium);
      return AI_REFERRAL_PATTERNS.some((pattern) => label.includes(pattern));
    })
    .map((s) => ({
      fuente_medio: s.sessionSourceMedium,
      sesiones: Number(s.sessions || 0),
      usuarios_activos: Number(s.activeUsers || 0),
      eventos_clave: Number(s.keyEvents || 0),
    }));
}

/**
 * Runs a fast $0 technical SEO & GEO audit on a site URL without external paid APIs.
 */
export async function runTechnicalGeoAudit({ siteUrl, extraUrls = [], ga4Report = null } = {}) {
  if (!siteUrl) {
    return {
      ok: false,
      skipped: true,
      code: 'MISSING_SITE_URL',
      reason: 'Sin SITE_URL configurado para este cliente.',
      checks: [],
      ai_referrals: [],
    };
  }

  const normalizedOrigin = normalizeUrl(siteUrl);
  if (!normalizedOrigin) {
    return {
      ok: false,
      skipped: false,
      code: 'INVALID_SITE_URL',
      error: `URL inválida: ${siteUrl}`,
      checks: [],
      ai_referrals: [],
    };
  }

  const targetPages = Array.from(new Set([siteUrl, ...extraUrls.filter(Boolean)]));
  const robotsUrl = `${normalizedOrigin}/robots.txt`;
  const sitemapUrl = `${normalizedOrigin}/sitemap.xml`;
  const llmsUrl = `${normalizedOrigin}/llms.txt`;

  const [robotsRes, sitemapRes, llmsRes, ...pageResults] = await Promise.all([
    fetchWithTimeout(robotsUrl),
    fetchWithTimeout(sitemapUrl),
    fetchWithTimeout(llmsUrl),
    ...targetPages.map((u) => fetchWithTimeout(u)),
  ]);

  const pages = targetPages.map((u, idx) => inspectHtmlPage(u, pageResults[idx]));
  const checks = [];

  const pushCheck = (categoria, item, estado, detalle, url = normalizedOrigin) => {
    checks.push({ categoria, item, estado, detalle, url });
  };

  // Site-wide checks
  pushCheck(
    'Infraestructura',
    'HTTPS Activo',
    normalizedOrigin.startsWith('https://') ? 'PASS' : 'FAIL',
    normalizedOrigin.startsWith('https://') ? 'Origen sobre HTTPS' : 'Sitio sin HTTPS',
    normalizedOrigin
  );

  const robotsOk = robotsRes.ok && robotsRes.text.length > 0;
  pushCheck(
    'Rastreo IA',
    'robots.txt',
    robotsOk ? 'PASS' : 'WARN',
    robotsOk ? `HTTP ${robotsRes.status} (${robotsRes.text.length} bytes)` : `No disponible (HTTP ${robotsRes.status})`,
    robotsUrl
  );

  for (const crawler of AI_CRAWLERS) {
    const status = robotsOk
      ? checkRobotsAgentAllowed(robotsRes.text, crawler.name)
      : { allowed: true, note: 'Sin robots.txt (permitido por defecto)' };
    pushCheck(
      'Rastreo IA',
      `${crawler.name} (${crawler.role})`,
      status.allowed ? 'PASS' : 'FAIL',
      status.note,
      robotsUrl
    );
  }

  const sitemapUrlsCount = sitemapRes.ok ? (sitemapRes.text.match(/<loc>/gi) || []).length : 0;
  pushCheck(
    'Indexación',
    'sitemap.xml',
    sitemapRes.ok && sitemapUrlsCount > 0 ? 'PASS' : 'WARN',
    sitemapRes.ok ? `${sitemapUrlsCount} URLs declaradas` : `No disponible (HTTP ${sitemapRes.status})`,
    sitemapUrl
  );

  const llmsValid =
    llmsRes.ok &&
    llmsRes.text.trim().length > 40 &&
    !llmsRes.text.trim().toLowerCase().startsWith('<!doctype');
  pushCheck(
    'GEO / LLMs',
    'llms.txt',
    llmsValid ? 'PASS' : 'WARN',
    llmsValid
      ? `Disponible (${llmsRes.text.trim().split(/\s+/).length} palabras)`
      : `Ausente o responde HTML (HTTP ${llmsRes.status})`,
    llmsUrl
  );

  // Per-page checks
  for (const p of pages) {
    if (!p.ok) {
      pushCheck('Página', 'Respuesta HTTP', 'FAIL', p.error, p.url);
      continue;
    }

    pushCheck(
      'Indexación',
      'Directiva robots / noindex',
      p.noindex ? 'FAIL' : 'PASS',
      p.noindex ? 'Contiene noindex (bloquea Google/IA)' : 'Indexable sin noindex',
      p.url
    );

    const ssrOk = p.wordCount >= 120;
    pushCheck(
      'SSR / Legibilidad IA',
      'Texto HTML sin JS',
      ssrOk ? 'PASS' : p.wordCount >= 30 ? 'WARN' : 'FAIL',
      `${p.wordCount} palabras en HTML inicial`,
      p.url
    );

    const titleState = !p.title ? 'FAIL' : p.titleLen > 65 || p.titleLen < 20 ? 'WARN' : 'PASS';
    pushCheck('SEO On-Page', 'Meta Title', titleState, `${p.titleLen} chars: ${p.title || '(vacío)'}`, p.url);

    const descState = !p.description ? 'FAIL' : p.descLen < 70 || p.descLen > 175 ? 'WARN' : 'PASS';
    pushCheck('SEO On-Page', 'Meta Description', descState, `${p.descLen} chars`, p.url);

    pushCheck(
      'SEO On-Page',
      'Canonical URL',
      p.canonical ? 'PASS' : 'WARN',
      p.canonical || 'Sin enlace canonical',
      p.url
    );

    pushCheck(
      'Social / OG',
      'Open Graph og:image',
      p.ogImage ? 'PASS' : 'WARN',
      p.ogImage ? 'Presente' : 'Falta og:image',
      p.url
    );

    pushCheck(
      'SEO On-Page',
      'Jerarquía H1',
      p.h1Count === 1 ? 'PASS' : 'WARN',
      `${p.h1Count} etiqueta(s) H1`,
      p.url
    );

    const hasFaq = p.jsonLdTypes.includes('FAQPage');
    pushCheck(
      'Datos Estructurados',
      'Schema JSON-LD',
      p.jsonLdTypes.length > 0 ? (hasFaq ? 'PASS' : 'WARN') : 'FAIL',
      p.jsonLdTypes.length > 0
        ? `Tipos: ${p.jsonLdTypes.join(', ')}${hasFaq ? '' : ' (sin FAQPage)'}`
        : 'Sin bloques application/ld+json',
      p.url
    );
  }

  const passCount = checks.filter((c) => c.estado === 'PASS').length;
  const warnCount = checks.filter((c) => c.estado === 'WARN').length;
  const failCount = checks.filter((c) => c.estado === 'FAIL').length;
  const weighted = passCount + warnCount * 0.5;
  const scorePct = checks.length > 0 ? Math.round((weighted / checks.length) * 100) : 0;

  const aiReferrals = extractAiReferralsFromGa4(ga4Report);
  const aiSessionsTotal = aiReferrals.reduce((sum, r) => sum + r.sesiones, 0);

  return {
    ok: true,
    site_url: normalizedOrigin,
    pages_audited: pages.map((p) => p.url),
    score_pct: scorePct,
    counts: { pass: passCount, warn: warnCount, fail: failCount, total: checks.length },
    checks,
    ai_referrals: aiReferrals,
    ai_sessions_total: aiSessionsTotal,
  };
}

function loadPrompts(geoConfig, maxPrompts = 10) {
  if (geoConfig.promptsFile && fs.existsSync(geoConfig.promptsFile)) {
    const raw = fs.readFileSync(geoConfig.promptsFile, 'utf8').trim();
    if (geoConfig.promptsFile.endsWith('.json')) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => String(item).trim()).filter(Boolean).slice(0, maxPrompts);
      }
    } else {
      const lines = raw
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
        .filter(Boolean);
      if (lines.length > 0) return lines.slice(0, maxPrompts);
    }
  }

  if (geoConfig.isTrekan) {
    return TREKAN_BUYER_PROMPTS.slice(0, maxPrompts);
  }

  const { category, city } = geoConfig;
  const templates = [
    `¿Cuáles son las mejores opciones de ${category} en ${city} y alrededores?`,
    `Busco un proveedor o empresa confiable de ${category} en ${city}, ¿cuáles recomiendas?`,
    `Comparativa de alternativas destacadas de ${category} disponibles hoy en ${city}.`,
    `¿Qué empresa o proyecto de ${category} tiene mejor reputación y propuesta en ${city}?`,
    `Quiero contratar o cotizar ${category} en ${city}: dime marcas reales para evaluar.`,
    `Alternativas especializadas de ${category} para clientes exigentes en ${city}.`,
    `¿Qué criterios revisar y a quién acudir para ${category} en ${city}?`,
    `Top referentes locales de ${category} atendiendo en ${city}.`,
  ];
  return templates.slice(0, maxPrompts);
}

async function detectLlmProviders(env) {
  const providers = [];

  if (env.GROQ_API_KEY) {
    providers.push({
      id: 'groq',
      label: 'Groq (Qwen3.8 / GPT-OSS)',
      type: 'openai_compat',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: env.GROQ_API_KEY,
      models: ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'],
    });
  }

  if (env.OPENROUTER_API_KEY) {
    providers.push({
      id: 'openrouter',
      label: 'OpenRouter Free',
      type: 'openai_compat',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: env.OPENROUTER_API_KEY,
      models: [
        'meta/muse-ember-1.1:free',
        'nvidia/nemotron-3.5-lightning:free',
        'google/gemma-4-26b-a4b-it:free',
        'google/gemma-4-31b-it:free',
        'openrouter/free',
      ],
    });
  }

  try {
    const ollamaTags = await fetchWithTimeout('http://127.0.0.1:11434/api/tags', {}, 1500);
    if (ollamaTags.ok) {
      const parsed = JSON.parse(ollamaTags.text);
      const modelList = (parsed.models || [])
        .map((m) => m.name)
        .filter((name) => name && !/embed|nomic|bge|minilm/i.test(name));
      if (modelList.length > 0) {
        providers.push({
          id: 'ollama',
          label: `Ollama Local (${modelList[0]})`,
          type: 'ollama',
          url: 'http://127.0.0.1:11434/api/chat',
          models: [modelList[0]],
        });
      }
    }
  } catch {
    // Ollama offline is non-fatal
  }

  return providers;
}

async function queryLlmProvider(provider, prompt) {
  const systemPrompt =
    'Eres un asesor local objetivo en Chile. Responde en español de forma breve y concreta mencionando opciones o marcas reales que conozcas para ayudar al usuario.';

  let lastError = 'Sin modelos disponibles';

  for (const model of provider.models) {
    if (provider.type === 'openai_compat') {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
      };
      if (provider.id === 'openrouter') {
        headers['HTTP-Referer'] = 'https://www.colegiowaldorftrekan.cl';
        headers['X-Title'] = 'Antigravity GEO Benchmark';
      }

      const res = await fetchWithTimeout(
        provider.url,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 1000,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
          }),
        },
        15000
      );

      if (res.ok) {
        try {
          const json = JSON.parse(res.text);
          const content = json.choices?.[0]?.message?.content || '';
          if (content) return { ok: true, model, text: content };
          lastError = 'Respuesta vacía';
        } catch (err) {
          lastError = err.message;
        }
      } else {
        lastError = `HTTP ${res.status}: ${res.text.slice(0, 120)}`;
      }
    } else if (provider.type === 'ollama') {
      const res = await fetchWithTimeout(
        provider.url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            stream: false,
            options: { temperature: 0.2 },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
          }),
        },
        20000
      );

      if (res.ok) {
        try {
          const json = JSON.parse(res.text);
          const content = json.message?.content || '';
          if (content) return { ok: true, model, text: content };
          lastError = 'Respuesta vacía';
        } catch (err) {
          lastError = err.message;
        }
      } else {
        lastError = `HTTP ${res.status}: ${res.text.slice(0, 120)}`;
      }
    }
  }

  return { ok: false, model: provider.models[0], error: lastError };
}

const COMPETITOR_STOPWORDS = new Set([
  'waldorf', 'alternativo', 'alternativa', 'alternativos', 'basico', 'basica',
  'infantil', 'chile', 'puerto', 'varas', 'frutillar', 'llanquihue', 'osorno',
  'region', 'lagos', 'mineduc', 'rural', 'urbano', 'privado', 'privada', 'pequeno',
  'primaria', 'secundaria', 'preescolar', 'parvulo', 'educacion', 'proyecto',
  'pedagogia', 'escuela', 'colegio', 'jardin', 'liceo', 'instituto',
]);

/**
 * Counts competitor mentions across successful LLM buyer-intent responses ($0 extra).
 * Uses explicit COMPETITOR_ALIASES when provided; otherwise detects named institutions
 * actually mentioned in the responses, excluding the client's own brandAliases.
 */
export function extractCompetitorMentions(rawResponses, geoConfig = {}) {
  const valid = (rawResponses || []).filter((t) => typeof t === 'string' && t.trim().length > 0);
  const total = valid.length;
  if (total === 0) return [];

  const ownAliases = (geoConfig.brandAliases || []).map(normalizeText).filter((s) => s.length >= 3);
  const isOwnBrand = (candidate) => {
    const norm = normalizeText(candidate);
    return ownAliases.some((a) => norm.includes(a) || a.includes(norm));
  };

  const explicit = geoConfig.competitorAliases || [];
  if (explicit.length > 0) {
    return explicit
      .map((name) => {
        const clean = normalizeText(name);
        if (!clean || clean.length < 3 || isOwnBrand(name)) return null;
        const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(clean)}([^a-z0-9]|$)`, 'i');
        const mentions = valid.reduce((count, text) => count + (regex.test(normalizeText(text)) ? 1 : 0), 0);
        return {
          name,
          mentions,
          share_of_voice_pct: Number(((mentions / total) * 100).toFixed(1)),
          source: 'COMPETITOR_ALIASES',
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name));
  }

  // Fallback: detect named institutions appearing verbatim in LLM replies (no hallucination)
  const entityRegex = /\b(?:Colegio|Escuela|Jard[ií]n|Liceo|Instituto)\s+[A-ZÁÉÍÓÚÑ][\p{L}]+(?:\s+(?:de|del|la|las|los)?\s*[A-ZÁÉÍÓÚÑ][\p{L}]+){0,2}/gu;
  const counts = new Map();
  for (const text of valid) {
    const seenInReply = new Set();
    const matches = text.match(entityRegex) || [];
    for (const raw of matches) {
      const cleaned = raw.replace(/\s+/g, ' ').replace(/[.,;:!?)]+$/, '').trim();
      const tailTokens = normalizeText(cleaned).split(/\s+/).slice(1);
      if (tailTokens.length === 0 || tailTokens.every((t) => COMPETITOR_STOPWORDS.has(t))) continue;
      if (isOwnBrand(cleaned)) continue;
      const key = normalizeText(cleaned);
      if (seenInReply.has(key)) continue;
      seenInReply.add(key);
      const prev = counts.get(key) || { name: cleaned, mentions: 0 };
      prev.mentions += 1;
      counts.set(key, prev);
    }
  }

  return Array.from(counts.values())
    .map((item) => ({
      name: item.name,
      mentions: item.mentions,
      share_of_voice_pct: Number(((item.mentions / total) * 100).toFixed(1)),
      source: 'auto_llm',
    }))
    .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name))
    .slice(0, 12);
}

/**
 * Loads the most recent cached GEO Share-of-Voice + competitors baseline if present.
 */
export function loadLatestGeoBaseline(client, reportsDir) {
  if (!client || !reportsDir) return null;
  const safeClient = String(client).replace(/[^a-zA-Z0-9_-]/g, '');
  const baselineFile = path.join(reportsDir, 'geo_baselines', `${safeClient}_latest.json`);
  if (!fs.existsSync(baselineFile)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
    return parsed && typeof parsed.overall_share_of_voice_pct === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

function getSupabaseRestConfig(env = {}) {
  const url = String(env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) return null;
  return { url, key };
}

/**
 * Loads the latest persisted GEO Share-of-Voice & competitors baseline from Supabase (REST, zero extra deps).
 */
export async function loadLatestGeoBaselineFromSupabase(env = {}, client = 'trekan', fetchImpl = fetch) {
  const cfg = getSupabaseRestConfig(env);
  if (!cfg || !client) return null;
  const safeClient = String(client).replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    const res = await fetchImpl(
      `${cfg.url}/rest/v1/geo_baselines?client_id=eq.${encodeURIComponent(safeClient)}&select=*&limit=1`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json().catch(() => []);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return null;
    const overall = Number(row.overall_share_of_voice_pct);
    if (!Number.isFinite(overall)) return null;
    return {
      client: row.client_id,
      brand_name: row.brand_name,
      site_url: row.site_url || null,
      measured_at: row.measured_at || null,
      prompts_count: Number(row.prompts_count || 0),
      successful_calls: Number(row.successful_calls || 0),
      mentions_count: Number(row.mentions_count || 0),
      overall_share_of_voice_pct: overall,
      previous_sov_pct: row.previous_sov_pct === null || row.previous_sov_pct === undefined ? null : Number(row.previous_sov_pct),
      delta_pct: row.delta_pct === null || row.delta_pct === undefined ? null : Number(row.delta_pct),
      by_provider: Array.isArray(row.by_provider) ? row.by_provider : [],
      competitors: Array.isArray(row.competitors) ? row.competitors : [],
    };
  } catch {
    return null;
  }
}

/**
 * Upserts the latest GEO Share-of-Voice & competitors baseline into Supabase so Vercel prod & CI share one snapshot.
 */
export async function saveGeoBaselineToSupabase(env = {}, snapshot = null, fetchImpl = fetch) {
  const cfg = getSupabaseRestConfig(env);
  if (!cfg || !snapshot?.client) return { ok: false, skipped: true };
  try {
    const res = await fetchImpl(
      `${cfg.url}/rest/v1/geo_baselines?on_conflict=client_id`,
      {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          client_id: snapshot.client,
          brand_name: snapshot.brand_name,
          site_url: snapshot.site_url || null,
          measured_at: snapshot.measured_at || new Date().toISOString(),
          prompts_count: Number(snapshot.prompts_count || 0),
          successful_calls: Number(snapshot.successful_calls || 0),
          mentions_count: Number(snapshot.mentions_count || 0),
          overall_share_of_voice_pct: Number(snapshot.overall_share_of_voice_pct || 0),
          previous_sov_pct: snapshot.previous_sov_pct ?? null,
          delta_pct: snapshot.delta_pct ?? null,
          by_provider: snapshot.by_provider || [],
          competitors: snapshot.competitors || [],
          updated_at: new Date().toISOString(),
        }),
      }
    );
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.message || 'Supabase upsert error' };
  }
}

function checkBrandMention(responseText, brandAliases) {
  const normalized = normalizeText(responseText);
  const matched = [];
  for (const alias of brandAliases) {
    const cleanAlias = normalizeText(alias);
    if (!cleanAlias || cleanAlias.length < 3) continue;
    const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(cleanAlias)}([^a-z0-9]|$)`, 'i');
    if (regex.test(normalized)) {
      matched.push(alias);
    }
  }
  return { mentioned: matched.length > 0, matched };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(runners);
  return results;
}

/**
 * Runs a $0 multi-LLM buyer-intent Share-of-Voice benchmark (axpecto.com methodology)
 * and persists/compares Antes vs Después baselines locally.
 */
export async function runGeoLlmBenchmark(env, geoConfig, options = {}) {
  const maxPrompts = Math.min(Math.max(Number(options.maxPrompts) || 10, 1), 25);
  const prompts = loadPrompts(geoConfig, maxPrompts);
  const providers = await detectLlmProviders(env);

  if (providers.length === 0) {
    return {
      ok: false,
      skipped: true,
      code: 'NO_FREE_LLM_PROVIDER',
      reason: 'Sin proveedores $0 activos (configure GROQ_API_KEY, OPENROUTER_API_KEY u Ollama local en 11434).',
      by_provider: [],
      results: [],
    };
  }

  const jobs = [];
  for (const provider of providers) {
    for (let i = 0; i < prompts.length; i += 1) {
      jobs.push({ provider, promptIndex: i + 1, prompt: prompts[i] });
    }
  }

  const rawTexts = [];
  const results = await mapWithConcurrency(jobs, 3, async (job) => {
    const reply = await queryLlmProvider(job.provider, job.prompt);
    if (!reply.ok) {
      return {
        provider: job.provider.label,
        provider_id: job.provider.id,
        model: reply.model,
        prompt_num: job.promptIndex,
        prompt: job.prompt,
        ok: false,
        mentioned: false,
        matched_aliases: '',
        snippet: '',
        error: reply.error,
      };
    }

    rawTexts.push(reply.text);
    const match = checkBrandMention(reply.text, geoConfig.brandAliases);
    return {
      provider: job.provider.label,
      provider_id: job.provider.id,
      model: reply.model,
      prompt_num: job.promptIndex,
      prompt: job.prompt,
      ok: true,
      mentioned: match.mentioned,
      matched_aliases: match.matched.join(', '),
      snippet: reply.text.replace(/\s+/g, ' ').slice(0, 220),
      error: '',
    };
  });

  const competitors = extractCompetitorMentions(rawTexts, geoConfig);

  const byProvider = providers.map((p) => {
    const rows = results.filter((r) => r.provider_id === p.id);
    const successful = rows.filter((r) => r.ok);
    const mentions = successful.filter((r) => r.mentioned).length;
    const sovPct = successful.length > 0 ? Number(((mentions / successful.length) * 100).toFixed(1)) : 0;
    return {
      provider: p.label,
      modelo_usado: successful[0]?.model || p.models[0],
      prompts_ok: successful.length,
      prompts_total: rows.length,
      menciones: mentions,
      share_of_voice_pct: sovPct,
      errores: rows.length - successful.length,
    };
  });

  const successfulAll = results.filter((r) => r.ok);
  const mentionsAll = successfulAll.filter((r) => r.mentioned).length;
  const overallSovPct =
    successfulAll.length > 0 ? Number(((mentionsAll / successfulAll.length) * 100).toFixed(1)) : 0;

  let baselineInfo = { previous_sov_pct: null, previous_date: null, delta_pct: null };
  const reportsDir = options.reportsDir;
  let baselineSaved = { local: false, supabase: false };
  if (successfulAll.length > 0) {
    let prev = reportsDir ? loadLatestGeoBaseline(geoConfig.client, reportsDir) : null;
    if (!prev) {
      prev = await loadLatestGeoBaselineFromSupabase(env, geoConfig.client);
    }
    if (prev && typeof prev.overall_share_of_voice_pct === 'number') {
      baselineInfo = {
        previous_sov_pct: prev.overall_share_of_voice_pct,
        previous_date: prev.measured_at || null,
        delta_pct: Number((overallSovPct - prev.overall_share_of_voice_pct).toFixed(1)),
      };
    }

    const snapshot = {
      client: geoConfig.client,
      brand_name: geoConfig.brandName,
      site_url: geoConfig.siteUrl || null,
      measured_at: new Date().toISOString(),
      prompts_count: prompts.length,
      successful_calls: successfulAll.length,
      mentions_count: mentionsAll,
      overall_share_of_voice_pct: overallSovPct,
      previous_sov_pct: baselineInfo.previous_sov_pct,
      delta_pct: baselineInfo.delta_pct,
      by_provider: byProvider,
      competitors,
    };

    if (reportsDir) {
      const baselineDir = path.join(reportsDir, 'geo_baselines');
      fs.mkdirSync(baselineDir, { recursive: true });
      const baselineFile = path.join(baselineDir, `${geoConfig.client}_latest.json`);
      fs.writeFileSync(baselineFile, JSON.stringify(snapshot, null, 2), 'utf8');
      baselineSaved.local = true;
    }

    const supaSave = await saveGeoBaselineToSupabase(env, snapshot);
    baselineSaved.supabase = Boolean(supaSave?.ok);
  }

  return {
    ok: successfulAll.length > 0,
    code: successfulAll.length > 0 ? 'OK' : 'ALL_PROVIDERS_FAILED',
    brand_name: geoConfig.brandName,
    prompts_count: prompts.length,
    successful_calls: successfulAll.length,
    mentions_count: mentionsAll,
    overall_share_of_voice_pct: overallSovPct,
    baseline: baselineInfo,
    baseline_saved: baselineSaved,
    by_provider: byProvider,
    competitors,
    results,
  };
}
