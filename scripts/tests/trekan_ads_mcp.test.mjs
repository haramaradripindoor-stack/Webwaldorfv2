import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MCP_SCRIPT = path.resolve(__dirname, '..', 'trekan_ads_mcp.mjs');

function runMcpRequests(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [MCP_SCRIPT], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      const messages = stdout
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l));
      resolve({ code, messages, stderr });
    });

    for (const req of requests) {
      child.stdin.write(JSON.stringify(req) + '\n');
    }
    child.stdin.end();
  });
}

test('trekan_ads_mcp responds to initialize, tools/list, and tools/call', async () => {
  const { code, messages, stderr } = await runMcpRequests([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'trekan_pixel_health', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'trekan_funnel_metrics', arguments: {} } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'trekan_audit_campaigns', arguments: {} } },
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'trekan_ga4_report', arguments: {} } },
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'trekan_google_ads_campaigns', arguments: {} } },
  ]);

  assert.equal(code, 0, `MCP exited with stderr: ${stderr}`);
  assert.equal(messages.length, 7);

  const initRes = messages.find((m) => m.id === 1);
  assert.equal(initRes.result.serverInfo.name, 'trekan-paid-media-mcp');

  const listRes = messages.find((m) => m.id === 2);
  const toolNames = listRes.result.tools.map((t) => t.name);
  assert.deepEqual(toolNames, [
    'trekan_audit_campaigns',
    'trekan_funnel_metrics',
    'trekan_pixel_health',
    'trekan_ga4_report',
    'trekan_ga4_key_events',
    'trekan_google_ads_campaigns',
    'trekan_google_ads_keywords',
  ]);

  const pixelRes = JSON.parse(messages.find((m) => m.id === 3).result.content[0].text);
  assert.equal(pixelRes.pixel_id, '1351193506984796');
  assert.equal(pixelRes.gtm_id, 'GTM-NWT7GVSD');
  assert.equal(pixelRes.google.ga4.measurement_id, 'G-WNCT5SCLQ9');

  const funnelRes = JSON.parse(messages.find((m) => m.id === 4).result.content[0].text);
  assert.equal(funnelRes.ok, true);
  assert.equal(typeof funnelRes.total_leads, 'number');

  const auditRes = JSON.parse(messages.find((m) => m.id === 5).result.content[0].text);
  assert.equal(typeof auditRes.ok, 'boolean');

  const ga4Res = JSON.parse(messages.find((m) => m.id === 6).result.content[0].text);
  assert.equal(typeof ga4Res.ok, 'boolean');

  const gadsRes = JSON.parse(messages.find((m) => m.id === 7).result.content[0].text);
  assert.equal(typeof gadsRes.ok, 'boolean');
});
