# startup-crm

**Lightweight, zero-dependency, self-hosted open-source CRM built for early-stage startups.**

Early-stage founders (1–10 people, Pre-Seed to Seed) often get stuck between fragile spreadsheets/Notion tables and bloated, expensive enterprise CRMs. `startup-crm` gives you a fast, local-first, SQLite-backed CRM with **both a Sales Pipeline and an Investor IR Pipeline** out of the box—running with **zero external npm dependencies**.

---

## Key Features

- **Dual Pipelines for Founders:** Manage **B2B Sales Deals** (`Lead → Qualified → Proposal → Negotiation → Closed Won/Lost`) and **Investor Fundraising / IR** (`Target VC → Warm Intro → Partner Pitch → Due Diligence → Term Sheet → Wired`) side by side.
- **Interactive Drag-and-Drop Kanban:** Move deals across stages with automatic stage-weighted revenue/fundraising forecast updates.
- **Contacts & Network Directory:** Search and filter Customers, Investors, Partners, and Advisors with tags and notes.
- **Smart Meeting Note Parser:** Paste rough call or investor pitch notes to automatically extract pipeline type, suggested stage, deal/check size, emails, next actions, and follow-up dates—works 100% offline.
- **Follow-up Email Assistant (Optional Claude API):** Generate concise, context-aware follow-up drafts offline by default, or plug in `ANTHROPIC_API_KEY` to draft with Claude.
- **Zero Lock-in:** Real embedded SQLite (`node:sqlite`), plus 1-click **CSV export** and **full JSON backup**.
- **Clean UX:** Light/Dark theme toggle and English / Korean (`EN / KO`) interface switching.

---

## Quick Start (10 Seconds)

Requires **Node.js 22.5+** (uses Node's built-in `node:sqlite`, zero `npm install` needed).

```bash
git clone https://github.com/nimosmik/startup-crm.git
cd startup-crm
npm start
```

Open **http://127.0.0.1:3456** in your browser. Sample startup sales & investor deals are seeded automatically on first launch so you can explore right away.

### Optional Configuration

Copy `.env.example` to `.env` to customize settings or enable Claude-powered email drafting:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3456` | HTTP server port |
| `HOST` | `127.0.0.1` | Bind host (`0.0.0.0` for containers/LAN) |
| `CRM_DB_PATH` | `./data/startup-crm.db` | Path to SQLite database file |
| `CRM_SEED_DEMO` | `true` | Seed sample data when database is empty |
| `ANTHROPIC_API_KEY` | *(empty)* | Optional Claude API key for AI follow-up drafting |
| `ANTHROPIC_MODEL` | `claude-sonnet-4-20250514` | Claude model name when API key is provided |

---

## Self-Hosting with Docker

```bash
docker compose up -d
```

SQLite data is persisted in the `./data` volume.

---

## REST API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server health & AI connection status |
| `GET` | `/api/dashboard` | Pipeline totals, weighted forecast, overdue follow-ups |
| `GET / POST` | `/api/deals` | List or create deals (`?pipeline=sales\|fundraising&q=...`) |
| `GET / PATCH / DELETE` | `/api/deals/:id` | Read, update stage/fields, or delete a deal |
| `POST` | `/api/deals/:id/draft-followup` | Generate follow-up email (Claude API or offline template) |
| `GET / POST` | `/api/contacts` | List or create contacts (`?category=customer\|investor`) |
| `PATCH / DELETE` | `/api/contacts/:id` | Update or delete a contact |
| `GET / POST` | `/api/activities` | List or log calls, emails, meetings, and notes |
| `POST` | `/api/activities/:id/toggle` | Toggle follow-up completion status |
| `POST` | `/api/ai/parse-note` | Extract structured CRM fields from raw meeting notes |
| `GET` | `/api/export/csv` | Export deals as CSV (`?pipeline=sales`) |
| `GET` | `/api/export/json` | Export full JSON backup |

---

## Running Tests

```bash
npm test
```

---

## Project Structure

```text
startup-crm/
├── public/
│   ├── index.html                  # App shell & accessible modals/drawers
│   ├── app.js                      # Lightweight shell orchestrator
│   ├── design-system/              # Seed UI — Zero-dependency Design System (ui-*)
│   │   ├── tokens.css              # Warm Coral Orange & Warm Stone tokens (Light/Dark)
│   │   ├── primitives.css          # Primitive component styles
│   │   ├── layout.css              # Shell, Kanban & responsive layout
│   │   ├── dom.js                  # Zero-dependency declarative DOM helper
│   │   └── components/             # Button, Badge, Card, StatCard, ListRow, Segmented, EmptyState, Toast
│   └── features/                   # Domain-separated CRM views
│       ├── kanban/                 # Drag-and-drop KanbanBoard & DealCard
│       ├── contacts/               # ListRow-based ContactsView
│       ├── deals/                  # DealDrawer with AI follow-up assistant
│       ├── parser/                 # SmartParserView
│       ├── activities/             # ActivityFeedView
│       └── showcase/               # Interactive UI Kit Showcase view
├── src/
│   ├── db.js                       # SQLite schema, seed data, CRUD, KPI & CSV helpers
│   ├── ai.js                       # Offline smart note parser + optional Claude API client
│   ├── router.js                   # Zero-dependency REST API & static file router
│   └── server.js                   # HTTP server entrypoint & graceful shutdown
├── test/
│   ├── db.test.js                  # Database & analytics unit tests
│   ├── ai.test.js                  # Note parser & email drafter unit tests
│   └── api.test.js                 # End-to-end HTTP integration tests
├── Dockerfile
├── docker-compose.yml
└── .github/workflows/ci.yml
```

---

## Roadmap

- [ ] CSV & JSON import wizard (migrate from Notion/Sheets in 1 click)
- [ ] Slack / Webhook notifications for overdue follow-ups
- [ ] Email thread sync (IMAP / Gmail integration)
- [ ] Multi-user authentication & workspace roles
- [ ] Customizable pipeline stages from UI

---

## Contributing

Contributions, bug reports, and feature ideas are very welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

Released under the [MIT License](LICENSE).
