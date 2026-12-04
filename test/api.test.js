import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';

describe('HTTP REST API Integration (Korean CRM)', () => {
  let ctx;

  after(async () => {
    if (ctx) {
      await new Promise((resolve) => ctx.server.close(resolve));
      ctx.db.close();
    }
  });

  it('serves Seed UI assets, reservations, customers, notes, messages, and BOM CSV', async () => {
    ctx = await startServer({ port: 0, host: '127.0.0.1', dbPath: ':memory:', seedDemo: true });
    const base = `http://127.0.0.1:${ctx.port}`;

    // Health & Seed UI static assets
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.status, 'ok');

    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /예약 관리/);
    assert.match(html, /design-system\/tokens\.css/);

    const tokensRes = await fetch(`${base}/design-system/tokens.css`);
    assert.equal(tokensRes.status, 200);

    // Create reservation
    const createRes = await fetch(`${base}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: '오민지',
        customer_phone: '010-4444-5555',
        service_name: '초기 진단 세션',
        reservation_date: '2026-12-15',
        reservation_time: '15:00',
        price: 70000,
      }),
    });
    assert.equal(createRes.status, 201);
    const { reservation } = await createRes.json();
    assert.equal(reservation.customer_name, '오민지');

    // Generate Korean reminder message
    const msgRes = await fetch(`${base}/api/reservations/${reservation.id}/message`, {
      method: 'POST',
    });
    assert.equal(msgRes.status, 200);
    const { draft } = await msgRes.json();
    assert.match(draft.message, /오민지님/);

    // Add note to auto-created customer
    const noteRes = await fetch(`${base}/api/customers/${reservation.customer_id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'consult', content: '카카오톡으로 안내 완료' }),
    });
    assert.equal(noteRes.status, 201);

    // Exports
    const resCsv = await (await fetch(`${base}/api/export/reservations.csv`)).text();
    assert.match(resCsv, /오민지/);

    const custCsv = await (await fetch(`${base}/api/export/customers.csv`)).text();
    assert.match(custCsv, /오민지/);

    const backup = await (await fetch(`${base}/api/export/json`)).json();
    assert.ok(Array.isArray(backup.customers) && backup.customers.length >= 6);
    assert.ok(Array.isArray(backup.reservations) && backup.reservations.length >= 7);
  });
});
