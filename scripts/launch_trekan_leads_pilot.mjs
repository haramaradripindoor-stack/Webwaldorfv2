import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_AD_ACCOUNT_ID,
  DEFAULT_PIXEL_ID,
  loadLocalEnv,
} from './lib/trekan_paid_media_core.mjs';

const GRAPH_VERSION = 'v21.0';
const BASE_URL = `https://graph.facebook.com/${GRAPH_VERSION}`;
const VIDEO_BASE_URL = `https://graph-video.facebook.com/${GRAPH_VERSION}`;
const ASSETS_DIR =
  '/Users/felipeandresvivancocornejo/Downloads/FOTOS_Y_VIDEOS_TREKAN_NUEVOS/CAMPANA_MATRICULAS_2027';

const PAGE_ID = '593570633832768';
const IG_ACTOR_ID = '17841470279792011';
const LANDING_URL = 'https://www.colegiowaldorftrekan.cl/admision';
const UTM_TAGS =
  'utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}';

function requireToken(env) {
  const token = env.META_MANAGEMENT_TOKEN || env.META_ACCESS_TOKEN;
  if (!token) {
    throw new Error('Falta META_MANAGEMENT_TOKEN o META_ACCESS_TOKEN en .env.local');
  }
  return token;
}

async function graphPostForm(endpoint, params, token) {
  const body = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${BASE_URL}/${endpoint}`, { method: 'POST', body });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(`Meta API error en ${endpoint}: ${JSON.stringify(json.error || json)}`);
  }
  return json;
}

async function uploadAdImage(adAccountId, filePath, token) {
  const form = new FormData();
  const bytes = fs.readFileSync(filePath);
  form.append('filename', new Blob([bytes], { type: 'image/jpeg' }), path.basename(filePath));
  form.append('access_token', token);

  const res = await fetch(`${BASE_URL}/${adAccountId}/adimages`, {
    method: 'POST',
    body: form,
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(`Error subiendo imagen ${filePath}: ${JSON.stringify(json.error || json)}`);
  }
  const images = json.images || {};
  const firstKey = Object.keys(images)[0];
  if (!firstKey || !images[firstKey]?.hash) {
    throw new Error(`Respuesta inesperada en adimages: ${JSON.stringify(json)}`);
  }
  return images[firstKey].hash;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: { message: `Non-JSON (${res.status}): ${text.slice(0, 300)}` } };
  }
}

function getCliArg(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.slice(2).find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

async function uploadAdVideo(adAccountId, filePath, title, token) {
  const form = new FormData();
  const bytes = fs.readFileSync(filePath);
  form.append('source', new Blob([bytes], { type: 'video/mp4' }), path.basename(filePath));
  form.append('title', title);
  form.append('access_token', token);

  const res = await fetch(`${VIDEO_BASE_URL}/${adAccountId}/advideos`, {
    method: 'POST',
    body: form,
  });
  const json = await parseJsonSafe(res);
  if (!res.ok || json.error || !json.id) {
    throw new Error(`Error subiendo video ${filePath}: ${JSON.stringify(json.error || json)}`);
  }
  return json.id;
}

async function createVideoAd({
  adAccountId,
  adsetId,
  pixelId,
  imageHash,
  videoId,
  adName,
  title,
  message,
  token,
}) {
  const objectStorySpec = {
    page_id: PAGE_ID,
    instagram_user_id: IG_ACTOR_ID,
    video_data: {
      video_id: videoId,
      image_hash: imageHash,
      title,
      message,
      link_description: 'Jardín Infantil a 8° Básico · Parque Ivian, Puerto Varas',
      call_to_action: {
        type: 'APPLY_NOW',
        value: { link: LANDING_URL },
      },
    },
  };

  const creative = await graphPostForm(
    `${adAccountId}/adcreatives`,
    {
      name: `Creative - ${adName}`,
      object_story_spec: JSON.stringify(objectStorySpec),
      url_tags: UTM_TAGS,
    },
    token
  );

  const ad = await graphPostForm(
    `${adAccountId}/ads`,
    {
      name: adName,
      adset_id: adsetId,
      creative: JSON.stringify({ creative_id: creative.id }),
      tracking_specs: JSON.stringify([
        { 'action.type': ['offsite_conversion'], fb_pixel: [pixelId] },
      ]),
      status: 'PAUSED',
    },
    token
  );

  return { adId: ad.id, creativeId: creative.id };
}

async function main() {
  const env = loadLocalEnv();
  const token = requireToken(env);
  const adAccountId = env.META_AD_ACCOUNT_ID || DEFAULT_AD_ACCOUNT_ID;
  const pixelId = env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || env.META_PIXEL_ID || DEFAULT_PIXEL_ID;

  console.log(`Cuenta: ${adAccountId} | Pixel: ${pixelId}`);

  // 1. Subir portada y ambos videos 9:16 (reutilizando IDs si se pasan por CLI)
  const thumbPath = path.join(ASSETS_DIR, 'PORTADA_PUBLICIDAD_MATRICULAS_2027.jpg');
  let imageHash = getCliArg('image-hash');
  if (imageHash) {
    console.log(`1/5 Reutilizando portada image_hash=${imageHash}`);
  } else {
    console.log('1/5 Subiendo portada (thumbnail)...');
    imageHash = await uploadAdImage(adAccountId, thumbPath, token);
    console.log(`    image_hash=${imageHash}`);
  }

  const videoAPath = path.join(ASSETS_DIR, 'REEL_CAMPANA_ADMISION_2027_4K_OFICIAL.mp4');
  let videoAId = getCliArg('video-a-id');
  if (videoAId) {
    console.log(`2/5 Reutilizando Ad A videoAId=${videoAId}`);
  } else {
    console.log('2/5 Subiendo Ad A (Reel Oficial 48s)...');
    videoAId = await uploadAdVideo(
      adAccountId,
      videoAPath,
      'Trekan Admision 2027 - Reel Oficial 48s',
      token
    );
    console.log(`    videoAId=${videoAId}`);
  }

  const videoBPath =
    getCliArg('video-b-path') ||
    path.join(ASSETS_DIR, 'REEL_ORIGINAL_WHATSAPP_4K_CON_PLACA_FINAL.mp4');
  let videoBId = getCliArg('video-b-id');
  if (videoBId) {
    console.log(`3/5 Reutilizando Ad B videoBId=${videoBId}`);
  } else {
    console.log(`3/5 Subiendo Ad B (${path.basename(videoBPath)})...`);
    videoBId = await uploadAdVideo(
      adAccountId,
      videoBPath,
      'Trekan Admision 2027 - Reel Organico 64s',
      token
    );
    console.log(`    videoBId=${videoBId}`);
  }

  // 2. Crear campaña OUTCOME_LEADS (PAUSED)
  console.log('4/5 Creando campaña y AdSet optimizado a Lead (Pixel + CAPI)...');
  const campaign = await graphPostForm(
    `${adAccountId}/campaigns`,
    {
      name: '[TREKAN] Admisión 2027 - Leads Web Cuenca del Lago',
      objective: 'OUTCOME_LEADS',
      status: 'PAUSED',
      special_ad_categories: '["NONE"]',
      is_adset_budget_sharing_enabled: 'false',
    },
    token
  );
  console.log(`    campaignId=${campaign.id}`);

  const adset = await graphPostForm(
    `${adAccountId}/adsets`,
    {
      name: 'FRIO - Puerto Varas +25km (28-46) - Reels & Stories - Lead Web',
      campaign_id: campaign.id,
      status: 'PAUSED',
      optimization_goal: 'OFFSITE_CONVERSIONS',
      billing_event: 'IMPRESSIONS',
      bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
      daily_budget: '6000',
      promoted_object: JSON.stringify({
        pixel_id: pixelId,
        custom_event_type: 'LEAD',
      }),
      targeting: JSON.stringify({
        geo_locations: {
          custom_locations: [
            {
              latitude: -41.3195,
              longitude: -72.9854,
              radius: 25,
              distance_unit: 'kilometer',
            },
          ],
        },
        age_min: 28,
        age_max: 46,
        publisher_platforms: ['instagram', 'facebook'],
        instagram_positions: ['reels', 'story'],
        facebook_positions: ['facebook_reels', 'story'],
        targeting_automation: { advantage_audience: 0 },
      }),
    },
    token
  );
  console.log(`    adsetId=${adset.id}`);

  // 3. Crear Ads A y B en test paralelo
  console.log('5/5 Creando creativos + anuncios A/B (PAUSED)...');
  const adA = await createVideoAd({
    adAccountId,
    adsetId: adset.id,
    pixelId,
    imageHash,
    videoId: videoAId,
    adName: 'AD-01 | Reel Oficial 48s | Refugio sin Pantallas',
    title: 'Admisión 2027 · Jardín a 8° Básico en Puerto Varas',
    message: [
      '🌿 ¿Y si tu hijo creciera aprendiendo entre bosque, calma y cero pantallas?',
      '',
      'En Colegio Waldorf Trekan (Parque Ivian, Puerto Varas) acompañamos cada etapa desde Jardín Infantil hasta 8° Básico con grupos contenidos, aprendizaje vivo y ritmo humano.',
      '',
      '📌 Admisión 2027 abierta — cupos limitados por curso.',
      '👇 Postula en línea en 2 minutos y agenda tu encuentro de bienvenida.',
    ].join('\n'),
    token,
  });

  const adB = await createVideoAd({
    adAccountId,
    adsetId: adset.id,
    pixelId,
    imageHash,
    videoId: videoBId,
    adName: 'AD-02 | Reel Orgánico 64s | Vida Real en Trekan',
    title: 'Conoce Colegio Waldorf Trekan · Admisión 2027',
    message: [
      '🏡 Así se vive una mañana real en Colegio Waldorf Trekan, Parque Ivian.',
      '',
      'Educación viva de Jardín a 8° Básico en la cuenca del Lago Llanquihue: arte, movimiento, naturaleza y vínculo genuino con cada familia.',
      '',
      '📌 Postulaciones Admisión 2027 abiertas.',
      '👇 Revisa niveles disponibles y agenda tu visita aquí.',
    ].join('\n'),
    token,
  });

  console.log('\n=== DESPLIEGUE COMPLETO (ESTADO: PAUSED) ===');
  console.log(JSON.stringify({ campaignId: campaign.id, adsetId: adset.id, imageHash, videoAId, videoBId, adA, adB }, null, 2));
}

main().catch((err) => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
