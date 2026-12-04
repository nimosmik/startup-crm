import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';

describe('HTTP REST API Integration', () => {
  let ctx;

  after(async () => {
    if (ctx) {
      await new Promise((resolve) => ctx.server.close(resolve));
      ctx.db.close();
    }
  });

  it('serves health, static UI, CRUD endpoints, parser, and exports', async () => {
    ctx = await startServer({ port: 0, host: '127.0.0.1', dbPath: ':memory:', seedDemo: true });
    const base = `http://127.0.0.1:${ctx.port}`;

    // Health
    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    // Static HTML & Design System assets
    const uiRes = await fetch(`${base}/`);
    assert.equal(uiRes.status, 200);
    const html = await uiRes.text();
    assert.match(html, /startup-crm/);
    assert.match(html, /design-system\/tokens\.css/);

    const tokensRes = await fetch(`${base}/design-system/tokens.css`);
    assert.equal(tokensRes.status, 200);
    const uiKitRes = await fetch(`${base}/design-system/components/index.js`);
    assert.equal(uiKitRes.status, 200);

    // Create deal
    const createRes = await fetch(`${base}/api/deals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Beta Corp Pilot',
        pipeline: 'sales',
        stage: 'proposal',
        value: 15000,
        company: 'Beta Corp',
      }),
    });
    assert.equal(createRes.status, 201);
    const { deal } = await createRes.json();
    assert.equal(deal.title, 'Beta Corp Pilot');

    // Draft follow-up
    const draftRes = await fetch(`${base}/api/deals/${deal.id}/draft-followup`, {
      method: 'POST',
    });
    assert.equal(draftRes.status, 200);
    const { draft } = await draftRes.json();
    assert.ok(draft.subject && draft.body);

    // Export CSV & JSON
    const csvRes = await fetch(`${base}/api/export/csv?pipeline=sales`);
    assert.equal(csvRes.status, 200);
    const csv = await csvRes.text();
    assert.match(csv, /Beta Corp Pilot/);

    const jsonRes = await fetch(`${base}/api/export/json`);
    assert.equal(jsonRes.status, 200);
    const backup = await jsonRes.json();
    assert.ok(Array.isArray(backup.deals) && backup.deals.length >= 4);
  });
});
