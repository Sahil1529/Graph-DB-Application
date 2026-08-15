# Task Tracker — CognoDB Assignment 2

> Live working document. Update statuses as work progresses. Goal: submit to hr@wexa.ai within the
> 48-hour window with a GitHub repo + hosted demo + screen recording.

---

## 1. Assignment requirement checklist

Legend: `[x]` done · `[~]` in progress · `[ ]` not started

### 5.1 Data & queries
- [x] Thoughtful graph data model (4 labels, 3 typed rels) + diagram in README
- [x] Realistic seed data loaded by a script (`seed/seed.js`, idempotent `MERGE`)
- [x] At least one **multi-hop** traversal — `REQUIRES*1..6` impact propagation ✅
- [x] At least one query **awkward in relational** — single-source risk & backfill candidates ✅
- [x] **Parameterised** queries via official driver; zero string-concatenated Cypher ✅

### 5.2 Application & UI/UX
- [x] Functional web app (non-technical person can explore) — Dashboard/Suppliers/Products/Risks
- [x] Clean intentional UI: layout, navigation, typography (`styles.css`, nav, cards, badges)
- [x] Loading states (`Loading`), empty states (`EmptyState`), error states (`ErrorState`) on every page
- [x] Force-directed graph visualization of a product's supply chain (d3-force)

### 5.3 Engineering
- [x] Secrets from environment variables, `.env` gitignored, `.env.example` committed
- [x] Clear project structure (config / driver / services / queries / routes layering)
- [x] Graceful error handling when DB unreachable (startup warn + 401/503/500 classification + UI banner)

### 6. Deliverables
- [~] **README** — use case, "Why a graph database?", data model diagram, setup/run, queries explained
- [~] Data model diagram in README ✅ (ASCII) — screenshots section still needs real images
- [ ] GitHub repository (create + push)
- [ ] Hosted demo link (Render free tier)
- [ ] Screen recording (`recordings/demo.mp4`)
- [x] Email already known: hr@wexa.ai, subject "CognoDB Assignment 2 – <Your Name>"

---

## 2. Work completed

| # | Item | Where | Notes |
|---|------|-------|-------|
| 1 | Full graph data model | `seed/seed.js`, `queries/cypher.js` | Supplier/Material/Component/Product + SUPPLIES/REQUIRES/BACKUP_SOURCE |
| 2 | Seed script (idempotent) | `seed/seed.js` | 20 suppliers · 16 materials · 18 components · 8 products · ~90 supplies · ~120 requires · 5 backups |
| 3 | API layer | `server/src/` | config, driver singleton, services, 4 route groups, central error handler |
| 4 | All Cypher (parameterised) | `server/src/queries/cypher.js` | 5 headline queries + list/search/detail helpers |
| 5 | React front end | `client/src/` | 6 pages, GraphView, badges, states, DB-status banner |
| 6 | Production serving | `server/src/app.js` | Express serves `client/dist` when present |
| 7 | README skeleton (content) | `README.md` | use case, why-graph, diagram, setup/run, queries explained, hosting steps |

## 3. Work remaining / needed changes

| Priority | Task | Detail |
|----------|------|--------|
| **High** | Push to GitHub | `git init` (repo currently NOT a git repo), add files, push; keep `.env` out |
| **High** | Host demo on Render | Web Service: build `npm run setup && npm run build`, start `npm start`, env vars + `PORT` |
| **High** | Capture screenshots | Dashboard, SupplierDetail (impact), ProductDetail (graph), Risks → add to README |
| **High** | Record screen walkthrough | `recordings/demo.mp4` (add to README + email) |
| Medium | End-to-end smoke test | Seed against a live CognoDB instance, verify all 5 queries + UI loads |
| Medium | Verify client build | `npm run build` — catch any JSX/build errors before deploy |
| Low | README screenshot table | replace `_pending_` cells with real images |
| Low | Optional: CI or extra analytics | e.g. supplier country spread, risk-by-tier — only if time permits |

## 4. Upcoming task plan (order of execution)

1. **Smoke test locally** — confirm server boots, pings CognoDB, seed runs, API returns data.
2. **Build & test client** — `npm run build` must succeed; serve via `npm start`.
3. **Init & push GitHub repo** — confirm `.env` ignored, commit cleanly, add README.
4. **Deploy to Render** — free Web Service, wire env vars, confirm demo URL loads.
5. **Screenshots + screen recording** — 4 pages + 30–60s walkthrough → README + email.
6. **Final review against checklist** — re-run section 1, tick everything, submit to hr@wexa.ai.

## 5. Open questions / decisions

- [ ] GitHub repo name & visibility (private is allowed — grant access to Wexa if so).
- [ ] Confirm the CognoDB instance stays running until we hear back (free c0 — keep alive).
- [ ] Screenshots: local run is fine, but prefer capturing from the hosted demo URL.