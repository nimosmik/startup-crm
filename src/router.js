import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CUSTOMER_GRADES,
  RESERVATION_STATUSES,
  addCustomerNote,
  createCustomer,
  createReservation,
  customersToCsv,
  deleteCustomer,
  deleteCustomerNote,
  deleteReservation,
  exportAllData,
  getCustomer,
  getDashboardMetrics,
  getReservation,
  listCustomers,
  listReservations,
  reservationsToCsv,
  updateCustomer,
  updateReservation,
} from './db.js';
import { generateReservationMessage } from './ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function sendText(res, statusCode, contentType, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 1_000_000) {
      throw new Error('요청 데이터가 너무 큽니다.');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('올바르지 않은 JSON 형식입니다.');
  }
}

function serveStatic(res, pathname) {
  const cleanPath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return sendJson(res, 404, { error: 'Not found' });
  }
  const ext = path.extname(resolved).toLowerCase();
  const content = fs.readFileSync(resolved);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': content.length,
  });
  res.end(content);
}

export function createRequestHandler(db) {
  return async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      // Health & Metadata
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, {
          status: 'ok',
          version: '0.2.0',
          aiEnabled: Boolean(process.env.ANTHROPIC_API_KEY),
        });
      }

      if (pathname === '/api/meta' && method === 'GET') {
        return sendJson(res, 200, {
          statuses: RESERVATION_STATUSES,
          grades: CUSTOMER_GRADES,
        });
      }

      if (pathname === '/api/dashboard' && method === 'GET') {
        return sendJson(res, 200, getDashboardMetrics(db));
      }

      // Reservations
      if (pathname === '/api/reservations' && method === 'GET') {
        const reservations = listReservations(db, {
          q: url.searchParams.get('q') || '',
          status: url.searchParams.get('status') || '',
          range: url.searchParams.get('range') || '',
          date: url.searchParams.get('date') || '',
        });
        return sendJson(res, 200, { reservations });
      }

      if (pathname === '/api/reservations' && method === 'POST') {
        const body = await readJsonBody(req);
        const reservation = createReservation(db, body);
        return sendJson(res, 201, { reservation });
      }

      const resMatch = pathname.match(/^\/api\/reservations\/(\d+)$/);
      if (resMatch) {
        const id = Number(resMatch[1]);
        if (method === 'GET') {
          const reservation = getReservation(db, id);
          if (!reservation) return sendJson(res, 404, { error: '예약을 찾을 수 없습니다.' });
          return sendJson(res, 200, { reservation });
        }
        if (method === 'PATCH' || method === 'PUT') {
          const body = await readJsonBody(req);
          const reservation = updateReservation(db, id, body);
          if (!reservation) return sendJson(res, 404, { error: '예약을 찾을 수 없습니다.' });
          return sendJson(res, 200, { reservation });
        }
        if (method === 'DELETE') {
          const deleted = deleteReservation(db, id);
          if (!deleted) return sendJson(res, 404, { error: '예약을 찾을 수 없습니다.' });
          return sendJson(res, 200, { deleted: true });
        }
      }

      const resMsgMatch = pathname.match(/^\/api\/reservations\/(\d+)\/message$/);
      if (resMsgMatch && method === 'POST') {
        const reservation = getReservation(db, Number(resMsgMatch[1]));
        if (!reservation) return sendJson(res, 404, { error: '예약을 찾을 수 없습니다.' });
        const draft = await generateReservationMessage(reservation);
        return sendJson(res, 200, { draft });
      }

      // Customers
      if (pathname === '/api/customers' && method === 'GET') {
        const customers = listCustomers(db, {
          q: url.searchParams.get('q') || '',
          grade: url.searchParams.get('grade') || '',
        });
        return sendJson(res, 200, { customers });
      }

      if (pathname === '/api/customers' && method === 'POST') {
        const body = await readJsonBody(req);
        const customer = createCustomer(db, body);
        return sendJson(res, 201, { customer });
      }

      const custMatch = pathname.match(/^\/api\/customers\/(\d+)$/);
      if (custMatch) {
        const id = Number(custMatch[1]);
        if (method === 'GET') {
          const customer = getCustomer(db, id);
          if (!customer) return sendJson(res, 404, { error: '고객을 찾을 수 없습니다.' });
          return sendJson(res, 200, { customer });
        }
        if (method === 'PATCH' || method === 'PUT') {
          const body = await readJsonBody(req);
          const customer = updateCustomer(db, id, body);
          if (!customer) return sendJson(res, 404, { error: '고객을 찾을 수 없습니다.' });
          return sendJson(res, 200, { customer });
        }
        if (method === 'DELETE') {
          const deleted = deleteCustomer(db, id);
          if (!deleted) return sendJson(res, 404, { error: '고객을 찾을 수 없습니다.' });
          return sendJson(res, 200, { deleted: true });
        }
      }

      const custNoteMatch = pathname.match(/^\/api\/customers\/(\d+)\/notes$/);
      if (custNoteMatch && method === 'POST') {
        const body = await readJsonBody(req);
        const note = addCustomerNote(db, Number(custNoteMatch[1]), body);
        if (!note) return sendJson(res, 404, { error: '고객을 찾을 수 없습니다.' });
        return sendJson(res, 201, { note });
      }

      const delNoteMatch = pathname.match(/^\/api\/notes\/(\d+)$/);
      if (delNoteMatch && method === 'DELETE') {
        const deleted = deleteCustomerNote(db, Number(delNoteMatch[1]));
        if (!deleted) return sendJson(res, 404, { error: '메모를 찾을 수 없습니다.' });
        return sendJson(res, 200, { deleted: true });
      }

      // Exports (UTF-8 BOM CSV for Korean Excel + JSON backup)
      if (pathname === '/api/export/reservations.csv' && method === 'GET') {
        const csv = reservationsToCsv(listReservations(db));
        return sendText(res, 200, 'text/csv; charset=utf-8', csv, {
          'Content-Disposition': 'attachment; filename="reservations.csv"',
        });
      }

      if (pathname === '/api/export/customers.csv' && method === 'GET') {
        const csv = customersToCsv(listCustomers(db));
        return sendText(res, 200, 'text/csv; charset=utf-8', csv, {
          'Content-Disposition': 'attachment; filename="customers.csv"',
        });
      }

      if (pathname === '/api/export/json' && method === 'GET') {
        const backup = exportAllData(db);
        return sendText(
          res,
          200,
          'application/json; charset=utf-8',
          JSON.stringify(backup, null, 2),
          { 'Content-Disposition': 'attachment; filename="startup-crm-backup.json"' }
        );
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'API 경로를 찾을 수 없습니다.' });
      }

      return serveStatic(res, pathname);
    } catch (err) {
      const isClientError = /필수|형식|입력|너무 큽니다|올바르지/i.test(err.message || '');
      return sendJson(res, isClientError ? 400 : 500, {
        error: err.message || '서버 오류가 발생했습니다.',
      });
    }
  };
}
