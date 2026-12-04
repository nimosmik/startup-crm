import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addCustomerNote,
  createCustomer,
  createDatabase,
  createReservation,
  customersToCsv,
  deleteCustomer,
  deleteReservation,
  getCustomer,
  getDashboardMetrics,
  listCustomers,
  listReservations,
  reservationsToCsv,
  seedDemoData,
  updateReservation,
} from '../src/db.js';

describe('Database Layer (Korean Customers & Reservations)', () => {
  it('seeds Korean demo data once and computes dashboard metrics', () => {
    const db = createDatabase(':memory:');
    assert.equal(seedDemoData(db), true);
    assert.equal(seedDemoData(db), false);

    const metrics = getDashboardMetrics(db);
    assert.equal(metrics.totalCustomers, 5);
    assert.equal(metrics.todayCount, 3);
    assert.equal(metrics.pendingCount, 1);
    assert.ok(metrics.expectedRevenue > 0);
    db.close();
  });

  it('auto-creates customer on walk-in reservation, logs notes, and exports BOM CSV', () => {
    const db = createDatabase(':memory:');

    // Booking for a brand-new walk-in customer automatically creates a customer row
    const res = createReservation(db, {
      customer_name: '강다은',
      customer_phone: '010-9999-1234',
      service_name: '1:1 컨설팅',
      reservation_date: '2026-12-20',
      reservation_time: '14:00',
      price: 80000,
      status: 'pending',
    });
    assert.ok(res.id > 0);
    assert.ok(res.customer_id > 0);

    const updated = updateReservation(db, res.id, { status: 'confirmed' });
    assert.equal(updated.status, 'confirmed');

    const note = addCustomerNote(db, res.customer_id, {
      type: 'consult',
      content: '사전 자료 이메일 발송 완료',
    });
    assert.ok(note.id > 0);

    const customer = getCustomer(db, res.customer_id);
    assert.equal(customer.reservations.length, 1);
    assert.equal(customer.notes.length, 1);

    // UTF-8 BOM CSV checks
    const resCsv = reservationsToCsv(listReservations(db));
    assert.equal(resCsv.startsWith('\uFEFF'), true);
    assert.match(resCsv, /강다은/);

    const custCsv = customersToCsv(listCustomers(db));
    assert.equal(custCsv.startsWith('\uFEFF'), true);
    assert.match(custCsv, /강다은/);

    assert.equal(deleteReservation(db, res.id), true);
    assert.equal(deleteCustomer(db, res.customer_id), true);
    db.close();
  });

  it('creates explicit customer and queries by grade', () => {
    const db = createDatabase(':memory:');
    createCustomer(db, { name: '윤서연', phone: '010-1111-2222', grade: 'vip' });
    createCustomer(db, { name: '한도윤', phone: '010-3333-4444', grade: 'new' });

    assert.equal(listCustomers(db, { grade: 'vip' }).length, 1);
    assert.equal(listCustomers(db, { q: '윤서연' }).length, 1);
    db.close();
  });
});
