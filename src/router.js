import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PIPELINES,
  createActivity,
  createContact,
  createDeal,
  dealsToCsv,
  deleteActivity,
  deleteContact,
  deleteDeal,
  exportAllData,
  getDashboardMetrics,
  getDeal,
  listActivities,
  listContacts,
  listDeals,
  toggleActivity,
  updateContact,
  updateDeal,
} from './db.js';
import { draftFollowupWithClaude, parseMeetingNoteOffline } from './ai.js';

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
      throw new Error('Request payload too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON body');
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
      // Health & metadata
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, {
          status: 'ok',
          version: '0.1.0',
          aiEnabled: Boolean(process.env.ANTHROPIC_API_KEY),
        });
      }

      if (pathname === '/api/pipelines' && method === 'GET') {
        return sendJson(res, 200, { pipelines: PIPELINES });
      }

      if (pathname === '/api/dashboard' && method === 'GET') {
        return sendJson(res, 200, getDashboardMetrics(db));
      }

      // Contacts
      if (pathname === '/api/contacts' && method === 'GET') {
        const contacts = listContacts(db, {
          q: url.searchParams.get('q') || '',
          category: url.searchParams.get('category') || '',
        });
        return sendJson(res, 200, { contacts });
      }

      if (pathname === '/api/contacts' && method === 'POST') {
        const body = await readJsonBody(req);
        const contact = createContact(db, body);
        return sendJson(res, 201, { contact });
      }

      const contactMatch = pathname.match(/^\/api\/contacts\/(\d+)$/);
      if (contactMatch) {
        const id = Number(contactMatch[1]);
        if (method === 'PATCH' || method === 'PUT') {
          const body = await readJsonBody(req);
          const contact = updateContact(db, id, body);
          if (!contact) return sendJson(res, 404, { error: 'Contact not found' });
          return sendJson(res, 200, { contact });
        }
        if (method === 'DELETE') {
          const deleted = deleteContact(db, id);
          if (!deleted) return sendJson(res, 404, { error: 'Contact not found' });
          return sendJson(res, 200, { deleted: true });
        }
      }

      // Deals
      if (pathname === '/api/deals' && method === 'GET') {
        const deals = listDeals(db, {
          pipeline: url.searchParams.get('pipeline') || '',
          stage: url.searchParams.get('stage') || '',
          q: url.searchParams.get('q') || '',
        });
        return sendJson(res, 200, { deals });
      }

      if (pathname === '/api/deals' && method === 'POST') {
        const body = await readJsonBody(req);
        const deal = createDeal(db, body);
        return sendJson(res, 201, { deal });
      }

      const dealMatch = pathname.match(/^\/api\/deals\/(\d+)$/);
      if (dealMatch) {
        const id = Number(dealMatch[1]);
        if (method === 'GET') {
          const deal = getDeal(db, id);
          if (!deal) return sendJson(res, 404, { error: 'Deal not found' });
          return sendJson(res, 200, { deal });
        }
        if (method === 'PATCH' || method === 'PUT') {
          const body = await readJsonBody(req);
          const deal = updateDeal(db, id, body);
          if (!deal) return sendJson(res, 404, { error: 'Deal not found' });
          return sendJson(res, 200, { deal });
        }
        if (method === 'DELETE') {
          const deleted = deleteDeal(db, id);
          if (!deleted) return sendJson(res, 404, { error: 'Deal not found' });
          return sendJson(res, 200, { deleted: true });
        }
      }

      const dealDraftMatch = pathname.match(/^\/api\/deals\/(\d+)\/draft-followup$/);
      if (dealDraftMatch && method === 'POST') {
        const id = Number(dealDraftMatch[1]);
        const deal = getDeal(db, id);
        if (!deal) return sendJson(res, 404, { error: 'Deal not found' });
        const draft = await draftFollowupWithClaude(deal, deal.activities || []);
        return sendJson(res, 200, { draft });
      }

      // Activities
      if (pathname === '/api/activities' && method === 'GET') {
        const dealId = url.searchParams.get('deal_id');
        const activities = listActivities(db, {
          dealId: dealId ? Number(dealId) : null,
        });
        return sendJson(res, 200, { activities });
      }

      if (pathname === '/api/activities' && method === 'POST') {
        const body = await readJsonBody(req);
        const activity = createActivity(db, body);
        return sendJson(res, 201, { activity });
      }

      const activityToggleMatch = pathname.match(/^\/api\/activities\/(\d+)\/toggle$/);
      if (activityToggleMatch && method === 'POST') {
        const activity = toggleActivity(db, Number(activityToggleMatch[1]));
        if (!activity) return sendJson(res, 404, { error: 'Activity not found' });
        return sendJson(res, 200, { activity });
      }

      const activityMatch = pathname.match(/^\/api\/activities\/(\d+)$/);
      if (activityMatch && method === 'DELETE') {
        const deleted = deleteActivity(db, Number(activityMatch[1]));
        if (!deleted) return sendJson(res, 404, { error: 'Activity not found' });
        return sendJson(res, 200, { deleted: true });
      }

      // Smart Note Parser
      if (pathname === '/api/ai/parse-note' && method === 'POST') {
        const body = await readJsonBody(req);
        const parsed = parseMeetingNoteOffline(body.text || '');
        return sendJson(res, 200, { parsed });
      }

      // Exports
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

      if (pathname === '/api/export/csv' && method === 'GET') {
        const pipeline = url.searchParams.get('pipeline') || '';
        const deals = listDeals(db, { pipeline });
        const csv = dealsToCsv(deals);
        return sendText(res, 200, 'text/csv; charset=utf-8', csv, {
          'Content-Disposition': `attachment; filename="startup-crm-${pipeline || 'all'}-deals.csv"`,
        });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'API route not found' });
      }

      return serveStatic(res, pathname);
    } catch (err) {
      const isClientError =
        /required|invalid|must be|too large/i.test(err.message || '');
      return sendJson(res, isClientError ? 400 : 500, {
        error: err.message || 'Internal server error',
      });
    }
  };
}
