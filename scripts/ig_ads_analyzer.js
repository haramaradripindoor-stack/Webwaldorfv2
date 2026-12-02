const fs = require('fs');
const path = require('path');

function loadEnvToken() {
  if (process.env.META_MANAGEMENT_TOKEN || process.env.META_ACCESS_TOKEN) {
    return process.env.META_MANAGEMENT_TOKEN || process.env.META_ACCESS_TOKEN;
  }
  const envPath = path.resolve(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return '';
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const idx = line.indexOf('=');
    if (idx <= 0) continue;
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (k === 'META_MANAGEMENT_TOKEN' || k === 'META_ACCESS_TOKEN') return v;
  }
  return '';
}

const token = loadEnvToken();
const adAccountId = process.env.META_AD_ACCOUNT_ID || 'act_179839693305358';

async function fetchAds() {
  if (!token) {
    console.error('❌ Falta META_MANAGEMENT_TOKEN o META_ACCESS_TOKEN en .env.local');
    process.exitCode = 1;
    return;
  }

  try {
    console.log('🔍 Buscando campañas en la cuenta publicitaria...');
    const res = await fetch(`https://graph.facebook.com/v21.0/${adAccountId}/campaigns?fields=name,status,effective_status,objective,start_time,stop_time&limit=10&access_token=${encodeURIComponent(token)}`);
    const data = await res.json();

    if (data.error) {
      console.error('❌ Error API Meta Ads:', data.error.message);
      console.error('ℹ️ Acción requerida: Regenera un System User Token permanente (ads_read + ads_management) en Meta Business Manager y actualiza META_MANAGEMENT_TOKEN en .env.local.');
      return;
    }

    if (!data.data || data.data.length === 0) {
      console.log('No se encontraron campañas históricas recientes (o la cuenta está en blanco).');
      return;
    }

    console.log(`✅ Se encontraron ${data.data.length} campañas. Estado actual:\n`);
    data.data.forEach(camp => {
      console.log(`- Campaña: "${camp.name}"`);
      console.log(`  Estado: ${camp.effective_status || camp.status}`);
      console.log(`  Objetivo: ${camp.objective}`);
      console.log(`  Inicio: ${camp.start_time ? camp.start_time.split('T')[0] : 'N/A'}`);
      console.log(`  Fin: ${camp.stop_time ? camp.stop_time.split('T')[0] : 'Sin fecha de fin'}\n`);
    });
  } catch (e) {
    console.error('Fallo general:', e.message);
  }
}

fetchAds();
