import { test, expect } from '@playwright/test';

test.describe('LIDR Admin Standard v2 & AEO Readiness', () => {
  test('robots.txt allows AI crawlers and disallows /admin/', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('GPTBot');
    expect(body).toContain('PerplexityBot');
    expect(body).toContain('ClaudeBot');
    expect(body).toContain('Disallow: /admin/');
  });

  test('llms.txt responds 200 with Trekan identity', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('Colegio Waldorf Trekan');
    expect(body).toContain('Puerto Varas');
  });

  test('unauthenticated admin routes redirect to /login and health API returns 401', async ({
    page,
    request,
  }) => {
    const apiRes = await request.get('/api/admin/health');
    expect(apiRes.status()).toBe(401);

    const paidMediaGet = await request.get('/api/admin/paid-media/report');
    expect(paidMediaGet.status()).toBe(401);

    const paidMediaPost = await request.post('/api/admin/paid-media/report', { data: { days: 30 } });
    expect(paidMediaPost.status()).toBe(401);

    const cronAlertsRes = await request.get('/api/cron/paid-media-alerts');
    expect(cronAlertsRes.status()).toBe(401);

    await page.goto('/admin/analitica');
    await expect(page).toHaveURL(/\/login/);
  });

  test('leads honeypot ignores spam without persisting and UX analytics validates schema', async ({
    request,
  }) => {
    const spamRes = await request.post('/api/leads', {
      data: {
        nombre_apoderado: 'Bot Test',
        email_apoderado: 'bot@example.com',
        website_url: 'https://spam.example.com',
      },
    });
    expect(spamRes.status()).toBe(200);
    const spamJson = await spamRes.json();
    expect(spamJson.ignored).toBe(true);

    for (const endpoint of ['/api/contacto', '/api/cotizacion', '/api/unsubscribe']) {
      const res = await request.post(endpoint, {
        data: { website_url: 'https://spam.example.com' },
      });
      expect(res.status()).toBe(200);
      const json = await res.json();
      expect(json.ignored).toBe(true);
    }

    const badUxRes = await request.post('/api/analytics/ux', {
      data: { event_type: 'invalid_event', path: '/admision' },
    });
    expect(badUxRes.status()).toBe(400);
  });

  test('hero video play/pause accessibility toggle updates aria-pressed', async ({ page }) => {
    await page.goto('/');
    const toggleBtn = page.locator('button[aria-label*="video de fondo"]');
    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
