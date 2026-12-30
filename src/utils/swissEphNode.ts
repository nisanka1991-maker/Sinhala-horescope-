/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Node.js singleton initializer for Swiss Ephemeris WASM (v2.10.03).
 * Used by server.ts (AI Studio / local dev preview) and node:test validation suites.
 */

import SwissEph from 'swisseph-wasm';

let instancePromise: Promise<SwissEph> | null = null;

export function getNodeSwissEph(): Promise<SwissEph> {
  if (!instancePromise) {
    instancePromise = (async () => {
      const swe = new SwissEph();
      await swe.initSwissEph();
      swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
      return swe;
    })().catch((err) => {
      instancePromise = null;
      throw err;
    });
  }
  return instancePromise;
}
