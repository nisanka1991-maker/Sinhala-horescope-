/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cloudflare Workers singleton initializer for Swiss Ephemeris WASM (v2.10.03).
 *
 * Cloudflare Workers V8 isolates disallow filesystem access and runtime WebAssembly.compile().
 * Instead:
 *   - `wasmModule` is statically imported from `swisseph-wasm/wasm/swisseph.wasm` (precompiled by Wrangler).
 *   - `dataBuffer` (official sepl_18.se1 / semo_18.se1 / seas_18.se1 bundle, 2.1 MB) is fetched ONCE
 *     from Cloudflare Workers static assets (`env.ASSETS`) and cached in the warm isolate memory.
 *
 * Reuses the official `swisseph-wasm` wrapper methods by attaching the initialized Emscripten module.
 */

import SwissEph from 'swisseph-wasm';
// @ts-expect-error Emscripten JS factory shipped inside swisseph-wasm/wasm/swisseph.js
import WasmSwissEph from 'swisseph-wasm/wasm/swisseph.js';

export interface WorkerSwissEphAssets {
  wasmModule: WebAssembly.Module;
  dataBuffer: ArrayBuffer;
}

let cachedWorkerInstance: SwissEph | null = null;
let cachedInitPromise: Promise<SwissEph> | null = null;
let cachedDataBuffer: ArrayBuffer | null = null;

/**
 * Loads swisseph.data once from Cloudflare Workers ASSETS binding and caches it in isolate RAM.
 */
export async function loadEphemerisDataFromAssets(
  assetsFetcher: { fetch(input: RequestInfo | URL): Promise<Response> },
  origin = 'https://assets.local'
): Promise<ArrayBuffer> {
  if (cachedDataBuffer) return cachedDataBuffer;
  const res = await assetsFetcher.fetch(new Request(`${origin}/sweph/swisseph.data`));
  if (!res.ok) {
    throw new Error(`Failed to load Swiss Ephemeris data file (/sweph/swisseph.data): HTTP ${res.status}`);
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 100_000) {
    throw new Error(`Invalid swisseph.data payload (${buf.byteLength} bytes).`);
  }
  cachedDataBuffer = buf;
  return buf;
}

/**
 * Initializes (once per Cloudflare Worker isolate) a SwissEph instance using a
 * precompiled WebAssembly.Module and preloaded swisseph.data ArrayBuffer.
 */
export async function getWorkerSwissEph(assets: WorkerSwissEphAssets): Promise<SwissEph> {
  if (cachedWorkerInstance) return cachedWorkerInstance;
  if (cachedInitPromise) return cachedInitPromise;

  cachedInitPromise = (async () => {
    const swe = new SwissEph();
    let failInit!: (err: Error) => void;
    const failed = new Promise<never>((_, reject) => {
      failInit = reject;
    });

    const data = assets.dataBuffer;
    const moduleConfig = {
      instantiateWasm: (
        imports: WebAssembly.Imports,
        receiveInstance: (instance: WebAssembly.Instance) => void
      ) => {
        WebAssembly.instantiate(assets.wasmModule, imports).then(
          (instance) => receiveInstance(instance),
          (e: unknown) =>
            failInit(
              new Error(`SwissEph Worker WASM instantiate failed: ${e instanceof Error ? e.message : String(e)}`)
            )
        );
        return {};
      },
      getPreloadedPackage: (_name: string, expectedSize: number) => {
        if (data.byteLength !== expectedSize) {
          failInit(
            new Error(`SwissEph Worker: swisseph.data size mismatch (${data.byteLength} bytes, expected ${expectedSize})`)
          );
        }
        return data;
      },
    };

    const emModule = await Promise.race([WasmSwissEph(moduleConfig), failed]);

    // Wire the initialized Emscripten module directly into the SwissEph wrapper instance.
    // `swisseph-wasm` stores it in a private `#module` field; expose via getter override if absent.
    Object.defineProperty(swe, 'SweModule', {
      get: () => emModule,
      configurable: true,
    });

    swe.set_ephe_path('sweph');
    swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    cachedWorkerInstance = swe;
    return swe;
  })().catch((err) => {
    cachedInitPromise = null;
    throw err;
  });

  return cachedInitPromise;
}
