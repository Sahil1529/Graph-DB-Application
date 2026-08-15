import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import overview from './routes/overview.js';
import suppliers from './routes/suppliers.js';
import products from './routes/products.js';
import risk from './routes/risk.js';
import { classifyDbError } from './routes/helpers.js';
import { closeDriver } from './driver.js';

const app = express();
app.use(cors());
app.use(express.json());

// API
app.use('/api', overview);
app.use('/api/suppliers', suppliers);
app.use('/api/products', products);
app.use('/api/risks', risk);

// Serve the built React app if present (production / Render).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// A non-API unknown route.
app.use('/api', (req, res) => res.status(404).json({ message: `No route for ${req.method} ${req.path}` }));

// Central error handler: friendly, consistent JSON for every failure.
app.use((err, _req, res, _next) => {
  console.error('[error]', err?.message || err);
  const { status, message } = classifyDbError(err);
  res.status(status).json({ message });
});

app.use((_req, res, _next) => {
  res.status(404).json({ message: 'Not found' });
});

export async function shutdown() {
  await closeDriver();
}

export default app;