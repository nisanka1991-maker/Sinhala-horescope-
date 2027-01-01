/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared Web-Standard API router (Request -> Response) powering BOTH:
 *   - Cloudflare Workers (worker/index.ts)
 *   - Local Node.js dev server (server.ts)
 *
 * Uses Swiss Ephemeris v2.10.03 WASM as the primary authoritative engine.
 * Never silently falls back to Astronomy Engine when Swiss Ephemeris fails.
 */

import type SwissEph from 'swisseph-wasm';
import { calculateSwissHoroscope, calculateSwissTransits } from '../utils/swissEphCore';
import { analyzeEntireHoroscope } from '../utils/horoscopePredictions';
import { detectClassicalYogas } from '../utils/vedic/yogas';
import { type AISecretEnv } from '../utils/aiProviders';
import {
  getServerGeminiModelsResponse,
  isServerGeminiConfigured,
  runServerGeminiInterpretation,
} from '../utils/geminiClient';
import type { FullHoroscope, HouseSystem, NodeMode } from '../types/astrology';

export interface ApiRouterDeps {
  getSwissEph: () => Promise<SwissEph>;
  runtime: 'cloudflare-worker' | 'node-server';
  env?: AISecretEnv;
}

const MAX_BODY_BYTES = 1_048_576; // 1 MB

const BASE_SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: BASE_SECURITY_HEADERS,
  });
}

async function readJsonBody(request: Request): Promise<Record<string, any>> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    throw new Error('Request payload exceeds 1 MB limit.');
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    throw new Error('Request payload exceeds 1 MB limit.');
  }
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object.');
  }
  return parsed as Record<string, any>;
}

function validateBirthPayload(body: Record<string, any>) {
  const birth_date = String(body?.birth_date || body?.date || '').trim();
  const birth_time = String(body?.birth_time || body?.time || '').trim();
  if (!birth_date || !birth_time) {
    throw new Error('Birth date (YYYY-MM-DD) and birth time (HH:mm) are required.');
  }
  const latitude = typeof body.latitude === 'number' ? body.latitude : 6.9271;
  const longitude = typeof body.longitude === 'number' ? body.longitude : 79.8612;
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new Error('Invalid latitude. Must be between -90 and +90.');
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Invalid longitude. Must be between -180 and +180.');
  }

  return {
    name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : 'ජන්මියා',
    birth_date,
    birth_time,
    place_name:
      typeof body.place_name === 'string' && body.place_name.trim()
        ? body.place_name.trim().slice(0, 120)
        : 'කොළඹ',
    country: typeof body.country === 'string' ? body.country.slice(0, 80) : 'Sri Lanka',
    country_si: typeof body.country_si === 'string' ? body.country_si.slice(0, 80) : 'ශ්‍රී ලංකාව',
    timezone_iana: typeof body.timezone_iana === 'string' ? body.timezone_iana.trim() : undefined,
    timezone_offset:
      typeof body.timezone_offset === 'number' && Number.isFinite(body.timezone_offset)
        ? body.timezone_offset
        : undefined,
    timezone_label: typeof body.timezone_label === 'string' ? body.timezone_label.slice(0, 100) : undefined,
    is_dst: typeof body.is_dst === 'boolean' ? body.is_dst : undefined,
    latitude,
    longitude,
    gender: typeof body.gender === 'string' ? body.gender.slice(0, 20) : 'male',
    kendara_mode: (body.kendara_mode === 'modern' ? 'modern' : 'traditional') as 'traditional' | 'modern',
    house_system: (['sripati', 'whole_sign', 'equal'].includes(body.house_system)
      ? body.house_system
      : 'sripati') as HouseSystem,
    node_mode: (body.node_mode === 'true' ? 'true' : 'mean') as NodeMode,
  };
}

async function resolveHoroscope(body: Record<string, any>, deps: ApiRouterDeps): Promise<FullHoroscope> {
  if (body?.horoscope?.planets && body?.horoscope?.lagna) {
    return body.horoscope as FullHoroscope;
  }
  const input = validateBirthPayload(body);
  const swe = await deps.getSwissEph();
  return calculateSwissHoroscope(swe, input);
}

/**
 * Handles all `/api/*` requests across Cloudflare Workers and Node.js.
 */
export async function handleApiRequest(request: Request, deps: ApiRouterDeps): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Allow': 'GET, POST, OPTIONS',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // 1. Health & active astronomical engine status
  if (pathname === '/api/health' && method === 'GET') {
    try {
      const swe = await deps.getSwissEph();
      return jsonResponse({
        ok: true,
        runtime: deps.runtime,
        engine: 'swisseph_wasm',
        swiss_ephemeris_version: swe.version() || '2.10.03',
        ai_configured: isServerGeminiConfigured(deps.env),
        license: 'AGPL-3.0-or-later',
      });
    } catch (err) {
      return jsonResponse(
        {
          ok: false,
          runtime: deps.runtime,
          engine: 'swisseph_wasm',
          ai_configured: isServerGeminiConfigured(deps.env),
          error: err instanceof Error ? err.message : 'Swiss Ephemeris initialization failed',
        },
        500
      );
    }
  }

  // Server-side Gemini model list (no client API key accepted or required)
  if (pathname === '/api/ai-models' && method === 'GET') {
    const info = getServerGeminiModelsResponse(deps.env);
    return jsonResponse({
      success: true,
      configured: info.configured,
      provider: info.provider,
      defaultModel: info.defaultModel,
      models: info.models,
    });
  }

  // All remaining API routes accept POST JSON only
  if (method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method Not Allowed. Use POST.' }, 405);
  }

  let body: Record<string, any>;
  try {
    body = await readJsonBody(request);
  } catch (err) {
    return jsonResponse(
      { success: false, error: err instanceof Error ? err.message : 'Invalid JSON request body.' },
      400
    );
  }

  // 2. Authoritative Swiss Ephemeris Horoscope Calculation
  if (pathname === '/api/horoscope') {
    try {
      const input = validateBirthPayload(body);
      const swe = await deps.getSwissEph();
      const chart = calculateSwissHoroscope(swe, input);
      return jsonResponse({
        success: true,
        result_id: `swisseph_${Date.now()}`,
        engine: 'swisseph_wasm',
        runtime: deps.runtime,
        horoscope: chart,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Swiss Ephemeris calculation error';
      return jsonResponse({ success: false, error: msg, engine: 'swisseph_wasm' }, 400);
    }
  }

  // 3. Real Chart-Based Predictions (zero hardcoded predictions)
  if (pathname === '/api/predictions') {
    try {
      const chart = await resolveHoroscope(body, deps);
      const result = analyzeEntireHoroscope(chart);
      return jsonResponse({
        success: true,
        is_fallback: false,
        engine: chart.metadata?.engine_id || 'swisseph_wasm',
        predictions: {
          predictions: result.predictions,
          ranked_predictions: result.predictions,
          event_timeline: result.timeline,
          summary: result.summary,
          disclaimer: result.summary.disclaimer,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Predictions calculation error';
      return jsonResponse({ success: false, error: msg }, 400);
    }
  }

  // 4. Real Classical Yoga Detection
  if (pathname === '/api/yogas') {
    try {
      const chart = await resolveHoroscope(body, deps);
      const yogas = detectClassicalYogas(chart.lagna.rashi, chart.planets);
      return jsonResponse({
        success: true,
        engine: chart.metadata?.engine_id || 'swisseph_wasm',
        yogas: {
          yogas: yogas.map((y) => ({
            yoga: y.id,
            name_si: y.name_si,
            name_en: y.name_en,
            category_si: y.category_si,
            description_si: y.description_si,
            effect_si: y.effect_si,
            factors: y.factors,
            strength_si: y.strength_si,
            is_auspicious: y.is_auspicious,
            is_cancelled: y.is_cancelled,
            cancellation_reason_si: y.cancellation_reason_si,
          })),
        },
        disclaimer_si: 'සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත ඇසුරින් සත්‍ය ග්‍රහ පිහිටීම් මත ගණනය කරන ලදී.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Yogas calculation error';
      return jsonResponse({ success: false, error: msg }, 400);
    }
  }

  // 5. Swiss Ephemeris Live Gochara Transits
  if (pathname === '/api/transits') {
    try {
      const lagnaRashi = Number(body.lagna_rashi ?? 1);
      const moonRashi = Number(body.moon_rashi ?? 1);
      if (!Number.isInteger(lagnaRashi) || lagnaRashi < 1 || lagnaRashi > 12) {
        return jsonResponse({ success: false, error: 'lagna_rashi must be an integer 1..12.' }, 400);
      }
      if (!Number.isInteger(moonRashi) || moonRashi < 1 || moonRashi > 12) {
        return jsonResponse({ success: false, error: 'moon_rashi must be an integer 1..12.' }, 400);
      }
      const refDate = body.reference_utc ? new Date(String(body.reference_utc)) : new Date();
      if (Number.isNaN(refDate.getTime())) {
        return jsonResponse({ success: false, error: 'Invalid reference_utc timestamp.' }, 400);
      }
      const nodeMode: NodeMode = body.node_mode === 'true' ? 'true' : 'mean';
      const swe = await deps.getSwissEph();
      const transits = calculateSwissTransits(swe, lagnaRashi, moonRashi, refDate, nodeMode);
      return jsonResponse({ success: true, engine: 'swisseph_wasm', transits });
    } catch (err) {
      return jsonResponse(
        { success: false, error: err instanceof Error ? err.message : 'Transits calculation error' },
        400
      );
    }
  }

  // 6. Server-side Gemini Model List (ignores any client-supplied apiKey or customEndpoint)
  if (pathname === '/api/ai-models') {
    const info = getServerGeminiModelsResponse(deps.env);
    return jsonResponse({
      success: true,
      configured: info.configured,
      provider: info.provider,
      defaultModel: info.defaultModel,
      models: info.models,
    });
  }

  // 7. Server-side Gemini Interpretation via Interactions API (backend GEMINI_API_KEY only)
  if (pathname === '/api/ai-interpret') {
    try {
      const chartSummary = body.chartSummary;
      if (!chartSummary || typeof chartSummary !== 'object' || Array.isArray(chartSummary)) {
        return jsonResponse({ success: false, error: 'chartSummary object is required.' }, 400);
      }

      const model = typeof body.model === 'string' ? body.model : undefined;
      const fallbackModels = Array.isArray(body.fallbackModels)
        ? body.fallbackModels.filter((m: unknown): m is string => typeof m === 'string').slice(0, 3)
        : undefined;
      const autoFallback = typeof body.autoFallback === 'boolean' ? body.autoFallback : true;
      const question = typeof body.question === 'string' ? body.question.slice(0, 1000) : undefined;
      const mode =
        body.mode === 'report_20_pages'
          ? 'report_20_pages'
          : body.mode === 'question'
          ? 'question'
          : 'full_report';

      const result = await runServerGeminiInterpretation({
        model,
        fallbackModels,
        autoFallback,
        question,
        mode,
        chartSummary,
        env: deps.env,
      });

      if (!result.ok) {
        return jsonResponse(
          { success: false, error: result.error },
          result.status && result.status >= 400 && result.status < 600 ? result.status : 502
        );
      }

      return jsonResponse({
        success: true,
        interpretation: result.text,
        text: result.text,
        provider: result.provider,
        model: result.model,
        requestedModel: result.requestedModel,
        fallbackNotice: result.fallbackNotice,
      });
    } catch {
      return jsonResponse({ success: false, error: 'AI interpretation request failed.' }, 500);
    }
  }

  return jsonResponse({ success: false, error: `Unknown API route: ${pathname}` }, 404);
}
