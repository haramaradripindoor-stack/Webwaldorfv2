import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { OAuth2Client } from 'google-auth-library';
import { REPO_ROOT, loadLocalEnv } from './lib/trekan_paid_media_core.mjs';
import { fetchTrekanGa4Report, auditTrekanGoogleAds, fetchTrekanSearchConsoleQueries } from './lib/trekan_google_mcp.mjs';

const SCOPES = [
  'https://www.googleapis.com/auth/adwords',
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/analytics.edit',
  'https://www.googleapis.com/auth/webmasters.readonly',
];

function parseArgs(argv) {
  const opts = {
    client: '',
    port: 0,
    redirectUri: '',
    code: '',
    openBrowser: true,
    dryRun: false,
    timeoutSec: 300,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--no-open') opts.openBrowser = false;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--client' && argv[i + 1]) opts.client = argv[++i].trim();
    else if (arg.startsWith('--client=')) opts.client = arg.slice('--client='.length).trim();
    else if (arg === '--port' && argv[i + 1]) opts.port = Number(argv[++i]);
    else if (arg.startsWith('--port=')) opts.port = Number(arg.slice('--port='.length));
    else if (arg === '--redirect-uri' && argv[i + 1]) opts.redirectUri = argv[++i].trim();
    else if (arg.startsWith('--redirect-uri=')) opts.redirectUri = arg.slice('--redirect-uri='.length).trim();
    else if (arg === '--code' && argv[i + 1]) opts.code = argv[++i].trim();
    else if (arg.startsWith('--code=')) opts.code = arg.slice('--code='.length).trim();
    else if (arg === '--timeout' && argv[i + 1]) opts.timeoutSec = Number(argv[++i]);
    else if (arg.startsWith('--timeout=')) opts.timeoutSec = Number(arg.slice('--timeout='.length));
  }

  if (!Number.isFinite(opts.port) || opts.port < 0 || opts.port > 65535) opts.port = 0;
  if (!Number.isFinite(opts.timeoutSec) || opts.timeoutSec < 30) opts.timeoutSec = 300;
  return opts;
}

function resolveTargetEnvPath(clientId) {
  const normalized = String(clientId || '').trim();
  if (!normalized || normalized === 'trekan' || normalized === 'default') {
    return path.join(REPO_ROOT, '.env.local');
  }
  if (!/^[a-z0-9_-]+$/i.test(normalized)) {
    throw new Error(`Invalid client_id "${normalized}".`);
  }
  return path.join(REPO_ROOT, '.env.clients', `${normalized}.env`);
}

function upsertEnvVar(filePath, key, value) {
  const sanitized = String(value || '').replace(/[\r\n]/g, '').trim();
  if (!sanitized) throw new Error(`Refusing to write empty value for ${key}`);

  const exists = fs.existsSync(filePath);
  const raw = exists ? fs.readFileSync(filePath, 'utf8') : '';
  const lines = raw ? raw.split(/\r?\n/) : [];
  const linePattern = new RegExp(`^\\s*${key}\\s*=`);
  let updated = false;

  const nextLines = lines.map((line) => {
    if (linePattern.test(line)) {
      updated = true;
      return `${key}=${sanitized}`;
    }
    return line;
  });

  if (!updated) {
    if (nextLines.length > 0 && nextLines[nextLines.length - 1] !== '') {
      nextLines.push('');
    }
    nextLines.push(`${key}=${sanitized}`);
  }

  fs.writeFileSync(filePath, `${nextLines.join('\n').replace(/\n+$/, '\n')}`, { encoding: 'utf8', mode: 0o600 });
}

function openUrlInBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  execFile(cmd, args, (err) => {
    if (err) {
      console.warn(`⚠️ No se pudo abrir el navegador automáticamente (${err.message}). Abre la URL manualmente.`);
    }
  });
}

async function verifyUpdatedEnv(clientId) {
  const freshEnv = loadLocalEnv(REPO_ROOT, clientId);
  const [ga4, gads, gsc] = await Promise.all([
    fetchTrekanGa4Report(freshEnv, { startDate: '7daysAgo', endDate: 'today' }),
    auditTrekanGoogleAds(freshEnv, { dateRange: 'LAST_7_DAYS' }),
    fetchTrekanSearchConsoleQueries(freshEnv, { client: clientId || 'trekan', days: 7, rowLimit: 5 }),
  ]);

  console.log(`   - Verificación GA4: ${ga4.ok ? `OK (${ga4.overview?.sessions ?? 0} sesiones 7d)` : `${ga4.code} (${ga4.error})`}`);
  console.log(`   - Verificación Google Ads: ${gads.ok ? `OK (${gads.campaigns?.length ?? 0} campañas)` : `${gads.code} (${gads.error})`}`);
  console.log(`   - Verificación Search Console: ${gsc.ok ? `OK (${gsc.queries?.length ?? 0} consultas 7d)` : `${gsc.code} (${gsc.error})`}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = loadLocalEnv(REPO_ROOT, opts.client);
  const targetEnvPath = resolveTargetEnvPath(opts.client);

  const clientId = env.GOOGLE_OAUTH_CLIENT_ID || env.GA4_OAUTH_CLIENT_ID || env.GOOGLE_ADS_OAUTH_CLIENT_ID;
  const clientSecret = env.GOOGLE_OAUTH_CLIENT_SECRET || env.GA4_OAUTH_CLIENT_SECRET || env.GOOGLE_ADS_OAUTH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('❌ Faltan GOOGLE_OAUTH_CLIENT_ID o GOOGLE_OAUTH_CLIENT_SECRET en el entorno.');
    process.exitCode = 1;
    return;
  }

  if (opts.code) {
    const redirectUri = opts.redirectUri || 'http://127.0.0.1:8765/oauth2callback';
    const oauth2Client = new OAuth2Client(clientId, clientSecret, redirectUri);
    const { tokens } = await oauth2Client.getToken(opts.code);
    if (!tokens.refresh_token) {
      console.error('❌ Google no devolvió refresh_token. Revoca el acceso previo en myaccount.google.com/permissions y reintenta con prompt=consent.');
      process.exitCode = 1;
      return;
    }
    upsertEnvVar(targetEnvPath, 'GOOGLE_OAUTH_REFRESH_TOKEN', tokens.refresh_token);
    console.log(`✅ GOOGLE_OAUTH_REFRESH_TOKEN actualizado en ${path.relative(REPO_ROOT, targetEnvPath)} (valor oculto).`);
    await verifyUpdatedEnv(opts.client);
    return;
  }

  const state = crypto.randomBytes(16).toString('hex');

  if (opts.dryRun) {
    const previewPort = opts.port || 8765;
    const redirectUri = opts.redirectUri || `http://127.0.0.1:${previewPort}/oauth2callback`;
    const oauth2Client = new OAuth2Client(clientId, clientSecret, redirectUri);
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: SCOPES,
      state,
      include_granted_scopes: true,
    });
    console.log('✅ Dry-run Google OAuth2:');
    console.log(`   - Archivo destino: ${path.relative(REPO_ROOT, targetEnvPath)}`);
    console.log(`   - Redirect URI: ${redirectUri}`);
    console.log(`   - Scopes: ${SCOPES.join(', ')}`);
    console.log(`   - Auth URL generada: ${authUrl.slice(0, 80)}...`);
    return;
  }

  let server;
  let timeoutHandle;

  await new Promise((resolve, reject) => {
    server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        if (reqUrl.pathname !== '/oauth2callback') {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }

        const errParam = reqUrl.searchParams.get('error');
        const code = reqUrl.searchParams.get('code');
        const returnedState = reqUrl.searchParams.get('state');

        if (errParam) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<h1>Autorización cancelada</h1><p>${errParam}</p>`);
          clearTimeout(timeoutHandle);
          server.close();
          reject(new Error(`Google OAuth error: ${errParam}`));
          return;
        }

        if (!code || returnedState !== state) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>Estado o código OAuth inválido</h1>');
          clearTimeout(timeoutHandle);
          server.close();
          reject(new Error('Invalid OAuth state or missing authorization code.'));
          return;
        }

        const address = server.address();
        const redirectUri = opts.redirectUri || `http://127.0.0.1:${address.port}/oauth2callback`;
        const oauth2Client = new OAuth2Client(clientId, clientSecret, redirectUri);
        const { tokens } = await oauth2Client.getToken(code);

        if (!tokens.refresh_token) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>Falta refresh_token</h1><p>Revoca el permiso previo en myaccount.google.com/permissions y reintenta.</p>');
          clearTimeout(timeoutHandle);
          server.close();
          reject(new Error('Google did not return a refresh_token.'));
          return;
        }

        upsertEnvVar(targetEnvPath, 'GOOGLE_OAUTH_REFRESH_TOKEN', tokens.refresh_token);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>Listo: Google OAuth renovado</h1><p>GOOGLE_OAUTH_REFRESH_TOKEN guardado en .env.local. Ya puedes cerrar esta pestaña.</p>');

        clearTimeout(timeoutHandle);
        server.close();
        console.log(`✅ GOOGLE_OAUTH_REFRESH_TOKEN actualizado en ${path.relative(REPO_ROOT, targetEnvPath)} (valor oculto).`);
        await verifyUpdatedEnv(opts.client);
        resolve();
      } catch (err) {
        clearTimeout(timeoutHandle);
        server.close();
        reject(err);
      }
    });

    server.listen(opts.port, '127.0.0.1', () => {
      const address = server.address();
      const redirectUri = opts.redirectUri || `http://127.0.0.1:${address.port}/oauth2callback`;
      const oauth2Client = new OAuth2Client(clientId, clientSecret, redirectUri);
      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: SCOPES,
        state,
        include_granted_scopes: true,
      });

      console.log(`🔐 Escuchando callback OAuth2 en ${redirectUri}`);
      console.log('👉 Abre esta URL y autoriza con la cuenta de Google Ads / GA4:\n');
      console.log(authUrl);
      console.log('');

      if (opts.openBrowser) {
        openUrlInBrowser(authUrl);
      }

      timeoutHandle = setTimeout(() => {
        server.close();
        reject(new Error(`Timeout de ${opts.timeoutSec}s esperando autorización OAuth.`));
      }, opts.timeoutSec * 1000);
    });
  });
}

main().catch((err) => {
  console.error('❌ Error renovando Google OAuth:', err.message);
  process.exitCode = 1;
});
