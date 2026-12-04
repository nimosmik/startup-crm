import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const RESERVATION_STATUSES = [
  { id: 'pending', label: '예약 대기', tone: 'yellow' },
  { id: 'confirmed', label: '예약 확정', tone: 'brand' },
  { id: 'completed', label: '방문 완료', tone: 'green' },
  { id: 'cancelled', label: '예약 취소', tone: 'grey' },
  { id: 'noshow', label: '노쇼', tone: 'red' },
];

export const CUSTOMER_GRADES = [
  { id: 'new', label: '신규', tone: 'blue' },
  { id: 'regular', label: '단골', tone: 'green' },
  { id: 'vip', label: 'VIP', tone: 'brand' },
  { id: 'inactive', label: '휴면', tone: 'grey' },
];

const VALID_STATUS_IDS = new Set(RESERVATION_STATUSES.map((s) => s.id));
const VALID_GRADE_IDS = new Set(CUSTOMER_GRADES.map((g) => g.id));

export function createDatabase(dbPath = process.env.CRM_DB_PATH || './data/startup-crm.db') {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      grade TEXT NOT NULL DEFAULT 'new',
      tags TEXT DEFAULT '',
      memo TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      service_name TEXT NOT NULL,
      reservation_date TEXT NOT NULL,
      reservation_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 60,
      price INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'confirmed',
      staff TEXT DEFAULT '',
      memo TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS customer_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'memo',
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(reservation_date, reservation_time);
    CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
    CREATE INDEX IF NOT EXISTS idx_reservations_customer ON reservations(customer_id);
    CREATE INDEX IF NOT EXISTS idx_customers_grade ON customers(grade);
  `);

  return db;
}

function getLocalDateOffset(days = 0) {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function seedDemoData(db, { force = false } = {}) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  if (existing.count > 0 && !force) return false;

  if (force) {
    db.exec('DELETE FROM customer_notes; DELETE FROM reservations; DELETE FROM customers;');
  }

  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, phone, email, grade, tags, memo)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const c1 = insertCustomer.run(
    '김지민',
    '010-2341-8890',
    'jimin.kim@example.kr',
    'vip',
    '정기이용,오전선호',
    '항상 오전 10~11시 시간대를 선호하심. 주차 안내 필요.'
  ).lastInsertRowid;

  const c2 = insertCustomer.run(
    '박서준',
    '010-5512-3041',
    'seojun.park@example.kr',
    'regular',
    '소개방문,패키지',
    '지인 소개로 첫 방문 후 정기권 이용 중.'
  ).lastInsertRowid;

  const c3 = insertCustomer.run(
    '이하늘',
    '010-8910-4421',
    'haneul.lee@example.kr',
    'new',
    '네이버예약,첫방문',
    '첫 방문 상담 예약. 시작 10분 전 안내 문자 요청.'
  ).lastInsertRowid;

  const c4 = insertCustomer.run(
    '최유진',
    '010-7743-1920',
    'yujin.choi@example.kr',
    'vip',
    '기업제휴,주말선호',
    '세금계산서 발행 요청 고객.'
  ).lastInsertRowid;

  const c5 = insertCustomer.run(
    '정민수',
    '010-3321-6078',
    '',
    'inactive',
    '재방문유도',
    '지난달 이후 방문 없음. 다음 달 프로모션 안내 예정.'
  ).lastInsertRowid;

  const insertReservation = db.prepare(`
    INSERT INTO reservations (
      customer_id, customer_name, customer_phone, service_name,
      reservation_date, reservation_time, duration_min, price, status, staff, memo
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertReservation.run(
    c1,
    '김지민',
    '010-2341-8890',
    '1:1 맞춤 컨설팅 (60분)',
    getLocalDateOffset(0),
    '10:30',
    60,
    120000,
    'confirmed',
    '대표',
    '사전 질문지 제출 완료'
  );

  insertReservation.run(
    c3,
    '이하늘',
    '010-8910-4421',
    '초기 진단 & 체험 세션',
    getLocalDateOffset(0),
    '14:00',
    45,
    55000,
    'pending',
    '매니저 A',
    '입금 확인 후 확정 전환 필요'
  );

  insertReservation.run(
    c2,
    '박서준',
    '010-5512-3041',
    '정기 케어 프로그램',
    getLocalDateOffset(0),
    '16:30',
    60,
    90000,
    'confirmed',
    '대표',
    '3회차 방문'
  );

  insertReservation.run(
    c4,
    '최유진',
    '010-7743-1920',
    '프리미엄 패키지 세션',
    getLocalDateOffset(1),
    '11:00',
    90,
    180000,
    'confirmed',
    '대표',
    '자료 사전 발송 완료'
  );

  insertReservation.run(
    c1,
    '김지민',
    '010-2341-8890',
    '1:1 맞춤 컨설팅 (60분)',
    getLocalDateOffset(-3),
    '10:00',
    60,
    120000,
    'completed',
    '대표',
    '만족도 높음, 다음 주 재예약 완료'
  );

  insertReservation.run(
    c5,
    '정민수',
    '010-3321-6078',
    '기본 상담 세션',
    getLocalDateOffset(-7),
    '15:00',
    60,
    60000,
    'cancelled',
    '매니저 A',
    '개인 일정으로 사전 취소'
  );

  const insertNote = db.prepare(`
    INSERT INTO customer_notes (customer_id, type, content)
    VALUES (?, ?, ?)
  `);

  insertNote.run(c1, 'visit', '3회 연속 재방문. 다음 달 정기 패키지 전환 의향 있음.');
  insertNote.run(c3, 'consult', '카카오톡으로 주차 가능 여부 및 준비물 문의하셔서 안내 완료.');
  insertNote.run(c4, 'memo', '법인카드 결제 + 이메일 영수증 발송 선호.');

  return true;
}

/* -------------------- Customers -------------------- */

export function listCustomers(db, { q = '', grade = '' } = {}) {
  const clauses = [];
  const params = [];
  if (q) {
    clauses.push('(c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ? OR c.tags LIKE ? OR c.memo LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  if (grade && VALID_GRADE_IDS.has(grade)) {
    clauses.push('c.grade = ?');
    params.push(grade);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`
      SELECT
        c.*,
        COUNT(r.id) AS reservation_count,
        SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
        COALESCE(SUM(CASE WHEN r.status IN ('confirmed', 'completed') THEN r.price ELSE 0 END), 0) AS total_spent,
        MAX(r.reservation_date) AS last_reservation_date
      FROM customers c
      LEFT JOIN reservations r ON r.customer_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY c.updated_at DESC, c.id DESC
    `)
    .all(...params);
}

export function getCustomer(db, id) {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!customer) return null;
  const reservations = db
    .prepare(`
      SELECT * FROM reservations
      WHERE customer_id = ?
      ORDER BY reservation_date DESC, reservation_time DESC
    `)
    .all(id);
  const notes = db
    .prepare(`
      SELECT * FROM customer_notes
      WHERE customer_id = ?
      ORDER BY created_at DESC, id DESC
    `)
    .all(id);
  return { ...customer, reservations, notes };
}

export function createCustomer(db, payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('고객 이름은 필수입니다.');
  const grade = VALID_GRADE_IDS.has(payload.grade) ? payload.grade : 'new';

  const info = db
    .prepare(`
      INSERT INTO customers (name, phone, email, grade, tags, memo)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(
      name,
      String(payload.phone || '').trim(),
      String(payload.email || '').trim(),
      grade,
      String(payload.tags || '').trim(),
      String(payload.memo || '').trim()
    );
  return getCustomer(db, info.lastInsertRowid);
}

export function updateCustomer(db, id, payload) {
  const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!existing) return null;

  const next = {
    name: payload.name !== undefined ? String(payload.name).trim() : existing.name,
    phone: payload.phone !== undefined ? String(payload.phone).trim() : existing.phone,
    email: payload.email !== undefined ? String(payload.email).trim() : existing.email,
    grade: payload.grade && VALID_GRADE_IDS.has(payload.grade) ? payload.grade : existing.grade,
    tags: payload.tags !== undefined ? String(payload.tags).trim() : existing.tags,
    memo: payload.memo !== undefined ? String(payload.memo).trim() : existing.memo,
  };
  if (!next.name) throw new Error('고객 이름은 필수입니다.');

  db.prepare(`
    UPDATE customers
    SET name = ?, phone = ?, email = ?, grade = ?, tags = ?, memo = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(next.name, next.phone, next.email, next.grade, next.tags, next.memo, id);

  return getCustomer(db, id);
}

export function deleteCustomer(db, id) {
  const info = db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  return info.changes > 0;
}

export function addCustomerNote(db, customerId, payload) {
  const customer = db.prepare('SELECT id FROM customers WHERE id = ?').get(customerId);
  if (!customer) return null;
  const content = String(payload.content || '').trim();
  if (!content) throw new Error('메모 내용을 입력해 주세요.');
  const type = String(payload.type || 'memo').trim();
  const info = db
    .prepare('INSERT INTO customer_notes (customer_id, type, content) VALUES (?, ?, ?)')
    .run(customerId, type, content);
  return db.prepare('SELECT * FROM customer_notes WHERE id = ?').get(info.lastInsertRowid);
}

export function deleteCustomerNote(db, noteId) {
  const info = db.prepare('DELETE FROM customer_notes WHERE id = ?').run(noteId);
  return info.changes > 0;
}

/* -------------------- Reservations -------------------- */

export function listReservations(db, { q = '', status = '', range = '', date = '' } = {}) {
  const clauses = [];
  const params = [];
  const today = getLocalDateOffset(0);

  if (q) {
    clauses.push('(r.customer_name LIKE ? OR r.customer_phone LIKE ? OR r.service_name LIKE ? OR r.staff LIKE ? OR r.memo LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  if (status && VALID_STATUS_IDS.has(status)) {
    clauses.push('r.status = ?');
    params.push(status);
  }
  if (date) {
    clauses.push('r.reservation_date = ?');
    params.push(date);
  } else if (range === 'today') {
    clauses.push('r.reservation_date = ?');
    params.push(today);
  } else if (range === 'upcoming') {
    clauses.push('r.reservation_date >= ?');
    params.push(today);
  } else if (range === 'week') {
    clauses.push('r.reservation_date >= ? AND r.reservation_date <= ?');
    params.push(today, getLocalDateOffset(6));
  } else if (range === 'past') {
    clauses.push('r.reservation_date < ?');
    params.push(today);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`
      SELECT r.*, c.grade AS customer_grade
      FROM reservations r
      LEFT JOIN customers c ON r.customer_id = c.id
      ${where}
      ORDER BY r.reservation_date ASC, r.reservation_time ASC, r.id DESC
    `)
    .all(...params);
}

export function getReservation(db, id) {
  return (
    db
      .prepare(`
        SELECT r.*, c.grade AS customer_grade
        FROM reservations r
        LEFT JOIN customers c ON r.customer_id = c.id
        WHERE r.id = ?
      `)
      .get(id) || null
  );
}

export function createReservation(db, payload) {
  let customerId = payload.customer_id ? Number(payload.customer_id) : null;
  let customerName = String(payload.customer_name || '').trim();
  let customerPhone = String(payload.customer_phone || '').trim();

  if (customerId) {
    const existingCustomer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
    if (existingCustomer) {
      if (!customerName) customerName = existingCustomer.name;
      if (!customerPhone) customerPhone = existingCustomer.phone;
    } else {
      customerId = null;
    }
  } else if (customerName && payload.auto_create_customer !== false) {
    // Auto-create customer record when booking for a brand-new walk-in customer
    const matchByPhone = customerPhone
      ? db.prepare("SELECT id FROM customers WHERE phone = ? AND phone != ''").get(customerPhone)
      : null;
    if (matchByPhone) {
      customerId = matchByPhone.id;
    } else {
      const created = db
        .prepare('INSERT INTO customers (name, phone, grade) VALUES (?, ?, ?)')
        .run(customerName, customerPhone, 'new');
      customerId = Number(created.lastInsertRowid);
    }
  }

  if (!customerName) throw new Error('예약 고객 이름은 필수입니다.');
  const serviceName = String(payload.service_name || '').trim();
  if (!serviceName) throw new Error('서비스/예약 항목은 필수입니다.');
  const reservationDate = String(payload.reservation_date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reservationDate)) {
    throw new Error('예약 날짜는 YYYY-MM-DD 형식이어야 합니다.');
  }
  const reservationTime = String(payload.reservation_time || '').trim();
  if (!/^\d{2}:\d{2}$/.test(reservationTime)) {
    throw new Error('예약 시간은 HH:MM 형식이어야 합니다.');
  }

  const durationMin = Math.max(10, Number(payload.duration_min || 60));
  const price = Math.max(0, Math.round(Number(payload.price || 0)));
  const status = VALID_STATUS_IDS.has(payload.status) ? payload.status : 'confirmed';

  const info = db
    .prepare(`
      INSERT INTO reservations (
        customer_id, customer_name, customer_phone, service_name,
        reservation_date, reservation_time, duration_min, price, status, staff, memo
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      customerId,
      customerName,
      customerPhone,
      serviceName,
      reservationDate,
      reservationTime,
      durationMin,
      price,
      status,
      String(payload.staff || '').trim(),
      String(payload.memo || '').trim()
    );

  return getReservation(db, info.lastInsertRowid);
}

export function updateReservation(db, id, payload) {
  const existing = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id);
  if (!existing) return null;

  const next = {
    customer_id:
      payload.customer_id !== undefined
        ? payload.customer_id
          ? Number(payload.customer_id)
          : null
        : existing.customer_id,
    customer_name:
      payload.customer_name !== undefined ? String(payload.customer_name).trim() : existing.customer_name,
    customer_phone:
      payload.customer_phone !== undefined ? String(payload.customer_phone).trim() : existing.customer_phone,
    service_name:
      payload.service_name !== undefined ? String(payload.service_name).trim() : existing.service_name,
    reservation_date:
      payload.reservation_date !== undefined ? String(payload.reservation_date).trim() : existing.reservation_date,
    reservation_time:
      payload.reservation_time !== undefined ? String(payload.reservation_time).trim() : existing.reservation_time,
    duration_min:
      payload.duration_min !== undefined ? Math.max(10, Number(payload.duration_min)) : existing.duration_min,
    price: payload.price !== undefined ? Math.max(0, Math.round(Number(payload.price))) : existing.price,
    status: payload.status && VALID_STATUS_IDS.has(payload.status) ? payload.status : existing.status,
    staff: payload.staff !== undefined ? String(payload.staff).trim() : existing.staff,
    memo: payload.memo !== undefined ? String(payload.memo).trim() : existing.memo,
  };

  if (!next.customer_name) throw new Error('예약 고객 이름은 필수입니다.');
  if (!next.service_name) throw new Error('서비스/예약 항목은 필수입니다.');

  db.prepare(`
    UPDATE reservations
    SET customer_id = ?, customer_name = ?, customer_phone = ?, service_name = ?,
        reservation_date = ?, reservation_time = ?, duration_min = ?, price = ?,
        status = ?, staff = ?, memo = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    next.customer_id,
    next.customer_name,
    next.customer_phone,
    next.service_name,
    next.reservation_date,
    next.reservation_time,
    next.duration_min,
    next.price,
    next.status,
    next.staff,
    next.memo,
    id
  );

  return getReservation(db, id);
}

export function deleteReservation(db, id) {
  const info = db.prepare('DELETE FROM reservations WHERE id = ?').run(id);
  return info.changes > 0;
}

/* -------------------- Dashboard & Exports -------------------- */

export function getDashboardMetrics(db) {
  const today = getLocalDateOffset(0);
  const weekEnd = getLocalDateOffset(6);
  const reservations = db.prepare('SELECT * FROM reservations').all();
  const customers = db.prepare('SELECT grade FROM customers').all();

  const todayAll = reservations.filter((r) => r.reservation_date === today && r.status !== 'cancelled');
  const todayConfirmed = todayAll.filter((r) => r.status === 'confirmed' || r.status === 'completed').length;
  const pendingCount = reservations.filter((r) => r.status === 'pending' && r.reservation_date >= today).length;
  const weekUpcoming = reservations.filter(
    (r) =>
      r.reservation_date >= today &&
      r.reservation_date <= weekEnd &&
      (r.status === 'confirmed' || r.status === 'pending')
  ).length;
  const expectedRevenue = reservations
    .filter((r) => r.status === 'confirmed' || r.status === 'completed')
    .reduce((sum, r) => sum + Number(r.price || 0), 0);
  const vipCount = customers.filter((c) => c.grade === 'vip' || c.grade === 'regular').length;

  return {
    today,
    todayCount: todayAll.length,
    todayConfirmed,
    pendingCount,
    weekUpcoming,
    expectedRevenue,
    totalCustomers: customers.length,
    vipCount,
  };
}

export function exportAllData(db) {
  return {
    exportedAt: new Date().toISOString(),
    version: '0.2.0',
    customers: db.prepare('SELECT * FROM customers ORDER BY id ASC').all(),
    reservations: db.prepare('SELECT * FROM reservations ORDER BY id ASC').all(),
    customer_notes: db.prepare('SELECT * FROM customer_notes ORDER BY id ASC').all(),
  };
}

function toCsvWithBom(headers, rows) {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map((h) => escapeCell(h.label)).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCell(row[h.key])).join(','));
  }
  // Prepend UTF-8 BOM so Korean text opens cleanly in Microsoft Excel
  return '\uFEFF' + lines.join('\r\n');
}

export function reservationsToCsv(rows) {
  return toCsvWithBom(
    [
      { key: 'id', label: '번호' },
      { key: 'reservation_date', label: '예약일' },
      { key: 'reservation_time', label: '시간' },
      { key: 'customer_name', label: '고객명' },
      { key: 'customer_phone', label: '연락처' },
      { key: 'service_name', label: '서비스명' },
      { key: 'duration_min', label: '소요시간(분)' },
      { key: 'price', label: '금액(원)' },
      { key: 'status', label: '상태' },
      { key: 'staff', label: '담당자' },
      { key: 'memo', label: '메모' },
    ],
    rows
  );
}

export function customersToCsv(rows) {
  return toCsvWithBom(
    [
      { key: 'id', label: '번호' },
      { key: 'name', label: '고객명' },
      { key: 'phone', label: '연락처' },
      { key: 'email', label: '이메일' },
      { key: 'grade', label: '등급' },
      { key: 'tags', label: '태그' },
      { key: 'reservation_count', label: '총예약수' },
      { key: 'total_spent', label: '누적금액(원)' },
      { key: 'last_reservation_date', label: '최근예약일' },
      { key: 'memo', label: '메모' },
    ],
    rows
  );
}
