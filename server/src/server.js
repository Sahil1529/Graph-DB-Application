import { config } from './config.js';
import { graphService } from './services/graphService.js';
import app, { shutdown } from './app.js';

async function start() {
  const server = app.listen(config.port, config.host, async () => {
    console.log(`API listening on http://${config.host}:${config.port}`);
    try {
      const ok = await graphService.ping();
      console.log(ok ? 'Connected to CognoDB ✓' : 'CognoDB reachable but ping failed');
    } catch (err) {
      console.warn(`CognoDB unreachable at startup: ${err.message}`);
      console.warn('The API is up but /api endpoints will return 503 until the DB is reachable.');
    }
  });

  const stop = async () => {
    await shutdown();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start();
