import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createActivity,
  createContact,
  createDatabase,
  createDeal,
  dealsToCsv,
  deleteContact,
  deleteDeal,
  getDashboardMetrics,
  getDeal,
  listContacts,
  listDeals,
  seedDemoData,
  toggleActivity,
  updateDeal,
} from '../src/db.js';

describe('Database Layer (SQLite)', () => {
  it('seeds demo data once and computes dashboard KPIs', () => {
    const db = createDatabase(':memory:');
    assert.equal(seedDemoData(db), true);
    assert.equal(seedDemoData(db), false);

    const metrics = getDashboardMetrics(db);
    assert.equal(metrics.contactsCount, 5);
    assert.equal(metrics.sales.openDeals, 3);
    assert.equal(metrics.fundraising.openDeals, 2);
    assert.equal(metrics.sales.totalPipeline, 60000);
    assert.equal(metrics.fundraising.totalPipeline, 1000000);
    db.close();
  });

  it('supports full Contact and Deal CRUD with stage probability updates', () => {
    const db = createDatabase(':memory:');
    const contact = createContact(db, {
      name: 'Jisoo Han',
      email: 'jisoo@example.com',
      company: 'K-Studio',
      category: 'customer',
      tags: 'early-adopter',
    });
    assert.ok(contact.id > 0);
    assert.equal(listContacts(db, { q: 'Jisoo' }).length, 1);

    const deal = createDeal(db, {
      title: 'K-Studio Annual License',
      pipeline: 'sales',
      stage: 'qualified',
      value: 12000,
      contact_id: contact.id,
      company: 'K-Studio',
    });
    assert.equal(deal.probability, 35);
    assert.equal(deal.contact_name, 'Jisoo Han');

    const moved = updateDeal(db, deal.id, { stage: 'won' });
    assert.equal(moved.stage, 'won');
    assert.equal(moved.probability, 100);

    const act = createActivity(db, {
      deal_id: deal.id,
      contact_id: contact.id,
      type: 'call',
      summary: 'Signed annual contract',
    });
    assert.equal(act.completed, 0);
    const toggled = toggleActivity(db, act.id);
    assert.equal(toggled.completed, 1);

    const fullDeal = getDeal(db, deal.id);
    assert.equal(fullDeal.activities.length, 1);

    const csv = dealsToCsv(listDeals(db));
    assert.match(csv, /K-Studio Annual License/);

    assert.equal(deleteDeal(db, deal.id), true);
    assert.equal(deleteContact(db, contact.id), true);
    db.close();
  });
});
