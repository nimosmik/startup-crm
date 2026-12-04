# Contributing to startup-crm

Thank you for your interest in contributing to **startup-crm**! This project aims to stay fast, hackable, and dependency-light for early-stage founders.

## Local Setup

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/startup-crm.git
   cd startup-crm
   ```
2. Ensure you are running **Node.js 22.5+**:
   ```bash
   node -v
   ```
3. Run the development server (auto-reloads on changes):
   ```bash
   npm run dev
   ```
4. Run the test suite:
   ```bash
   npm test
   ```

## Design Principles

- **Zero (or minimal) runtime dependencies:** Prefer Node.js built-in modules (`node:http`, `node:sqlite`, `node:test`) and standard browser APIs.
- **Founder-first UX:** Every feature should save time for a 1–10 person startup team.
- **Own your data:** Keep SQLite schema clean and preserve full CSV/JSON exportability.

## Submitting Pull Requests

1. Create a feature branch (`git checkout -b feat/your-feature`).
2. Add or update unit/integration tests under `test/`.
3. Verify `npm test` passes locally.
4. Open a Pull Request describing the problem solved and screenshots for UI changes.
