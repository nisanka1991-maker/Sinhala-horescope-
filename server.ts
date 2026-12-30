/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Local Node.js / Google AI Studio dev server.
 * Delegates ALL `/api/*` endpoints to the exact same Web-Standard router (`src/api/router.ts`)
 * and Swiss Ephemeris v2.10.03 WASM engine used by Cloudflare Workers (`worker/index.ts`).
 */

import 'dotenv/config';
import express from 'express';
import type { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleApiRequest } from './src/api/router.ts';
import { getNodeSwissEph } from './src/utils/swissEphNode.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.raw({ type: '*/*', limit: '1mb' }));

// Delegate all /api/* requests to the shared Swiss Ephemeris + Cloudflare-compatible router
app.all('/api/*', async (req: ExpressRequest, res: ExpressResponse) => {
  try {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || `localhost:${PORT}`;
    const fullUrl = `${protocol}://${host}${req.originalUrl}`;

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers.set(k, v);
      else if (Array.isArray(v)) headers.set(k, v.join(', '));
    }

    const method = req.method.toUpperCase();
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const rawBody =
      hasBody && Buffer.isBuffer(req.body)
        ? req.body
        : hasBody && typeof req.body === 'string'
        ? req.body
        : undefined;

    const webRequest = new Request(fullUrl, {
      method,
      headers,
      body: rawBody && rawBody.length > 0 ? new Uint8Array(Buffer.from(rawBody)) : undefined,
    });

    const webResponse = await handleApiRequest(webRequest, {
      runtime: 'node-server',
      getSwissEph: getNodeSwissEph,
      env: {
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY,
        ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      },
    });

    res.status(webResponse.status);
    webResponse.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    const arrayBuffer = await webResponse.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.static(path.resolve(__dirname, 'public')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  // Warm up Swiss Ephemeris WASM on server startup (non-blocking if slow)
  getNodeSwissEph()
    .then((swe) => {
      console.log(`Swiss Ephemeris WASM v${swe.version()} initialized (Lahiri / .se1 active)`);
    })
    .catch((err) => {
      console.error('Swiss Ephemeris WASM initialization warning:', err instanceof Error ? err.message : String(err));
    });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sinhala Horoscope Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
