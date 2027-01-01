/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Server-side Google Gemini client using the official `@google/genai` SDK
 * via the Interactions API (`ai.interactions.create`).
 *
 * Security:
 * - Reads `GEMINI_API_KEY` exclusively from server environment (`env` binding or `process.env`).
 * - Never accepts, logs, persists, or returns API keys from/to browser clients.
 * - Strictly separated from astronomical calculations (receives precomputed chart JSON only).
 */

import { GoogleGenAI } from '@google/genai';
import {
  buildAstrologySystemPrompt,
  formatUpstreamAiError,
  type AIModelOption,
  type AISecretEnv,
} from './aiProviders';
import { build20PageAiPrompt } from './aiReportSections';

export const DEFAULT_GEMINI_MODEL = 'gemini-helium';
export const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const SERVER_GEMINI_MODELS: AIModelOption[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini Helium (Fast & Balanced — Default)',
    recommended: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite (Ultra Fast)',
    recommended: true,
  },
];

const ALLOWED_MODEL_IDS = new Set(SERVER_GEMINI_MODELS.map((m) => m.id));

const DEPRECATED_MODEL_IDS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

export function readServerGeminiApiKey(env?: AISecretEnv): string {
  const procEnv =
    typeof process !== 'undefined' && process && typeof process.env === 'object' ? process.env : undefined;
  return (env?.GEMINI_API_KEY || procEnv?.GEMINI_API_KEY || '').trim();
}

export function isServerGeminiConfigured(env?: AISecretEnv): boolean {
  return readServerGeminiApiKey(env).length > 0;
}

export function resolveAllowedGeminiModel(requested?: string): {
  model: string;
  valid: boolean;
  error?: string;
} {
  const clean = String(requested || '').trim().replace(/^models\//, '');
  if (!clean) return { model: DEFAULT_GEMINI_MODEL, valid: true };
  const lower = clean.toLowerCase();
  if (DEPRECATED_MODEL_IDS.has(lower)) {
    return {
      model: DEFAULT_GEMINI_MODEL,
      valid: false,
      error: `Model "${clean}" is deprecated. Please select one of the available Gemini models (${Array.from(ALLOWED_MODEL_IDS).join(', ')}).`,
    };
  }
  if (!ALLOWED_MODEL_IDS.has(lower)) {
    return {
      model: DEFAULT_GEMINI_MODEL,
      valid: false,
      error: `Unsupported model "${clean}". Please select one of: ${Array.from(ALLOWED_MODEL_IDS).join(', ')}.`,
    };
  }
  return { model: lower, valid: true };
}

export function getServerGeminiModelsResponse(env?: AISecretEnv): {
  ok: true;
  configured: boolean;
  provider: string;
  defaultModel: string;
  models: AIModelOption[];
} {
  return {
    ok: true,
    configured: isServerGeminiConfigured(env),
    provider: 'Google Gemini',
    defaultModel: DEFAULT_GEMINI_MODEL,
    models: SERVER_GEMINI_MODELS,
  };
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number') return record.status;
  if (typeof record.statusCode === 'number') return record.statusCode;
  if (typeof record.message === 'string') {
    const match = record.message.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function isRetryableStatus(status?: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ServerGeminiInterpretRequest {
  model?: string;
  fallbackModels?: string[];
  mode?: 'full_report' | 'question' | 'report_20_pages';
  question?: string;
  chartSummary: Record<string, unknown>;
  env?: AISecretEnv;
  autoFallback?: boolean;
}

export interface ServerGeminiInterpretResult {
  ok: boolean;
  status?: number;
  text?: string;
  provider?: string;
  model?: string;
  requestedModel?: string;
  fallbackNotice?: string;
  error?: string;
}

function buildUserPrompt(
  chartSummary: Record<string, unknown>,
  mode: 'full_report' | 'question' | 'report_20_pages',
  question?: string
): string {
  const is20PageReport = mode === 'report_20_pages';
  const isFullReport = mode === 'full_report' || (!question?.trim() && !is20PageReport);

  return [
    'Calculated Vedic Chart Data (AUTHORITATIVE — do NOT contradict or invent facts):',
    JSON.stringify(chartSummary, null, 2),
    '',
    is20PageReport
      ? build20PageAiPrompt(question)
      : isFullReport
      ? [
          'Generate a COMPREHENSIVE, WELL-STRUCTURED FULL HOROSCOPE PREDICTION REPORT in clear Sinhala covering ALL 14 sections below, citing the exact calculated planetary/house/yoga/Dasha/transit factors from the JSON:',
          '1. පෞරුෂය හා මූලික ස්වභාවය (Personality & Core Nature)',
          '2. අධ්‍යාපනය හා බුද්ධිය (Education & Intellect)',
          '3. රැකියාව හා වෘත්තීය ජීවිතය (Career & Profession)',
          '4. ව්‍යාපාර හා නායකත්වය (Business & Entrepreneurship)',
          '5. විවාහය හා සබඳතා (Marriage & Relationships)',
          '6. මූල්‍ය හා ධන යෝග (Wealth & Financial Prospects)',
          '7. පවුල් ජීවිතය (Family Life)',
          '8. දරු සම්පත් (Children)',
          '9. දේපළ හා වාහන (Property & Vehicles)',
          '10. විදේශ ගමන් හා පදිංචිය (Foreign Travel & Settlement)',
          '11. සෞඛ්‍යය - සාම්ප්‍රදායික දැක්ම (Traditional Health View — include non-medical disclaimer)',
          '12. වර්තමාන මහා / අතුරු / ප්‍රත්‍යන්තර දශා විග්‍රහය (Current Dasha Analysis)',
          '13. ඉදිරි දශා කාලසටහන (Future Dasha Periods)',
          '14. වර්තමාන ග්‍රහ ගෝචරය හා ප්‍රායෝගික මාර්ගෝපදේශ (Current Transits, Shanti Karma & Practical Advice)',
          question?.trim() ? `\nAlso specifically address this user focus: ${question.trim()}` : '',
        ].join('\n')
      : `User question (answer in natural Sinhala referencing only the data above): ${question?.trim()}`,
  ].join('\n');
}

export async function runServerGeminiInterpretation(
  req: ServerGeminiInterpretRequest
): Promise<ServerGeminiInterpretResult> {
  const apiKey = readServerGeminiApiKey(req.env);
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error:
        'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets (or via wrangler secret put GEMINI_API_KEY for Cloudflare Workers).',
    };
  }

  const resolved = resolveAllowedGeminiModel(req.model);
  if (!resolved.valid) {
    return {
      ok: false,
      status: 400,
      error: resolved.error || 'Invalid Gemini model selected.',
    };
  }

  const requestedModel = resolved.model;
  const mode = req.mode || 'full_report';
  const systemInstruction = buildAstrologySystemPrompt();
  const userMessage = buildUserPrompt(req.chartSummary, mode, req.question);

  const candidateSet = new Set<string>([requestedModel]);
  if (req.autoFallback !== false) {
    if (Array.isArray(req.fallbackModels)) {
      for (const m of req.fallbackModels) {
        const fb = resolveAllowedGeminiModel(m);
        if (fb.valid) candidateSet.add(fb.model);
      }
    }
    candidateSet.add(FALLBACK_GEMINI_MODEL);
    candidateSet.add(DEFAULT_GEMINI_MODEL);
  }
  const candidates = Array.from(candidateSet);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let lastError = 'Failed to generate AI horoscope interpretation.';
  let lastStatus = 502;
  let primaryStatus: number | undefined;

  for (let i = 0; i < candidates.length; i++) {
    const targetModel = candidates[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model: targetModel,
          input: userMessage,
          system_instruction: systemInstruction,
          store: false,
        });

        const text = (interaction.output_text || '').trim();
        if (!text) {
          lastError = `Google Gemini (${targetModel}) returned an empty response. Please try again.`;
          lastStatus = 502;
          break;
        }

        const usedFallback = i > 0;
        return {
          ok: true,
          status: 200,
          text,
          provider: 'Google Gemini',
          model: targetModel,
          requestedModel,
          fallbackNotice: usedFallback
            ? `${requestedModel} මොඩලය තාවකාලිකව කාර්යබහුල වූ බැවින්${primaryStatus ? ` (HTTP ${primaryStatus})` : ''}, ${targetModel} මගින් වාර්තාව සකස් කරන ලදී.`
            : undefined,
        };
      } catch (err: unknown) {
        const status = getHttpStatusFromError(err);
        const errRecord = err && typeof err === 'object' ? (err as Record<string, unknown>) : {};
        const bodyText = typeof errRecord.body === 'string' ? errRecord.body : '';
        const rawMsg = bodyText || (err instanceof Error ? err.message : String(err));
        if (i === 0 && attempt === 1) primaryStatus = status;

        if (status === 401 || status === 403 || (status === 400 && /API_KEY_INVALID|api[_ ]?key/i.test(rawMsg))) {
          return {
            ok: false,
            status: status || 400,
            error:
              'The server Gemini API key could not be validated (HTTP ' +
              (status || 400) +
              '). Please check GEMINI_API_KEY in Settings > Secrets (or update it with `wrangler secret put GEMINI_API_KEY` on Cloudflare Workers).',
          };
        }

        lastStatus = status || 502;
        lastError = status
          ? formatUpstreamAiError('Google Gemini', targetModel, status, rawMsg, apiKey)
          : `Google Gemini (${targetModel}) request failed. Please try again shortly.`;

        if (isRetryableStatus(status) && attempt < maxAttempts) {
          await sleep(1000 * attempt);
          continue;
        }
        break;
      }
    }
  }

  return { ok: false, status: lastStatus, error: lastError };
}
