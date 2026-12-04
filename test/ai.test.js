import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildReservationMessageOffline } from '../src/ai.js';

describe('Korean Reservation Message Generator', () => {
  it('generates confirmed booking message with price and staff', () => {
    const result = buildReservationMessageOffline({
      customer_name: '김지민',
      service_name: '1:1 맞춤 컨설팅',
      reservation_date: '2026-12-10',
      reservation_time: '10:30',
      price: 120000,
      staff: '대표',
      status: 'confirmed',
    });
    assert.equal(result.mode, 'offline');
    assert.match(result.message, /김지민님/);
    assert.match(result.message, /120,000원/);
    assert.match(result.message, /예약이 확정/);
  });

  it('generates pending booking message appropriately', () => {
    const result = buildReservationMessageOffline({
      customer_name: '이하늘',
      service_name: '체험 세션',
      reservation_date: '2026-12-11',
      reservation_time: '14:00',
      status: 'pending',
    });
    assert.match(result.message, /예약 접수가 완료/);
  });
});
