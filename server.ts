import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { geminiRouter } from './server/routes/gemini.ts';
import { healthRouter } from './server/routes/health.ts';

function resolveServerPort(): number {
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const parsed = Number(process.argv[portArgIndex + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }

  // Inside AI Studio container, NGINX_PORT=8080 sits in front of the app on 3000.
  if (process.env.NGINX_PORT === '8080' && process.env.PORT === '8080') {
    return Number(process.env.DEFAULT_APP_PORT || 3000);
  }

  return Number(process.env.PORT || process.env.DEFAULT_APP_PORT || 3000);
}

const PORT = resolveServerPort();
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/gemini', geminiRouter);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`It's Rubay Content Writer listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
