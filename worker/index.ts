/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cloudflare Workers entry point for Sinhala Horoscope.
 * - Routes `/api/*` to the shared Swiss Ephemeris v2.10.03 WASM API router.
 * - Serves Vite static assets + SPA fallback via Cloudflare Workers Static Assets (`env.ASSETS`).
 * - Loads official `.se1` ephemeris data (`/sweph/swisseph.data`) once per isolate from `env.ASSETS`.
 */

import swissephWasmModule from 'swisseph-wasm/wasm/swisseph.wasm';
import { handleApiRequest } from '../src/api/router';
import { getWorkerSwissEph, loadEphemerisDataFromAssets } from '../src/utils/swissEphWorker';
import type { AISecretEnv } from '../src/utils/aiProviders';

export interface Env extends AISecretEnv {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, {
        runtime: 'cloudflare-worker',
        env: {
          GEMINI_API_KEY: env.GEMINI_API_KEY,
          OPENAI_API_KEY: env.OPENAI_API_KEY,
          ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
        },
        getSwissEph: async () => {
          const dataBuffer = await loadEphemerisDataFromAssets(env.ASSETS, url.origin);
          return getWorkerSwissEph({
            wasmModule: swissephWasmModule,
            dataBuffer,
          });
        },
      });
    }

    // Serve static assets (and SPA index.html via not_found_handling) directly from Cloudflare edge
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
