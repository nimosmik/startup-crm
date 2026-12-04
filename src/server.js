import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase, seedDemoData } from './db.js';
import { createRequestHandler } from './router.js';

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

export function startServer({
  port = Number(process.env.PORT || 3456),
  host = process.env.HOST || '127.0.0.1',
  dbPath = process.env.CRM_DB_PATH || './data/startup-crm.db',
  seedDemo = process.env.CRM_SEED_DEMO !== 'false',
} = {}) {
  const db = createDatabase(dbPath);
  if (seedDemo) {
    seedDemoData(db);
  }
  const handler = createRequestHandler(db);
  const server = http.createServer(handler);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      resolve({ server, db, port: addr.port, host: addr.address });
    });
  });
}

// Run directly when executed via `node src/server.js`
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  loadDotEnv();
  startServer()
    .then(({ server, db, host, port }) => {
      console.log(`startup-crm running at http://${host}:${port}`);
      const shutdown = () => {
        server.close(() => {
          db.close();
          process.exit(0);
        });
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    })
    .catch((err) => {
      console.error('Failed to start startup-crm:', err);
      process.exit(1);
    });
}
