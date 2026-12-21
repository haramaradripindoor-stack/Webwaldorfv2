import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const REQUIRED_ROUTES = [
  'app/admin/cms/page.tsx',
  'app/admin/portada/page.tsx',
  'app/admin/noticias/page.tsx',
  'app/admin/media/page.tsx',
  'app/admin/admisiones/page.tsx',
  'app/admin/analitica/page.tsx',
  'app/admin/manual/page.tsx',
  'app/admin/campanas/page.tsx',
  'app/admin/whatsapp/page.tsx',
  'app/api/admin/health/route.ts',
  'app/api/admin/media/route.ts',
  'app/api/analytics/ux/route.ts',
  'app/llms.txt/route.ts',
  'app/robots.ts',
  'lib/aiReferrer.ts',
  'supabase/migrations/20261219_lidr_admin_standard_v1.sql',
  'supabase/migrations/20261221_lidr_admin_standard_v2.sql',
];

const ZERO_LEAK_FILES = [
  'app/admin/analitica/page.tsx',
  'app/admin/media/page.tsx',
  'app/admin/portada/page.tsx',
  'app/admin/noticias/page.tsx',
  'app/admin/admisiones/page.tsx',
  'app/admin/cms/page.tsx',
  'app/admin/manual/page.tsx',
];

let failures = 0;

for (const rel of REQUIRED_ROUTES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`[verify:admin] MISSING: ${rel}`);
    failures++;
  }
}

for (const rel of ZERO_LEAK_FILES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, 'utf8');
  if (/SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|META_CAPI_ACCESS_TOKEN|GMAIL_APP_PASSWORD/.test(content)) {
    console.error(`[verify:admin] ZERO-LEAK FAIL: secret env name referenced inside client file ${rel}`);
    failures++;
  }
}

const healthSrc = fs.readFileSync(path.join(ROOT, 'app/api/admin/health/route.ts'), 'utf8');
if (!healthSrc.includes('last_reviewed_at')) {
  console.error('[verify:admin] FAIL: health/route.ts does not check last_reviewed_at');
  failures++;
}

if (failures > 0) {
  process.exit(1);
}

console.log(`[verify:admin] PASS (${REQUIRED_ROUTES.length} routes/files + ${ZERO_LEAK_FILES.length} Zero-Leak client checks)`);
