/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateLocalHoroscope } from './src/utils/ephemeris.ts';
import { analyzeEntireHoroscope } from './src/utils/horoscopePredictions.ts';
import { detectClassicalYogas } from './src/utils/vedic/yogas.ts';
import { executeAiInterpretation, listAiModels, type AIProviderId } from './src/utils/aiProviders.ts';
import type { HouseSystem, NodeMode } from './src/types/astrology.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '1mb' }));

function resolveChartFromBody(body: Record<string, any>) {
  if (body?.horoscope?.planets && body?.horoscope?.lagna) {
    return body.horoscope;
  }
  const birth_date = body?.birth_date || body?.date;
  const birth_time = body?.birth_time || body?.time;
  if (!birth_date || !birth_time) {
    throw new Error('Birth date and time are required.');
  }
  return calculateLocalHoroscope({
    name: body.name || 'ජන්මියා',
    birth_date: String(birth_date),
    birth_time: String(birth_time),
    place_name: body.place_name || 'කොළඹ',
    country: body.country || 'Sri Lanka',
    country_si: body.country_si || 'ශ්‍රී ලංකාව',
    timezone_iana: typeof body.timezone_iana === 'string' ? body.timezone_iana : undefined,
    timezone_offset: typeof body.timezone_offset === 'number' ? body.timezone_offset : undefined,
    timezone_label: typeof body.timezone_label === 'string' ? body.timezone_label : undefined,
    is_dst: typeof body.is_dst === 'boolean' ? body.is_dst : undefined,
    latitude: typeof body.latitude === 'number' ? body.latitude : 6.9271,
    longitude: typeof body.longitude === 'number' ? body.longitude : 79.8612,
    gender: body.gender || 'male',
    kendara_mode: body.kendara_mode === 'modern' ? 'modern' : 'traditional',
    house_system: (['sripati', 'whole_sign', 'equal'].includes(body.house_system)
      ? body.house_system
      : 'sripati') as HouseSystem,
    node_mode: (body.node_mode === 'true' ? 'true' : 'mean') as NodeMode,
  });
}

// 1. Authoritative Horoscope Endpoint
app.post('/api/horoscope', (req: Request, res: Response) => {
  try {
    const chart = resolveChartFromBody(req.body || {});
    return res.json({
      success: true,
      result_id: 'astronomy_' + Date.now(),
      horoscope: chart,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Calculation error';
    return res.status(400).json({ success: false, error: msg });
  }
});

// 2. Authoritative Chart-Based Predictions Endpoint (zero hardcoded predictions)
app.post('/api/predictions', (req: Request, res: Response) => {
  try {
    const chart = resolveChartFromBody(req.body || {});
    const result = analyzeEntireHoroscope(chart);
    return res.json({
      success: true,
      is_fallback: false,
      predictions: {
        predictions: result.predictions,
        ranked_predictions: result.predictions,
        event_timeline: result.timeline,
        summary: result.summary,
        disclaimer: result.summary.disclaimer,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Predictions calculation error';
    return res.status(400).json({ success: false, error: msg });
  }
});

// 3. Authoritative Real Yoga Detection Endpoint (zero hardcoded yogas)
app.post('/api/yogas', (req: Request, res: Response) => {
  try {
    const chart = resolveChartFromBody(req.body || {});
    const yogas = detectClassicalYogas(chart.lagna.rashi, chart.planets);
    return res.json({
      success: true,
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
      disclaimer_si:
        'සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත ඇසුරින් සත්‍ය ග්‍රහ පිහිටීම් මත ගණනය කරන ලදී.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Yogas calculation error';
    return res.status(400).json({ success: false, error: msg });
  }
});

// 4. Multi-Platform AI Model Discovery Proxy (never stores or logs API keys)
app.post('/api/ai-models', async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const provider = String(body.provider || 'gemini') as AIProviderId;
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey : undefined;
    const customEndpoint = typeof body.customEndpoint === 'string' ? body.customEndpoint : undefined;

    const result = await listAiModels({ provider, apiKey, customEndpoint });
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      provider: result.provider,
      models: result.models || [],
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Failed to load AI model list.' });
  }
});

// 5. Multi-Platform AI Interpretation Proxy (never stores or logs API keys)
app.post('/api/ai-interpret', async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const provider = String(body.provider || 'gemini') as AIProviderId;
    const model = typeof body.model === 'string' ? body.model : undefined;
    const fallbackModels = Array.isArray(body.fallbackModels)
      ? body.fallbackModels.filter((m: unknown): m is string => typeof m === 'string').slice(0, 3)
      : undefined;
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey : undefined;
    const customEndpoint = typeof body.customEndpoint === 'string' ? body.customEndpoint : undefined;
    const question = typeof body.question === 'string' ? body.question.slice(0, 1000) : undefined;
    const mode =
      body.mode === 'report_20_pages'
        ? 'report_20_pages'
        : body.mode === 'question'
        ? 'question'
        : 'full_report';
    const chartSummary = body.chartSummary;

    if (!chartSummary || typeof chartSummary !== 'object') {
      return res.status(400).json({ success: false, error: 'chartSummary object is required.' });
    }

    const result = await executeAiInterpretation({
      provider,
      model,
      fallbackModels,
      apiKey,
      customEndpoint,
      question,
      mode,
      chartSummary,
    });

    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }

    return res.json({
      success: true,
      interpretation: result.text,
      text: result.text,
      provider: result.provider,
      model: result.model,
      requestedModel: result.requestedModel,
      fallbackNotice: result.fallbackNotice,
    });
  } catch {
    return res.status(500).json({ success: false, error: 'AI interpretation request failed.' });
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sinhala Horoscope Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
