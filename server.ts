import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import apiApp from './api/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Shared GitHub proxy & environment connection routes (also deployed on Vercel via api/index.ts)
  app.use(apiApp);

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-hmr-ws-in-middleware-mode',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs') || id.endsWith('@vite/client')) {
              return {
                code: code.replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled in middlewareMode */'
                ),
                map: null,
              };
            }
            return null;
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const hasToken = Boolean((process.env.GITHUB_TOKEN || '').trim());
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `PraiseTechzw server listening on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'development'}, githubProxy=${hasToken ? 'authenticated' : 'public'})`
    );
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
