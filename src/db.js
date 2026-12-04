import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const PIPELINES = {
  sales: {
    id: 'sales',
    label: 'Sales Pipeline',
    stages: [
      { id: 'lead', label: 'Lead', probability: 15 },
      { id: 'qualified', label: 'Qualified', probability: 35 },
      { id: 'proposal', label: 'Proposal', probability: 60 },
      { id: 'negotiation', label: 'Negotiation', probability: 80 },
      { id: 'won', label: 'Closed Won', probability: 100 },
      { id: 'lost', label: 'Closed Lost', probability: 0 },
    ],
  },
  fundraising: {
    id: 'fundraising',
    label: 'Investor IR',
    stages: [
      { id: 'target', label: 'Target VC', probability: 10 },
      { id: 'intro', label: 'Warm Intro', probability: 25 },
      { id: 'pitch', label: 'Partner Pitch', probability: 50 },
      { id: 'diligence', label: 'Due Diligence', probability: 75 },
      { id: 'termsheet', label: 'Term Sheet', probability: 90 },
      { id: 'closed', label: 'Wired / Closed', probability: 100 },
      { id: 'passed', label: 'Passed', probability: 0 },
    ],
  },
};

export function getDefaultProbability(pipeline, stage) {
  const p = PIPELINES[pipeline];
  if (!p) return 20;
  const found = p.stages.find((s) => s.id === stage);
  return found ? found.probability : 20;
}

export function createDatabase(dbPath = process.env.CRM_DB_PATH || './data/startup-crm.db') {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      company TEXT DEFAULT '',
      role TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'customer',
      tags TEXT DEFAULT '',
      linkedin TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      pipeline TEXT NOT NULL DEFAULT 'sales',
      stage TEXT NOT NULL DEFAULT 'lead',
      value REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      probability INTEGER NOT NULL DEFAULT 20,
      contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
      company TEXT DEFAULT '',
      next_action TEXT DEFAULT '',
      next_action_date TEXT DEFAULT '',
      owner TEXT DEFAULT 'Founder',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deal_id INTEGER REFERENCES deals(id) ON DELETE CASCADE,
      contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
      type TEXT NOT NULL DEFAULT 'note',
      summary TEXT NOT NULL,
      details TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_deals_pipeline_stage ON deals(pipeline, stage);
    CREATE INDEX IF NOT EXISTS idx_activities_deal ON activities(deal_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_category ON contacts(category);
  `);

  return db;
}

export function seedDemoData(db, { force = false } = {}) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM deals').get();
  if (existing.count > 0 && !force) return false;

  if (force) {
    db.exec('DELETE FROM activities; DELETE FROM deals; DELETE FROM contacts;');
  }

  const insertContact = db.prepare(`
    INSERT INTO contacts (name, email, company, role, category, tags, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const c1 = insertContact.run(
    'Sarah Chen',
    'sarah@acmelabs.io',
    'Acme Labs',
    'VP of Engineering',
    'customer',
    'design-partner,b2b',
    'Met at SaaS Founders meetup. Wants team seats for 25 engineers.'
  ).lastInsertRowid;

  const c2 = insertContact.run(
    'Minjun Park',
    'minjun@k-commerce.kr',
    'K-Commerce',
    'Head of Growth',
    'customer',
    'enterprise,inbound',
    'Requested security questionnaire and annual billing quote.'
  ).lastInsertRowid;

  const c3 = insertContact.run(
    'Elena Rostova',
    'elena@northstar.vc',
    'Northstar Ventures',
    'Seed Partner',
    'investor',
    'seed,ai-saas',
    'Warm intro via YC alum. Loves developer-led open-source GTM.'
  ).lastInsertRowid;

  const c4 = insertContact.run(
    'David Kim',
    'dkim@horizoncapital.co',
    'Horizon Capital',
    'Principal',
    'investor',
    'pre-seed,b2b',
    'Asked for cohort retention deck and customer references.'
  ).lastInsertRowid;

  const c5 = insertContact.run(
    'Hannah Lee',
    'hannah@pixelcraft.dev',
    'PixelCraft',
    'CTO',
    'customer',
    'plg,trial',
    'Active trial user; team already imported 300 records.'
  ).lastInsertRowid;

  const today = new Date();
  const offsetDate = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const insertDeal = db.prepare(`
    INSERT INTO deals (title, pipeline, stage, value, currency, probability, contact_id, company, next_action, next_action_date, owner, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const d1 = insertDeal.run(
    'Acme Labs — Team Annual Plan',
    'sales',
    'proposal',
    18000,
    'USD',
    60,
    c1,
    'Acme Labs',
    'Send revised annual seat pricing & onboarding timeline',
    offsetDate(1),
    'Founder',
    '25 seats, pilot succeeded with 92% weekly active usage.'
  ).lastInsertRowid;

  const d2 = insertDeal.run(
    'K-Commerce — Growth Suite Pilot',
    'sales',
    'negotiation',
    36000,
    'USD',
    80,
    c2,
    'K-Commerce',
    'Finalize DPA & redlines with legal',
    offsetDate(-1),
    'Founder',
    'Verbal approval from Head of Growth; waiting on procurement.'
  ).lastInsertRowid;

  const d3 = insertDeal.run(
    'PixelCraft — Startup Tier',
    'sales',
    'qualified',
    6000,
    'USD',
    35,
    c5,
    'PixelCraft',
    'Schedule 20-min live onboarding call',
    offsetDate(3),
    'Founder',
    'Evaluating against Notion database.'
  ).lastInsertRowid;

  const d4 = insertDeal.run(
    'Northstar Ventures — Seed Lead',
    'fundraising',
    'diligence',
    750000,
    'USD',
    75,
    c3,
    'Northstar Ventures',
    'Share data room access & 2 design partner intros',
    offsetDate(0),
    'Founder',
    'Strong partner conviction after product demo.'
  ).lastInsertRowid;

  insertDeal.run(
    'Horizon Capital — Co-investor Check',
    'fundraising',
    'pitch',
    250000,
    'USD',
    50,
    c4,
    'Horizon Capital',
    'Send updated ARR & retention metrics memo',
    offsetDate(2),
    'Founder',
    'Partner meeting scheduled next week.'
  );

  const insertActivity = db.prepare(`
    INSERT INTO activities (deal_id, contact_id, type, summary, details, due_date, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertActivity.run(
    d1,
    c1,
    'meeting',
    'Product demo with Sarah & 3 engineering managers',
    'Loved zero-setup self-hosting. Requested SSO roadmap and annual discount.',
    offsetDate(-2),
    1
  );
  insertActivity.run(
    d2,
    c2,
    'email',
    'Sent SOC2 roadmap and security questionnaire',
    'Procurement reviewing standard terms; follow up tomorrow.',
    offsetDate(-1),
    0
  );
  insertActivity.run(
    d4,
    c3,
    'call',
    'Partner pitch debrief with Elena',
    'Positive feedback on open-source traction. Moving to customer reference calls.',
    offsetDate(0),
    0
  );

  return true;
}

export function listContacts(db, { q = '', category = '' } = {}) {
  const clauses = [];
  const params = [];
  if (q) {
    clauses.push('(name LIKE ? OR email LIKE ? OR company LIKE ? OR tags LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (category) {
    clauses.push('category = ?');
    params.push(category);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`SELECT * FROM contacts ${where} ORDER BY updated_at DESC, id DESC`)
    .all(...params);
}

export function createContact(db, payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('Contact name is required');
  const stmt = db.prepare(`
    INSERT INTO contacts (name, email, company, role, category, tags, linkedin, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    name,
    String(payload.email || '').trim(),
    String(payload.company || '').trim(),
    String(payload.role || '').trim(),
    String(payload.category || 'customer').trim(),
    String(payload.tags || '').trim(),
    String(payload.linkedin || '').trim(),
    String(payload.notes || '').trim()
  );
  return db.prepare('SELECT * FROM contacts WHERE id = ?').get(info.lastInsertRowid);
}

export function updateContact(db, id, payload) {
  const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
  if (!existing) return null;
  const next = {
    name: payload.name !== undefined ? String(payload.name).trim() : existing.name,
    email: payload.email !== undefined ? String(payload.email).trim() : existing.email,
    company: payload.company !== undefined ? String(payload.company).trim() : existing.company,
    role: payload.role !== undefined ? String(payload.role).trim() : existing.role,
    category: payload.category !== undefined ? String(payload.category).trim() : existing.category,
    tags: payload.tags !== undefined ? String(payload.tags).trim() : existing.tags,
    linkedin: payload.linkedin !== undefined ? String(payload.linkedin).trim() : existing.linkedin,
    notes: payload.notes !== undefined ? String(payload.notes).trim() : existing.notes,
  };
  if (!next.name) throw new Error('Contact name is required');
  db.prepare(`
    UPDATE contacts
    SET name = ?, email = ?, company = ?, role = ?, category = ?, tags = ?, linkedin = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    next.name,
    next.email,
    next.company,
    next.role,
    next.category,
    next.tags,
    next.linkedin,
    next.notes,
    id
  );
  return db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
}

export function deleteContact(db, id) {
  const info = db.prepare('DELETE FROM contacts WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listDeals(db, { pipeline = '', stage = '', q = '' } = {}) {
  const clauses = [];
  const params = [];
  if (pipeline) {
    clauses.push('d.pipeline = ?');
    params.push(pipeline);
  }
  if (stage) {
    clauses.push('d.stage = ?');
    params.push(stage);
  }
  if (q) {
    clauses.push('(d.title LIKE ? OR d.company LIKE ? OR d.next_action LIKE ? OR c.name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`
      SELECT d.*, c.name AS contact_name, c.email AS contact_email
      FROM deals d
      LEFT JOIN contacts c ON d.contact_id = c.id
      ${where}
      ORDER BY d.updated_at DESC, d.id DESC
    `)
    .all(...params);
}

export function getDeal(db, id) {
  const deal = db
    .prepare(`
      SELECT d.*, c.name AS contact_name, c.email AS contact_email
      FROM deals d
      LEFT JOIN contacts c ON d.contact_id = c.id
      WHERE d.id = ?
    `)
    .get(id);
  if (!deal) return null;
  const activities = db
    .prepare('SELECT * FROM activities WHERE deal_id = ? ORDER BY created_at DESC, id DESC')
    .all(id);
  return { ...deal, activities };
}

export function createDeal(db, payload) {
  const title = String(payload.title || '').trim();
  if (!title) throw new Error('Deal title is required');
  const pipeline = PIPELINES[payload.pipeline] ? payload.pipeline : 'sales';
  const defaultStage = PIPELINES[pipeline].stages[0].id;
  const stage = payload.stage && PIPELINES[pipeline].stages.some((s) => s.id === payload.stage)
    ? payload.stage
    : defaultStage;
  const value = Number(payload.value || 0);
  if (!Number.isFinite(value) || value < 0) throw new Error('Deal value must be a non-negative number');
  const probability =
    payload.probability !== undefined && payload.probability !== ''
      ? Math.max(0, Math.min(100, Number(payload.probability)))
      : getDefaultProbability(pipeline, stage);
  const contactId = payload.contact_id ? Number(payload.contact_id) : null;

  const info = db
    .prepare(`
      INSERT INTO deals (title, pipeline, stage, value, currency, probability, contact_id, company, next_action, next_action_date, owner, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      title,
      pipeline,
      stage,
      value,
      String(payload.currency || 'USD').trim().toUpperCase(),
      probability,
      contactId,
      String(payload.company || '').trim(),
      String(payload.next_action || '').trim(),
      String(payload.next_action_date || '').trim(),
      String(payload.owner || 'Founder').trim(),
      String(payload.notes || '').trim()
    );
  return getDeal(db, info.lastInsertRowid);
}

export function updateDeal(db, id, payload) {
  const existing = db.prepare('SELECT * FROM deals WHERE id = ?').get(id);
  if (!existing) return null;

  const pipeline = payload.pipeline && PIPELINES[payload.pipeline] ? payload.pipeline : existing.pipeline;
  const stage =
    payload.stage && PIPELINES[pipeline].stages.some((s) => s.id === payload.stage)
      ? payload.stage
      : existing.stage;
  const stageChanged = stage !== existing.stage;
  const probability =
    payload.probability !== undefined && payload.probability !== ''
      ? Math.max(0, Math.min(100, Number(payload.probability)))
      : stageChanged
        ? getDefaultProbability(pipeline, stage)
        : existing.probability;
  const value = payload.value !== undefined ? Number(payload.value) : existing.value;
  if (!Number.isFinite(value) || value < 0) throw new Error('Deal value must be a non-negative number');

  const next = {
    title: payload.title !== undefined ? String(payload.title).trim() : existing.title,
    pipeline,
    stage,
    value,
    currency: payload.currency !== undefined ? String(payload.currency).trim().toUpperCase() : existing.currency,
    probability,
    contact_id:
      payload.contact_id !== undefined
        ? payload.contact_id
          ? Number(payload.contact_id)
          : null
        : existing.contact_id,
    company: payload.company !== undefined ? String(payload.company).trim() : existing.company,
    next_action: payload.next_action !== undefined ? String(payload.next_action).trim() : existing.next_action,
    next_action_date:
      payload.next_action_date !== undefined ? String(payload.next_action_date).trim() : existing.next_action_date,
    owner: payload.owner !== undefined ? String(payload.owner).trim() : existing.owner,
    notes: payload.notes !== undefined ? String(payload.notes).trim() : existing.notes,
  };
  if (!next.title) throw new Error('Deal title is required');

  db.prepare(`
    UPDATE deals
    SET title = ?, pipeline = ?, stage = ?, value = ?, currency = ?, probability = ?, contact_id = ?, company = ?, next_action = ?, next_action_date = ?, owner = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    next.title,
    next.pipeline,
    next.stage,
    next.value,
    next.currency,
    next.probability,
    next.contact_id,
    next.company,
    next.next_action,
    next.next_action_date,
    next.owner,
    next.notes,
    id
  );
  return getDeal(db, id);
}

export function deleteDeal(db, id) {
  const info = db.prepare('DELETE FROM deals WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listActivities(db, { dealId = null, limit = 50 } = {}) {
  if (dealId) {
    return db
      .prepare(`
        SELECT a.*, d.title AS deal_title, c.name AS contact_name
        FROM activities a
        LEFT JOIN deals d ON a.deal_id = d.id
        LEFT JOIN contacts c ON a.contact_id = c.id
        WHERE a.deal_id = ?
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT ?
      `)
      .all(dealId, limit);
  }
  return db
    .prepare(`
      SELECT a.*, d.title AS deal_title, c.name AS contact_name
      FROM activities a
      LEFT JOIN deals d ON a.deal_id = d.id
      LEFT JOIN contacts c ON a.contact_id = c.id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT ?
    `)
    .all(limit);
}

export function createActivity(db, payload) {
  const summary = String(payload.summary || '').trim();
  if (!summary) throw new Error('Activity summary is required');
  const info = db
    .prepare(`
      INSERT INTO activities (deal_id, contact_id, type, summary, details, due_date, completed)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      payload.deal_id ? Number(payload.deal_id) : null,
      payload.contact_id ? Number(payload.contact_id) : null,
      String(payload.type || 'note').trim(),
      summary,
      String(payload.details || '').trim(),
      String(payload.due_date || '').trim(),
      payload.completed ? 1 : 0
    );
  return db.prepare('SELECT * FROM activities WHERE id = ?').get(info.lastInsertRowid);
}

export function toggleActivity(db, id) {
  const existing = db.prepare('SELECT * FROM activities WHERE id = ?').get(id);
  if (!existing) return null;
  const nextCompleted = existing.completed ? 0 : 1;
  db.prepare('UPDATE activities SET completed = ? WHERE id = ?').run(nextCompleted, id);
  return db.prepare('SELECT * FROM activities WHERE id = ?').get(id);
}

export function deleteActivity(db, id) {
  const info = db.prepare('DELETE FROM activities WHERE id = ?').run(id);
  return info.changes > 0;
}

export function getDashboardMetrics(db) {
  const deals = db.prepare('SELECT * FROM deals').all();
  const contactsCount = db.prepare('SELECT COUNT(*) as count FROM contacts').get().count;
  const today = new Date().toISOString().slice(0, 10);

  const summarize = (pipelineKey) => {
    const closedLose = pipelineKey === 'sales' ? 'lost' : 'passed';
    const closedWin = pipelineKey === 'sales' ? 'won' : 'closed';
    const items = deals.filter((d) => d.pipeline === pipelineKey);
    const open = items.filter((d) => d.stage !== closedLose && d.stage !== closedWin);
    const won = items.filter((d) => d.stage === closedWin);
    const lost = items.filter((d) => d.stage === closedLose);
    const totalPipeline = open.reduce((sum, d) => sum + Number(d.value || 0), 0);
    const weightedForecast = open.reduce(
      (sum, d) => sum + Number(d.value || 0) * (Number(d.probability || 0) / 100),
      0
    );
    const closedValue = won.reduce((sum, d) => sum + Number(d.value || 0), 0);
    const closedCount = won.length + lost.length;
    const winRate = closedCount > 0 ? Math.round((won.length / closedCount) * 100) : null;

    return {
      totalDeals: items.length,
      openDeals: open.length,
      wonDeals: won.length,
      totalPipeline: Math.round(totalPipeline),
      weightedForecast: Math.round(weightedForecast),
      closedValue: Math.round(closedValue),
      winRate,
    };
  };

  const overdueFollowups = deals.filter(
    (d) =>
      d.next_action_date &&
      d.next_action_date < today &&
      !['won', 'lost', 'closed', 'passed'].includes(d.stage)
  );

  const dueToday = deals.filter(
    (d) =>
      d.next_action_date &&
      d.next_action_date === today &&
      !['won', 'lost', 'closed', 'passed'].includes(d.stage)
  );

  return {
    sales: summarize('sales'),
    fundraising: summarize('fundraising'),
    contactsCount,
    overdueCount: overdueFollowups.length,
    dueTodayCount: dueToday.length,
    overdueDeals: overdueFollowups.slice(0, 5),
  };
}

export function exportAllData(db) {
  return {
    exportedAt: new Date().toISOString(),
    version: '0.1.0',
    contacts: db.prepare('SELECT * FROM contacts ORDER BY id ASC').all(),
    deals: db.prepare('SELECT * FROM deals ORDER BY id ASC').all(),
    activities: db.prepare('SELECT * FROM activities ORDER BY id ASC').all(),
  };
}

export function dealsToCsv(deals) {
  const headers = [
    'id',
    'title',
    'pipeline',
    'stage',
    'value',
    'currency',
    'probability',
    'company',
    'contact_name',
    'contact_email',
    'next_action',
    'next_action_date',
    'owner',
    'notes',
  ];
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.join(',')];
  for (const deal of deals) {
    lines.push(headers.map((h) => escapeCell(deal[h])).join(','));
  }
  return lines.join('\r\n');
}
