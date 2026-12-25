import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, loadLocalEnv } from './lib/trekan_paid_media_core.mjs';

const API_BASE = 'https://api.cron-job.org';
const TARGET_URL = 'https://www.colegiowaldorftrekan.cl/api/cron/paid-media-alerts?onlyOnAlert=1';
const JOB_TITLE = 'Trekan Paid Media & GEO Alerts (Daily)';

function upsertEnvValue(envPath, key, value) {
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(content)) {
    content = content.replace(re, `${key}=${value}`);
  } else {
    content = content.replace(/\s*$/, '\n') + `${key}=${value}\n`;
  }
  fs.writeFileSync(envPath, content, { mode: 0o600 });
  fs.chmodSync(envPath, 0o600);
}

function ensureCronSecret(env) {
  if (env.CRON_SECRET && String(env.CRON_SECRET).trim().length >= 16) {
    return String(env.CRON_SECRET).trim();
  }
  const secret = crypto.randomBytes(24).toString('hex');
  upsertEnvValue(path.join(REPO_ROOT, '.env.local'), 'CRON_SECRET', secret);
  return secret;
}

async function apiRequest(apiKey, route, options = {}) {
  const res = await fetch(`${API_BASE}${route}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`cron-job.org HTTP ${res.status}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const ensureTrekan = args.has('--ensure-trekan');
  const enableJob = args.has('--enable');
  const env = loadLocalEnv(REPO_ROOT);

  const apiKey = String(env.CRONJOB_API_KEY || '').trim();
  if (!apiKey) {
    console.error('❌ Falta CRONJOB_API_KEY en .env.local');
    process.exitCode = 1;
    return;
  }

  const list = await apiRequest(apiKey, '/jobs');
  const jobs = list.jobs || [];

  if (!ensureTrekan) {
    console.log(`cron-job.org jobs (${jobs.length}):`);
    for (const j of jobs) {
      console.log(`- [${j.jobId}] ${j.enabled ? 'ON ' : 'OFF'} | ${j.title} -> ${j.url.split('?')[0]}`);
    }
    return;
  }

  const cronSecret = ensureCronSecret(env);
  const existing = jobs.find((j) => String(j.url || '').includes('/api/cron/paid-media-alerts'));

  const jobPayload = {
    url: TARGET_URL,
    title: JOB_TITLE,
    enabled: enableJob,
    saveResponses: true,
    requestTimeout: 30,
    requestMethod: 0,
    schedule: {
      timezone: 'America/Santiago',
      expiresAt: 0,
      hours: [9],
      mdays: [-1],
      minutes: [0],
      months: [-1],
      wdays: [-1],
    },
    extendedData: {
      headers: {
        'x-cron-secret': cronSecret,
      },
      body: '',
    },
  };

  if (existing) {
    await apiRequest(apiKey, `/jobs/${existing.jobId}`, {
      method: 'PATCH',
      body: JSON.stringify({ job: jobPayload }),
    });
    console.log(`✅ cron-job.org actualizado: jobId=${existing.jobId} (enabled=${enableJob}) -> ${TARGET_URL}`);
  } else {
    const created = await apiRequest(apiKey, '/jobs', {
      method: 'PUT',
      body: JSON.stringify({ job: jobPayload }),
    });
    console.log(`✅ cron-job.org creado: jobId=${created.jobId} (enabled=${enableJob}) -> ${TARGET_URL}`);
  }
}

main().catch((err) => {
  console.error('❌ Error cron-job.org:', err.message);
  process.exitCode = 1;
});
