# GraphChain — Supply-Chain Impact Explorer

A graph-database application that models a multi-tier electronics supply chain (fictional company
**Nova Electronics**) and answers the question a relational database struggles with:

> **If a supplier goes down, which finished products are affected — and at what depth — and who could backfill them?**

Built with **CognoDB** (openCypher over Bolt) as the data layer, a **Node.js + Express** API, and a
**React + Vite** front end with a force-directed graph visualization.

- **Live demo:** _pending — see "Hosting the demo" below_
- **Screen recording:** `recordings/demo.mp4` (pending)
- **Submission:** hr@wexa.ai

---

## Why a graph database?

This problem is fundamentally about **connections**, not rows. The interesting questions all involve
traversing relationships between suppliers, parts, and products:

| Question | Relational (SQL) | Graph (Cypher) |
| --- | --- | --- |
| "Which products depend on a supplier's parts, up to 6 hops deep?" | Recursive CTE joined through a join table for every hop; depth must be capped in the schema | One variable-length traversal: `(p:Product)-[:REQUIRES*1..6]->(i)<-[:SUPPLIES]-(s)` |
| "Which items have exactly **one** supplier?" | `GROUP BY … HAVING COUNT(*) = 1` across a join table | Match the `SUPPLIES` relationship and count directly on the graph edge |
| "Who else already supplies parts used by the affected products?" | Several joins between suppliers, parts, and products (3-hop handshake) | A natural 3-hop graph pattern |

A relational schema would need a `supplier_item`, `item_product` (bill-of-materials), and a recursive
`WITH RECURSIVE` traversal with hand-rolled depth bookkeeping for every impact analysis. In a graph,
the "bill of materials" **is** the graph — `REQUIRES` edges — and the same relationship type carries
the traversal at any depth without schema gymnastics. That is the whole point of this assignment: the
use case is chosen specifically because the interesting queries are connection-shaped.

---

## Use case: multi-tier supplier risk

Nova Electronics assembles phones, tablets, laptops, wearables, and audio gear. Its products are built
from components (`App SoC`, `Battery pack`, `OLED display`, …), which are in turn built from raw
materials (`Silicon wafer`, `Lithium cell`, `Rare-earth magnet`, …), and each part is supplied by one
or more vendors in different countries, each scored for risk.

The app answers four "headline" questions (details in [Main queries](#main-queries)):

1. **Impact propagation** — supplier goes down → every affected product, with hop depth.
2. **Single-source risk** — parts with exactly one supplier (a single point of failure).
3. **Impact concentration** — which suppliers, if lost, hurt the most distinct products.
4. **Backfill candidates** — which other suppliers are already wired into the affected products.

---

## Data model

Four labeled node types, three typed relationships. All relationships carry properties.

```
                       ┌─────────────┐
                       │   Product   │  id, name, sku, category, description
                       └──────┬──────┘
                              │  REQUIRES  (qty)
                       ┌──────▼──────┐
                       │  Component  │  id, name, category
                       └──────┬──────┘
                              │  REQUIRES  (qty)
                       ┌──────▼──────┐
                       │  Material   │  id, name, category
                       └──────▲──────┘
                              │  SUPPLIES  (price, leadDays)
                       ┌──────┴──────┐
                       │  Supplier   │  id, name, country, riskScore, speciality, notes
                       └─────────────┘
                              │
                 BACKUP_SOURCE (note) ──► another Supplier
```

- **Nodes:** `Supplier` (20), `Material` (16), `Component` (18), `Product` (8).
- **Relationships:** `(Product)-[:REQUIRES {qty}]->(Part)`,
  `(Component)-[:REQUIRES {qty}]->(Material)`,
  `(Supplier)-[:SUPPLIES {price, leadDays}]->(Part)`,
  `(Supplier)-[:BACKUP_SOURCE {note}]->(Supplier)`.
- **IDs** are stable string keys (`S-HELIOS`, `C-SOC`, `M-SILICON-WAFER`, `P-NOVAPHONE-X`) so the seed
  script is idempotent (`MERGE` on `id`) and the UI links are readable.

The full dataset is hand-written in [`seed/seed.js`](seed/seed.js) to read like a real bill of
materials (for example the NovaPhone X requires 14 components; `C-BATT` requires `Lithium cell`,
`Battery electrolyte`, and `Copper wire`).

---

## Project structure

```
Assesment/
├── package.json          # root scripts (dev, seed, build, start)
├── seed/
│   └── seed.js           # idempotent data-loading script (MERGE on id)
├── server/               # Node.js + Express API
│   ├── .env.example      # template — copy to .env (never committed)
│   └── src/
│       ├── config.js     # env vars (URI / user / password / port)
│       ├── driver.js     # Neo4j driver singleton (Bolt pool)
│       ├── server.js     # entry point + startup health check
│       ├── app.js        # Express wiring, CORS, error handling, static serving
│       ├── services/
│       │   └── graphService.js   # data-access layer + plain JSON conversion
│       ├── queries/
│       │   └── cypher.js         # ALL Cypher, fully parameterised
│       └── routes/       # overview, suppliers, products, risk
└── client/               # React + Vite front end
    ├── vite.config.js    # /api proxy → localhost:3001 in dev
    └── src/
        ├── App.jsx       # nav + routes + DB-status banner
        ├── lib/api.js    # typed fetch wrapper
        ├── components/   # GraphView (d3-force), Badges, Loading/Empty/Error states
        └── pages/        # Dashboard, Suppliers, SupplierDetail, Products, ProductDetail, Risks
```

Every Cypher statement lives in `server/src/queries/cypher.js` and every value is passed via
`$parameters` — nothing is ever string-concatenated into a query.

---

## Setup & run

### 1. Create a CognoDB instance

1. Go to <https://console.cognodb.com/signup> and create a free account (no credit card).
2. Create a **free (c0)** instance and pick a region. It provisions in under a minute.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`) and the generated
   password for user `cognodb` — shown exactly once, save it immediately.

### 2. Configure the server

```bash
cp server/.env.example server/.env
```

Fill in `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`. `.env` is gitignored — secrets are never
committed. Optionally set `PORT` (default `3001`).

### 3. Install & seed

```bash
npm run setup        # installs server + client dependencies
npm run seed         # loads suppliers, parts, products, relationships
```

### 4. Run locally

```bash
npm run dev          # API on :3001 + client on :5173 (concurrently)
```

Open <http://localhost:5173>. The header shows a green **DB online** dot once the API can reach
CognoDB; if the database is unreachable the app still loads and shows a friendly banner with 503-safe
error states on every page (see "Graceful failure" below).

### 5. Production build

```bash
npm run build        # builds client/dist, then prunes server dev deps
npm start            # Express serves the built app + API on :3001
```

---

## Main queries

All queries are in [`server/src/queries/cypher.js`](server/src/queries/cypher.js) and run through the
official `neo4j-driver` with parameters.

### 1. Impact propagation (multi-hop traversal)

A supplier fails → every end-product reachable through its parts via a variable-length `REQUIRES`
walk (1–6 hops), with the shortest depth per product:

```cypher
MATCH path = (p:Product)-[:REQUIRES*1..6]->(i)<-[:SUPPLIES]-(s:Supplier { id: $id })
WITH p, s, min(length(path)) AS depth
RETURN p.id AS productId, p.name AS productName, p.category AS productCategory, depth
ORDER BY depth, productName
```

### 2. Single-source risk

Parts with exactly one supplier — a single point of failure:

```cypher
MATCH (item)-[sp:SUPPLIES]-(s:Supplier)
WITH item, labels(item)[0] AS type, count(sp) AS suppliers
WHERE suppliers = 1
MATCH (item)-[r:REQUIRES]-(p:Product)
WITH item, type, suppliers, count(DISTINCT p) AS productsAffected
RETURN item.name AS itemName, type, item.category AS category, productsAffected, suppliers
ORDER BY productsAffected DESC, itemName LIMIT 50
```

### 3. Impact concentration (bottleneck suppliers)

Suppliers whose parts feed the most distinct end-products — where a failure hurts most:

```cypher
MATCH (s:Supplier)-[:SUPPLIES]->(item)<-[:REQUIRES*1..6]-(p:Product)
RETURN s.id AS id, s.name AS name, s.riskScore AS riskScore, count(DISTINCT p) AS productsAffected
ORDER BY productsAffected DESC, name LIMIT 15
```

### 4. Backfill candidates

For a failing supplier, who else already supplies parts used by the affected products (a 3-hop
pattern that would need several joins in SQL):

```cypher
MATCH (s:Supplier { id: $id })-[:SUPPLIES]->(i1)<-[:REQUIRES*1..3]-(p:Product)
MATCH (p)-[:REQUIRES*1..3]->(i2)<-[:SUPPLIES]-(alt:Supplier)
WHERE alt <> s AND i1 <> i2
RETURN alt.id AS id, alt.name AS name, alt.country AS country,
       p.id AS productId, p.name AS productName, count(DISTINCT i2) AS sharedItems
ORDER BY sharedItems DESC, alt.name LIMIT 10
```

### 5. Product subgraph (visualization)

The full multi-tier chain for one product, fed to the force-directed graph in the UI:

```cypher
MATCH (p:Product { id: $id })-[:REQUIRES*0..3]->(part)
WITH p, collect(DISTINCT part) AS parts
UNWIND parts AS parent
MATCH (parent)-[r:REQUIRES]->(child)
WHERE child IN parts
OPTIONAL MATCH (child)<-[:SUPPLIES]-(s:Supplier)
RETURN ... -- parent/child/supplier pairs
```

---

## Graceful failure

- **Startup** (`server.js`): the API pings CognoDB and logs a warning — the API stays up even when the
  database is down.
- **Requests** (`routes/helpers.js`): DB errors are classified into friendly HTTP responses — `401`
  bad credentials, `503` unreachable, `500` otherwise.
- **UI** (`App.jsx`): a live DB-status dot in the header and a banner when the database can't be
  reached; every page renders explicit **loading**, **empty**, and **error** states with retry.

---

## Hosting the demo (Render, free tier)

1. Create a repository on GitHub and push this project (see `task.md`).
2. On [Render](https://render.com) create a **Web Service** from the repo:
   - Build command: `npm run setup && npm run build`
   - Start command: `npm start`
3. Add the environment variables `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`, `PORT`.
4. The Express server serves both the API **and** the built React app, so a single service is enough.
5. Record a short screen walkthrough (`recordings/demo.mp4`) and email the repo URL, demo link, and
   recording to **hr@wexa.ai** with subject **"CognoDB Assignment 2 – <Your Name>"**.

---

## Screenshots

| | |
| --- | --- |
| Dashboard | _pending_ |
| Supplier impact analysis | _pending_ |
| Product supply-chain graph | _pending_ |
| Risk register | _pending_ |