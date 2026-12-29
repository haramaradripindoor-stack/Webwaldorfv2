import fs from 'node:fs';
import { GoogleAuth, OAuth2Client } from 'google-auth-library';

const GA4_DATA_API = 'https://analyticsdata.googleapis.com/v1beta';
const GA4_ADMIN_API = 'https://analyticsadmin.googleapis.com/v1beta';
const GOOGLE_ADS_API_VERSION = process.env.GOOGLE_ADS_API_VERSION || 'v24';
const GOOGLE_ADS_API = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}`;

const GA4_SCOPES = ['https://www.googleapis.com/auth/analytics.readonly'];
const GA4_EDIT_SCOPES = ['https://www.googleapis.com/auth/analytics.edit'];
const GOOGLE_ADS_SCOPES = ['https://www.googleapis.com/auth/adwords'];

function parseServiceAccount(env) {
  const rawJson = env.GA4_SERVICE_ACCOUNT_JSON || env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (rawJson) {
    const trimmed = rawJson.trim();
    if (trimmed.startsWith('{')) {
      return JSON.parse(trimmed);
    }
    if (fs.existsSync(trimmed)) {
      return JSON.parse(fs.readFileSync(trimmed, 'utf8'));
    }
  }
  const keyFile = env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyFile && fs.existsSync(keyFile)) {
    return JSON.parse(fs.readFileSync(keyFile, 'utf8'));
  }
  if (env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
    return {
      client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }
  return null;
}

function getOAuthCredentials(env, prefix = 'GOOGLE') {
  const clientId = env[`${prefix}_OAUTH_CLIENT_ID`] || env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = env[`${prefix}_OAUTH_CLIENT_SECRET`] || env.GOOGLE_OAUTH_CLIENT_SECRET;
  const refreshToken = env[`${prefix}_OAUTH_REFRESH_TOKEN`] || env[`${prefix}_REFRESH_TOKEN`] || env.GOOGLE_OAUTH_REFRESH_TOKEN;
  if (clientId && clientSecret && refreshToken) {
    return { clientId, clientSecret, refreshToken };
  }
  return null;
}

/**
 * Obtains a Google OAuth2 access token from Service Account or Refresh Token.
 */
async function getGoogleAccessToken(env, { scopes, oauthPrefix = 'GOOGLE', allowServiceAccount = true }) {
  const oauth = getOAuthCredentials(env, oauthPrefix);
  if (oauth) {
    const client = new OAuth2Client(oauth.clientId, oauth.clientSecret);
    client.setCredentials({ refresh_token: oauth.refreshToken });
    const { token } = await client.getAccessToken();
    if (!token) throw new Error('Could not obtain Google OAuth2 access token.');
    return { token, authMode: 'oauth2' };
  }

  if (allowServiceAccount) {
    const credentials = parseServiceAccount(env);
    if (credentials) {
      const auth = new GoogleAuth({ credentials, scopes });
      const client = await auth.getClient();
      const { token } = await client.getAccessToken();
      if (!token) throw new Error('Could not obtain Google Service Account access token.');
      return { token, authMode: 'service_account' };
    }
  }

  return null;
}

export function inspectGoogleMcpConfig(env) {
  const sa = Boolean(parseServiceAccount(env));
  const gaOauth = Boolean(getOAuthCredentials(env, 'GA4'));
  const adsOauth = Boolean(getOAuthCredentials(env, 'GOOGLE_ADS'));

  return {
    ga4: {
      property_id: env.GA4_PROPERTY_ID || null,
      measurement_id: env.NEXT_PUBLIC_GA_ID || 'G-WNCT5SCLQ9',
      credentials_configured: sa || gaOauth,
      auth_mode: gaOauth ? 'oauth2' : sa ? 'service_account' : null,
    },
    google_ads: {
      customer_id: env.GOOGLE_ADS_CUSTOMER_ID || null,
      login_customer_id: env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || null,
      api_version: GOOGLE_ADS_API_VERSION,
      developer_token_required: false,
      developer_token_configured: Boolean(env.GOOGLE_ADS_DEVELOPER_TOKEN),
      credentials_configured: adsOauth || sa,
      auth_mode: adsOauth ? 'oauth2' : sa ? 'service_account' : null,
    },
  };
}

function normalizePropertyId(raw) {
  return String(raw || '').replace(/^properties\//, '').trim();
}

function normalizeCustomerId(raw) {
  return String(raw || '').replace(/-/g, '').trim();
}

async function runGa4Report(propertyId, token, body) {
  const res = await fetch(`${GA4_DATA_API}/properties/${propertyId}:runReport`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(json.error?.message || `GA4 Data API HTTP ${res.status}`);
  }
  return json;
}

function mapReportRows(report) {
  const dims = (report.dimensionHeaders || []).map((h) => h.name);
  const mets = (report.metricHeaders || []).map((h) => h.name);
  return (report.rows || []).map((row) => {
    const out = {};
    dims.forEach((d, i) => {
      out[d] = row.dimensionValues?.[i]?.value ?? '';
    });
    mets.forEach((m, i) => {
      const raw = row.metricValues?.[i]?.value ?? '0';
      out[m] = Number(raw);
    });
    return out;
  });
}

function formatGoogleAuthError(code, err) {
  const message = err?.message || String(err);
  const isInvalidGrant = /invalid_grant/i.test(message);
  return {
    ok: false,
    code,
    error: message,
    ...(isInvalidGrant
      ? {
          action_required:
            'Refresh token OAuth2 expirado/revocado. Ejecuta "npm run auth:google" (y pasa OAuth consent screen a Production en Google Cloud para evitar expiración cada 7 días).',
        }
      : {}),
  };
}

/**
 * Fetches GA4 overview, source/medium, key events, and top pages for Trekan.
 */
export async function fetchTrekanGa4Report(env, options = {}) {
  const propertyId = normalizePropertyId(options.propertyId || env.GA4_PROPERTY_ID);
  if (!propertyId) {
    return {
      ok: false,
      code: 'MISSING_GA4_PROPERTY_ID',
      error: 'GA4_PROPERTY_ID no configurado en .env.local.',
      action_required: 'Agregar GA4_PROPERTY_ID=<ID numérico de la propiedad GA4> en .env.local.',
    };
  }

  let auth;
  try {
    auth = await getGoogleAccessToken(env, { scopes: GA4_SCOPES, oauthPrefix: 'GA4' });
  } catch (err) {
    return formatGoogleAuthError('GA4_AUTH_ERROR', err);
  }

  if (!auth) {
    return {
      ok: false,
      code: 'MISSING_GA4_CREDENTIALS',
      error: 'Faltan credenciales Google para GA4 Data API.',
      action_required: 'Configurar GA4_SERVICE_ACCOUNT_JSON (o GOOGLE_APPLICATION_CREDENTIALS) o GOOGLE_OAUTH_CLIENT_ID/SECRET/REFRESH_TOKEN en .env.local.',
    };
  }

  const dateRanges = [{ startDate: options.startDate || '30daysAgo', endDate: options.endDate || 'today' }];

  try {
    const [overviewRaw, sourcesRaw, eventsRaw, pagesRaw] = await Promise.all([
      runGa4Report(propertyId, auth.token, {
        dateRanges,
        metrics: [
          { name: 'activeUsers' },
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'eventCount' },
          { name: 'keyEvents' },
        ],
      }),
      runGa4Report(propertyId, auth.token, {
        dateRanges,
        dimensions: [{ name: 'sessionSourceMedium' }],
        metrics: [{ name: 'sessions' }, { name: 'activeUsers' }, { name: 'keyEvents' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 15,
      }),
      runGa4Report(propertyId, auth.token, {
        dateRanges,
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }, { name: 'keyEvents' }],
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
        limit: 20,
      }),
      runGa4Report(propertyId, auth.token, {
        dateRanges,
        dimensions: [{ name: 'pagePath' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }, { name: 'keyEvents' }],
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
        limit: 15,
      }),
    ]);

    return {
      ok: true,
      property_id: propertyId,
      date_range: dateRanges[0],
      overview: mapReportRows(overviewRaw)[0] || {},
      sources: mapReportRows(sourcesRaw),
      events: mapReportRows(eventsRaw),
      top_pages: mapReportRows(pagesRaw),
    };
  } catch (err) {
    return { ok: false, code: 'GA4_API_ERROR', error: err.message };
  }
}

/**
 * Lists (and optionally ensures) GA4 Key Events via Analytics Admin API.
 */
export async function fetchTrekanGa4KeyEvents(env, options = {}) {
  const propertyId = normalizePropertyId(options.propertyId || env.GA4_PROPERTY_ID);
  if (!propertyId) {
    return {
      ok: false,
      code: 'MISSING_GA4_PROPERTY_ID',
      error: 'GA4_PROPERTY_ID no configurado en .env.local.',
    };
  }

  const needEdit = Boolean(options.ensureGenerateLead);
  let auth;
  try {
    auth = await getGoogleAccessToken(env, {
      scopes: needEdit ? GA4_EDIT_SCOPES : GA4_SCOPES,
      oauthPrefix: 'GA4',
    });
  } catch (err) {
    return formatGoogleAuthError('GA4_AUTH_ERROR', err);
  }

  if (!auth) {
    return {
      ok: false,
      code: 'MISSING_GA4_CREDENTIALS',
      error: 'Faltan credenciales Google para GA4 Admin API.',
    };
  }

  try {
    const listRes = await fetch(`${GA4_ADMIN_API}/properties/${propertyId}/keyEvents`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    const listJson = await listRes.json();
    if (!listRes.ok || listJson.error) {
      return { ok: false, code: 'GA4_ADMIN_ERROR', error: listJson.error?.message || `HTTP ${listRes.status}` };
    }

    let keyEvents = listJson.keyEvents || [];
    let created = null;

    const hasGenerateLead = keyEvents.some((k) => k.eventName === 'generate_lead');
    if (needEdit && !hasGenerateLead) {
      const createRes = await fetch(`${GA4_ADMIN_API}/properties/${propertyId}/keyEvents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventName: 'generate_lead',
          countingMethod: 'ONCE_PER_SESSION',
        }),
      });
      const createJson = await createRes.json();
      if (!createRes.ok || createJson.error) {
        return {
          ok: false,
          code: 'GA4_KEY_EVENT_CREATE_ERROR',
          error: createJson.error?.message || `HTTP ${createRes.status}`,
          existing_key_events: keyEvents,
        };
      }
      created = createJson;
      keyEvents = [...keyEvents, createJson];
    }

    return {
      ok: true,
      property_id: propertyId,
      generate_lead_is_key_event: keyEvents.some((k) => k.eventName === 'generate_lead'),
      created_key_event: created,
      key_events: keyEvents.map((k) => ({
        name: k.name,
        eventName: k.eventName,
        countingMethod: k.countingMethod,
        createTime: k.createTime,
      })),
    };
  } catch (err) {
    return { ok: false, code: 'GA4_ADMIN_ERROR', error: err.message };
  }
}

async function runGoogleAdsQuery(env, customerId, query) {
  const developerToken = env.GOOGLE_ADS_DEVELOPER_TOKEN;

  let auth;
  try {
    auth = await getGoogleAccessToken(env, { scopes: GOOGLE_ADS_SCOPES, oauthPrefix: 'GOOGLE_ADS' });
  } catch (err) {
    return formatGoogleAuthError('GOOGLE_ADS_AUTH_ERROR', err);
  }

  if (!auth) {
    return {
      ok: false,
      code: 'MISSING_GOOGLE_ADS_CREDENTIALS',
      error: 'Faltan credenciales OAuth2 para Google Ads API.',
      action_required: 'Configurar GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET y GOOGLE_OAUTH_REFRESH_TOKEN (scope adwords) en .env.local.',
    };
  }

  const headers = {
    Authorization: `Bearer ${auth.token}`,
    'Content-Type': 'application/json',
  };
  if (developerToken) {
    headers['developer-token'] = developerToken;
  }
  if (env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    headers['login-customer-id'] = normalizeCustomerId(env.GOOGLE_ADS_LOGIN_CUSTOMER_ID);
  }

  const res = await fetch(`${GOOGLE_ADS_API}/customers/${customerId}/googleAds:searchStream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query }),
  });

  const json = await res.json();
  if (!res.ok) {
    const errObj = json?.error || json?.[0]?.error;
    const authErr = errObj?.details?.[0]?.errors?.[0]?.errorCode?.authorizationError;
    const msg = errObj?.message || `Google Ads API HTTP ${res.status}`;
    const actionRequired = authErr === 'CUSTOMER_NOT_ENABLED'
      ? `La cuenta Google Ads ${customerId} aún no está habilitada (facturación/configuración pendiente en ads.google.com).`
      : undefined;
    return {
      ok: false,
      code: authErr || 'GOOGLE_ADS_API_ERROR',
      error: msg,
      ...(actionRequired ? { action_required: actionRequired } : {}),
      details: errObj?.details,
    };
  }

  const results = [];
  for (const chunk of Array.isArray(json) ? json : [json]) {
    if (Array.isArray(chunk.results)) results.push(...chunk.results);
  }
  return { ok: true, results };
}

/**
 * Audits Google Ads campaigns (spend, clicks, CTR, CPC, conversions, CPA) via GAQL.
 */
export async function auditTrekanGoogleAds(env, options = {}) {
  const customerId = normalizeCustomerId(options.customerId || env.GOOGLE_ADS_CUSTOMER_ID);
  if (!customerId) {
    return {
      ok: false,
      code: 'MISSING_GOOGLE_ADS_CUSTOMER_ID',
      error: 'GOOGLE_ADS_CUSTOMER_ID no configurado en .env.local.',
      action_required: 'Agregar GOOGLE_ADS_CUSTOMER_ID=<10 dígitos sin guiones> en .env.local.',
    };
  }

  const allowedRanges = new Set(['TODAY', 'YESTERDAY', 'LAST_7_DAYS', 'LAST_14_DAYS', 'LAST_30_DAYS', 'THIS_MONTH']);
  const dateRange = allowedRanges.has(options.dateRange) ? options.dateRange : 'LAST_30_DAYS';
  const maxCpaClp = Number(options.maxCpaClp || 8000);

  const query = `
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      campaign.advertising_channel_type,
      metrics.impressions,
      metrics.clicks,
      metrics.ctr,
      metrics.average_cpc,
      metrics.cost_micros,
      metrics.conversions,
      metrics.cost_per_conversion
    FROM campaign
    WHERE segments.date DURING ${dateRange}
      AND campaign.status != 'REMOVED'
    ORDER BY metrics.cost_micros DESC
  `;

  const res = await runGoogleAdsQuery(env, customerId, query);
  if (!res.ok) return res;

  const campaigns = res.results.map((r) => {
    const m = r.metrics || {};
    const c = r.campaign || {};
    const spend = Number((Number(m.costMicros || 0) / 1_000_000).toFixed(0));
    const conversions = Number(m.conversions || 0);
    const cpa = conversions > 0 ? Number((Number(m.costPerConversion || 0) / 1_000_000).toFixed(0)) : 0;
    const ctrPct = Number((Number(m.ctr || 0) * 100).toFixed(2));
    const cpc = Number((Number(m.averageCpc || 0) / 1_000_000).toFixed(0));

    const alerts = [];
    if (c.status === 'ENABLED' && spend > 0 && ctrPct < 2.0) alerts.push('LOW_SEARCH_CTR (<2%)');
    if (c.status === 'ENABLED' && conversions > 0 && cpa > maxCpaClp) alerts.push(`HIGH_CPA (>${maxCpaClp} CLP)`);
    if (c.status === 'ENABLED' && spend >= maxCpaClp * 2 && conversions === 0) alerts.push('SPEND_NO_CONVERSIONS');

    return {
      campaign_id: c.id,
      campaign_name: c.name,
      status: c.status,
      channel: c.advertisingChannelType,
      impressions: Number(m.impressions || 0),
      clicks: Number(m.clicks || 0),
      ctr_pct: ctrPct,
      cpc_clp: cpc,
      spend_clp: spend,
      conversions,
      cpa_clp: cpa,
      alerts,
    };
  });

  return {
    ok: true,
    customer_id: customerId,
    date_range: dateRange,
    campaigns,
    alerts_summary: campaigns.filter((c) => c.alerts.length > 0).map((c) => ({ campaign_name: c.campaign_name, alerts: c.alerts })),
  };
}

/**
 * Fetches Google Ads Search keyword performance & Quality Score via GAQL.
 */
export async function fetchTrekanGoogleAdsKeywords(env, options = {}) {
  const customerId = normalizeCustomerId(options.customerId || env.GOOGLE_ADS_CUSTOMER_ID);
  if (!customerId) {
    return {
      ok: false,
      code: 'MISSING_GOOGLE_ADS_CUSTOMER_ID',
      error: 'GOOGLE_ADS_CUSTOMER_ID no configurado en .env.local.',
    };
  }

  const allowedRanges = new Set(['LAST_7_DAYS', 'LAST_14_DAYS', 'LAST_30_DAYS', 'THIS_MONTH']);
  const dateRange = allowedRanges.has(options.dateRange) ? options.dateRange : 'LAST_30_DAYS';

  const query = `
    SELECT
      campaign.name,
      ad_group.name,
      ad_group_criterion.keyword.text,
      ad_group_criterion.keyword.match_type,
      ad_group_criterion.quality_info.quality_score,
      metrics.impressions,
      metrics.clicks,
      metrics.ctr,
      metrics.cost_micros,
      metrics.conversions
    FROM keyword_view
    WHERE segments.date DURING ${dateRange}
      AND ad_group_criterion.status != 'REMOVED'
    ORDER BY metrics.clicks DESC
    LIMIT 50
  `;

  const res = await runGoogleAdsQuery(env, customerId, query);
  if (!res.ok) return res;

  return {
    ok: true,
    customer_id: customerId,
    date_range: dateRange,
    keywords: res.results.map((r) => ({
      campaign_name: r.campaign?.name,
      ad_group_name: r.adGroup?.name,
      keyword: r.adGroupCriterion?.keyword?.text,
      match_type: r.adGroupCriterion?.keyword?.matchType,
      quality_score: r.adGroupCriterion?.qualityInfo?.qualityScore ?? null,
      impressions: Number(r.metrics?.impressions || 0),
      clicks: Number(r.metrics?.clicks || 0),
      ctr_pct: Number((Number(r.metrics?.ctr || 0) * 100).toFixed(2)),
      spend_clp: Number((Number(r.metrics?.costMicros || 0) / 1_000_000).toFixed(0)),
      conversions: Number(r.metrics?.conversions || 0),
    })),
  };
}

const GSC_API = 'https://www.googleapis.com/webmasters/v3';
const GSC_SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly'];

function toIsoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function classifyGscQuery({ position, impressions, ctrPct }) {
  if (position <= 3 && impressions >= 10 && ctrPct < 5) {
    return 'CTR bajo (revisar title/snippet/AI Overview)';
  }
  if (position >= 8 && position <= 20 && impressions >= 10) {
    return 'Quick win (pos 8-20: ampliar respuesta + FAQ)';
  }
  return '-';
}

function normalizeGscSiteCandidates(rawSiteUrl) {
  const trimmed = String(rawSiteUrl || '').trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('sc-domain:')) return [trimmed];
  const candidates = [];
  const withSlash = trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
  candidates.push(withSlash);
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const bareHost = parsed.hostname.replace(/^www\./i, '');
    if (bareHost) candidates.push(`sc-domain:${bareHost}`);
  } catch {
    // Keep only raw candidate
  }
  return Array.from(new Set(candidates));
}

/**
 * Fetches top Google Search Console queries ("lo más buscado") using existing
 * Google OAuth2 / Service Account credentials ($0, zero extra deps).
 */
export async function fetchTrekanSearchConsoleQueries(env, options = {}) {
  const isTrekan = String(options.client || env.CLIENT_ID || 'trekan').trim() === 'trekan';
  const rawSite = options.siteUrl || env.GSC_SITE_URL || env.SITE_URL || (isTrekan ? 'https://www.colegiowaldorftrekan.cl/' : '');
  const candidates = normalizeGscSiteCandidates(rawSite);

  if (candidates.length === 0) {
    return {
      ok: false,
      code: 'GSC_MISSING_SITE',
      error: 'GSC_SITE_URL o SITE_URL no configurado.',
      action_required: 'Configura GSC_SITE_URL (ej. sc-domain:tudominio.cl o https://www.tudominio.cl/).',
      queries: [],
    };
  }

  const oauth = getOAuthCredentials(env, 'GSC');
  const serviceAccount = parseServiceAccount(env);

  // Build ordered auth attempts: Service Account first only when OAuth is absent,
  // or fallback to Service Account when OAuth token lacks webmasters.readonly scope.
  const authAttempts = [];
  if (oauth) authAttempts.push({ mode: 'oauth2', allowServiceAccount: false });
  if (serviceAccount) authAttempts.push({ mode: 'service_account', allowServiceAccount: true });

  if (authAttempts.length === 0) {
    return {
      ok: false,
      code: 'GSC_MISSING_CREDENTIALS',
      error: 'Sin credenciales Google OAuth2 ni Service Account para Search Console.',
      action_required: 'Reutiliza OAuth2 agregando scope webmasters.readonly (npm run auth:google) o comparte GSC con el Service Account.',
      queries: [],
    };
  }

  const days = Math.min(Math.max(Number(options.days) || 30, 1), 365);
  const rowLimit = Math.min(Math.max(Number(options.rowLimit) || 25, 1), 100);
  // Search Console lags ~2-3 days; shift endDate back 2 days for stable data
  const endDate = options.endDate || toIsoDateDaysAgo(2);
  const startDate = options.startDate || toIsoDateDaysAgo(days + 2);
  const fetchImpl = options.fetchImpl || fetch;

  let lastStatus = 0;
  let lastError = '';
  for (const attempt of authAttempts) {
    let auth;
    try {
      auth = attempt.mode === 'service_account'
        ? await (async () => {
            const saAuth = new GoogleAuth({ credentials: serviceAccount, scopes: GSC_SCOPES });
            const saClient = await saAuth.getClient();
            const { token } = await saClient.getAccessToken();
            if (!token) throw new Error('Could not obtain Google Service Account access token.');
            return { token, authMode: 'service_account' };
          })()
        : await getGoogleAccessToken(env, {
            scopes: GSC_SCOPES,
            oauthPrefix: 'GSC',
            allowServiceAccount: false,
          });
    } catch (err) {
      lastStatus = 401;
      lastError = err?.message || String(err);
      continue;
    }
    if (!auth) continue;

    for (const siteUrl of candidates) {
      const endpoint = `${GSC_API}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate,
          endDate,
          dimensions: ['query'],
          rowLimit,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && !json.error) {
        const queries = (json.rows || [])
          .map((r) => {
            const clicks = Number(r.clicks || 0);
            const impressions = Number(r.impressions || 0);
            const ctrPct = Number((Number(r.ctr || 0) * 100).toFixed(2));
            const position = Number(Number(r.position || 0).toFixed(1));
            return {
              query: r.keys?.[0] || '',
              clicks,
              impressions,
              ctr_pct: ctrPct,
              position,
              diagnostico: classifyGscQuery({ position, impressions, ctrPct }),
            };
          })
          .filter((r) => r.query)
          .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);

        const totalClicks = queries.reduce((s, r) => s + r.clicks, 0);
        const totalImpressions = queries.reduce((s, r) => s + r.impressions, 0);
        return {
          ok: true,
          site_url: siteUrl,
          auth_mode: auth.authMode,
          start_date: startDate,
          end_date: endDate,
          total_clicks: totalClicks,
          total_impressions: totalImpressions,
          queries,
        };
      }

      lastStatus = res.status;
      lastError = json?.error?.message || `Search Console HTTP ${res.status}`;
      if (res.status !== 403 && res.status !== 404) break;
    }
  }

  const isScopeIssue = /insufficient|scope|permission/i.test(lastError) || lastStatus === 403;
  return {
    ok: false,
    code: isScopeIssue ? 'GSC_PERMISSION_OR_SCOPE' : 'GSC_API_ERROR',
    error: lastError,
    action_required: isScopeIssue
      ? 'Agrega scope https://www.googleapis.com/auth/webmasters.readonly al token OAuth2 o concede acceso de lectura al Service Account en Search Console.'
      : 'Verifica que GSC_SITE_URL coincida con la propiedad verificada en Search Console.',
    queries: [],
  };
}
