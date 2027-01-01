/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { FullHoroscope } from '../types/astrology';
import { build20PageAiPrompt } from './aiReportSections';

export type AIProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'openrouter'
  | 'deepseek'
  | 'custom';

export interface AIProviderSpec {
  id: AIProviderId;
  name: string;
  defaultModel: string;
  endpointHost: string;
  keyPlaceholder: string;
  docsUrl: string;
}

export const AI_PROVIDERS: AIProviderSpec[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-helium',
    endpointHost: 'generativelanguage.googleapis.com',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT)',
    defaultModel: 'gpt-4o-mini',
    endpointHost: 'api.openai.com',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    defaultModel: 'claude-3-5-sonnet-latest',
    endpointHost: 'api.anthropic.com',
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    endpointHost: 'api.groq.com',
    keyPlaceholder: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'google/gemini-2.5-flash',
    endpointHost: 'openrouter.ai',
    keyPlaceholder: 'sk-or-...',
    docsUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    endpointHost: 'api.deepseek.com',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible (HTTPS)',
    defaultModel: 'gpt-4o-mini',
    endpointHost: '',
    keyPlaceholder: 'Your API key',
    docsUrl: '',
  },
];

// Explicit allowlist of trusted HTTPS AI API hostnames (prevents SSRF on backend proxy)
export const ALLOWED_AI_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'api.anthropic.com',
  'api.groq.com',
  'openrouter.ai',
  'api.deepseek.com',
  'api.together.xyz',
  'api.mistral.ai',
  'api.fireworks.ai',
  'api.x.ai',
]);

export function validateCustomAiEndpoint(rawUrl: string): { ok: boolean; url?: URL; error?: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Custom endpoint must use HTTPS.' };
    }
    const host = parsed.hostname.toLowerCase();
    // Block loopback, private, and link-local addresses
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return { ok: false, error: 'Local or private network endpoints are not allowed.' };
    }
    if (!ALLOWED_AI_HOSTS.has(host)) {
      return {
        ok: false,
        error: `Host "${host}" is not on the approved AI provider allowlist (${Array.from(ALLOWED_AI_HOSTS).join(', ')}).`,
      };
    }
    return { ok: true, url: parsed };
  } catch {
    return { ok: false, error: 'Invalid endpoint URL.' };
  }
}

export interface AIModelOption {
  id: string;
  label: string;
  recommended?: boolean;
}

export interface AISecretEnv {
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
}

export interface AIInterpretRequest {
  provider: AIProviderId;
  model?: string;
  fallbackModels?: string[];
  apiKey?: string; // Optional user-supplied key held in memory only; never logged or stored
  customEndpoint?: string;
  question?: string;
  mode?: 'full_report' | 'question' | 'report_20_pages';
  chartSummary: Record<string, unknown>;
  env?: AISecretEnv;
}

export interface AIListModelsRequest {
  provider: AIProviderId;
  apiKey?: string; // Held strictly in memory for the single request; never logged or stored
  customEndpoint?: string;
  env?: AISecretEnv;
}

function readProviderEnvKey(provider: AIProviderId, env?: AISecretEnv): string {
  const procEnv =
    typeof process !== 'undefined' && process && typeof process.env === 'object' ? process.env : undefined;
  if (provider === 'gemini') return (env?.GEMINI_API_KEY || procEnv?.GEMINI_API_KEY || '').trim();
  if (provider === 'openai') return (env?.OPENAI_API_KEY || procEnv?.OPENAI_API_KEY || '').trim();
  if (provider === 'anthropic') return (env?.ANTHROPIC_API_KEY || procEnv?.ANTHROPIC_API_KEY || '').trim();
  return '';
}

const EXCLUDED_MODEL_PATTERNS = [
  /embedding/i,
  /embed/i,
  /whisper/i,
  /tts/i,
  /dall-e/i,
  /imagen/i,
  /veo/i,
  /moderation/i,
  /rerank/i,
  /aqa/i,
  /babbage/i,
  /davinci/i,
  /audio/i,
  /realtime/i,
  /transcribe/i,
  /speech/i,
  /robotics/i,
  /computer-use/i,
  /nano-banana/i,
  /image-generation/i,
  /-image\b/i,
  /deep-research/i,
  /lyria/i,
  /learnlm/i,
  /medlm/i,
  /tuning/i,
  /palm/i,
  /live/i,
];

function getGeminiModelPriority(id: string): number {
  const lower = id.toLowerCase();
  if (lower === 'gemini-helium') return 0;
  if (lower === 'gemini-3.5-flash-lite') return 1;
  if (lower === 'gemini-3-flash-preview') return 2;
  if (lower.startsWith('gemini-3') && lower.includes('flash')) return 3;
  if (lower === 'gemini-2.5-flash') return 4;
  if (lower === 'gemini-2.5-flash-lite') return 5;
  if (lower.startsWith('gemini-2.5-flash')) return 6;
  if (lower.startsWith('gemini-3') && lower.includes('pro')) return 8;
  if (lower === 'gemini-2.5-pro') return 9;
  if (lower.startsWith('gemini-2.5-pro')) return 10;
  if (lower.includes('flash')) return 20;
  if (lower.includes('pro')) return 25;
  return 50;
}

function isRecommendedModelId(provider: AIProviderId, id: string): boolean {
  const lower = id.toLowerCase();
  if (provider === 'gemini') {
    return (
      lower === 'gemini-helium' ||
      lower === 'gemini-3.5-flash-lite' ||
      lower === 'gemini-3-flash-preview' ||
      lower === 'gemini-2.5-flash' ||
      lower === 'gemini-2.5-flash-lite' ||
      lower === 'gemini-2.5-pro'
    );
  }
  if (provider === 'openai') return lower === 'gpt-4o-mini' || lower === 'gpt-4o' || lower.startsWith('gpt-4.1');
  if (provider === 'anthropic') return lower.includes('sonnet') || lower.includes('opus');
  if (provider === 'groq') return lower.includes('llama-3.3-70b') || lower.includes('llama-3.1-70b');
  if (provider === 'openrouter') return lower === 'google/gemini-2.5-flash' || lower.includes('claude') || lower.includes('gpt-4o-mini');
  if (provider === 'deepseek') return lower === 'deepseek-chat' || lower === 'deepseek-reasoner';
  return false;
}

/**
 * Pure helper to normalize and rank provider model lists (unit-testable).
 */
export function normalizeDiscoveredModels(
  provider: AIProviderId,
  rawIds: Array<{ id: string; label?: string }>
): AIModelOption[] {
  const seen = new Set<string>();
  const cleaned: AIModelOption[] = [];

  for (const item of rawIds) {
    const id = String(item.id || '').trim().replace(/^models\//, '');
    if (!id || seen.has(id)) continue;
    if (EXCLUDED_MODEL_PATTERNS.some((re) => re.test(id))) continue;
    seen.add(id);
    cleaned.push({
      id,
      label: item.label?.trim() || id,
      recommended: isRecommendedModelId(provider, id),
    });
  }

  cleaned.sort((a, b) => {
    if (provider === 'gemini') {
      const pa = getGeminiModelPriority(a.id);
      const pb = getGeminiModelPriority(b.id);
      if (pa !== pb) return pa - pb;
    }
    if (a.recommended && !b.recommended) return -1;
    if (!a.recommended && b.recommended) return 1;
    return a.id.localeCompare(b.id);
  });

  return cleaned.slice(0, 80);
}

/**
 * Formats upstream HTTP errors accurately without ever echoing back user API keys.
 */
export function formatUpstreamAiError(
  providerName: string,
  model: string,
  status: number,
  rawMessage?: string,
  apiKey?: string
): string {
  let detail = (rawMessage || '').trim().slice(0, 220);
  if (apiKey && apiKey.length >= 6) {
    detail = detail.split(apiKey).join('[REDACTED]');
  }
  detail = detail.replace(/AIza[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9_-]{10,}|gsk_[A-Za-z0-9_-]{10,}/g, '[REDACTED]');

  if (status === 503 || status === 502 || status === 504) {
    return `${providerName} (${model}) is temporarily overloaded or experiencing high demand (HTTP ${status}). This is NOT an API key error — try again shortly or switch to a faster Flash model (e.g. gemini-3-flash-preview / gemini-2.5-flash).`;
  }
  if (status === 500) {
    return `${providerName} (${model}) had a temporary server error (HTTP 500). Please retry or select another model.`;
  }
  if (status === 429) {
    return `${providerName} (${model}) rate limit or quota exceeded (HTTP 429). Wait a moment, check your billing/quota, or pick a Lite/Flash model.`;
  }
  if (status === 404) {
    return `${providerName} model "${model}" was not found or is deprecated (HTTP 404). Please select a different model from the list.`;
  }
  if (status === 401 || status === 403) {
    return `${providerName} rejected the API key or permissions (HTTP ${status}). Verify that your key is valid and enabled for "${model}".`;
  }
  return detail
    ? `${providerName} (${model}) returned HTTP ${status}: ${detail}`
    : `${providerName} (${model}) returned HTTP ${status}.`;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readUpstreamErrorMessage(res: Response): Promise<string> {
  try {
    const json = (await res.json()) as { error?: { message?: string }; message?: string };
    return String(json?.error?.message || json?.message || '');
  } catch {
    return '';
  }
}

/**
 * Derives a safe HTTPS /models endpoint for allowlisted custom OpenAI-compatible hosts.
 */
export function deriveCustomModelsEndpoint(rawEndpoint: string): { ok: boolean; url?: string; error?: string } {
  const check = validateCustomAiEndpoint(rawEndpoint);
  if (!check.ok || !check.url) return { ok: false, error: check.error };
  const parsed = new URL(check.url.toString());
  const cleanPath = parsed.pathname.replace(/\/chat\/completions\/?$/i, '/models').replace(/\/+$/, '');
  parsed.pathname = cleanPath.endsWith('/models') ? cleanPath : `${cleanPath}/models`;
  parsed.search = '';
  return { ok: true, url: parsed.toString() };
}

/**
 * Server-side helper to fetch live available models using a user-supplied (or env fallback) API key.
 * Never logs or persists apiKey.
 */
export async function listAiModels(req: AIListModelsRequest): Promise<{
  ok: boolean;
  provider?: string;
  models?: AIModelOption[];
  error?: string;
}> {
  const provider = req.provider;
  const spec = AI_PROVIDERS.find((p) => p.id === provider);
  if (!spec) {
    return { ok: false, error: `Unsupported AI provider: ${provider}` };
  }

  const key = (req.apiKey || '').trim() || readProviderEnvKey(provider, req.env);

  if (!key) {
    return {
      ok: false,
      error: `Enter your ${spec.name} API key to automatically load available models.`,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, { method: 'GET', signal: controller.signal });
      if (!res.ok) {
        return { ok: false, error: `Gemini returned HTTP ${res.status}. Please check your API key.` };
      }
      const data = (await res.json()) as { models?: Array<Record<string, unknown>> };
      const raw = Array.isArray(data?.models) ? data.models : [];
      const genCapable = raw
        .filter((m: any) =>
          Array.isArray(m?.supportedGenerationMethods)
            ? m.supportedGenerationMethods.includes('generateContent')
            : true
        )
        .map((m: any) => ({
          id: String(m?.name || ''),
          label: m?.displayName
            ? `${m.displayName} (${String(m.name || '').replace(/^models\//, '')})`
            : String(m?.name || '').replace(/^models\//, ''),
        }));
      const models = normalizeDiscoveredModels(provider, genCapable);
      if (models.length === 0) {
        return { ok: false, error: 'No text generation models were found for this Gemini API key.' };
      }
      return { ok: true, provider: spec.name, models };
    }

    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/models', {
        method: 'GET',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
      });
      if (!res.ok) {
        return { ok: false, error: `Anthropic returned HTTP ${res.status}. Please check your API key.` };
      }
      const data = (await res.json()) as { data?: Array<Record<string, unknown>> };
      const raw = Array.isArray(data?.data) ? data.data : [];
      const models = normalizeDiscoveredModels(
        provider,
        raw.map((m: any) => ({
          id: String(m?.id || ''),
          label: m?.display_name ? `${m.display_name} (${m.id})` : String(m?.id || ''),
        }))
      );
      if (models.length === 0) {
        return { ok: false, error: 'No Claude models were returned for this API key.' };
      }
      return { ok: true, provider: spec.name, models };
    }

    // OpenAI-compatible providers
    let modelsUrl: string;
    if (provider === 'openai') modelsUrl = 'https://api.openai.com/v1/models';
    else if (provider === 'groq') modelsUrl = 'https://api.groq.com/openai/v1/models';
    else if (provider === 'openrouter') modelsUrl = 'https://openrouter.ai/api/v1/models';
    else if (provider === 'deepseek') modelsUrl = 'https://api.deepseek.com/models';
    else {
      const check = deriveCustomModelsEndpoint(req.customEndpoint || '');
      if (!check.ok || !check.url) {
        return { ok: false, error: check.error || 'Invalid custom endpoint.' };
      }
      modelsUrl = check.url;
    }

    const res = await fetch(modelsUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${key}` },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: `${spec.name} returned HTTP ${res.status}. Please check your API key.` };
    }
    const data = (await res.json()) as { data?: Array<Record<string, unknown>> };
    const raw = Array.isArray(data?.data) ? data.data : [];
    const models = normalizeDiscoveredModels(
      provider,
      raw.map((m: any) => ({
        id: String(m?.id || ''),
        label: m?.name && m.name !== m.id ? `${m.name} (${m.id})` : String(m?.id || ''),
      }))
    );
    if (models.length === 0) {
      return { ok: false, error: `No compatible chat models found for ${spec.name}.` };
    }
    return { ok: true, provider: spec.name, models };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: `${spec.name} model list request timed out.` };
    }
    return { ok: false, error: `Failed to fetch models from ${spec.name}. Check your network and API key.` };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Builds the strict grounding prompt so the AI ONLY interprets precomputed chart data
 * and never invents planetary positions, houses, yogas, or Dasha dates.
 */
export function buildAstrologySystemPrompt(): string {
  return [
    'You are an expert traditional Sri Lankan & Vedic astrology interpreter writing in natural, respectful, clear Sinhala (සිංහල).',
    'STRICT GROUNDING RULES:',
    '1. Interpret ONLY the precomputed astronomical and Vedic chart JSON provided by the user message.',
    '2. NEVER invent, alter, recalculate, or guess planetary positions, degrees, signs, Nakshatras, Sripati houses, yogas, Dasha dates, or transits.',
    '3. Whenever making an interpretive statement, cite the exact calculated factor (e.g., planet, sign, house, dignity, yoga, Shadbala, Ashtakavarga, or Dasha period) from the JSON.',
    '4. Always clearly state that these are traditional Vedic astrological interpretations — NOT scientifically proven facts, medical diagnoses, legal advice, or guaranteed future events.',
    '5. Keep the tone compassionate, balanced, practical, and free of fear-mongering.',
    '6. Format cleanly using plain text headings (no raw HTML tags).',
  ].join('\n');
}

/**
 * Server-side helper to dispatch an AI interpretation call across supported platforms.
 * Never logs or persists apiKey.
 */
export async function executeAiInterpretation(req: AIInterpretRequest): Promise<{
  ok: boolean;
  text?: string;
  provider?: string;
  model?: string;
  requestedModel?: string;
  fallbackNotice?: string;
  error?: string;
}> {
  const provider = req.provider;
  const spec = AI_PROVIDERS.find((p) => p.id === provider);
  if (!spec) {
    return { ok: false, error: `Unsupported AI provider: ${provider}` };
  }

  // Resolve key: prefer user-supplied key, fallback to server environment variable only for Gemini/OpenAI/Anthropic
  const key = (req.apiKey || '').trim() || readProviderEnvKey(provider, req.env);

  if (!key) {
    return {
      ok: false,
      error: `No API key provided for ${spec.name}. Enter your API key in AI Settings (kept only in memory and never stored).`,
    };
  }

  const is20PageReport = req.mode === 'report_20_pages';
  const isFullReport = req.mode === 'full_report' || (!req.question?.trim() && !is20PageReport);
  const maxTokens = is20PageReport ? 6144 : isFullReport ? 4096 : 2048;
  const requestedModel = (req.model || spec.defaultModel).trim();
  const systemPrompt = buildAstrologySystemPrompt();
  const userMessage = [
    'Calculated Vedic Chart Data (AUTHORITATIVE — do NOT contradict or invent facts):',
    JSON.stringify(req.chartSummary, null, 2),
    '',
    is20PageReport
      ? build20PageAiPrompt(req.question)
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
          req.question?.trim() ? `\nAlso specifically address this user focus: ${req.question.trim()}` : '',
        ].join('\n')
      : `User question (answer in natural Sinhala referencing only the data above): ${req.question?.trim()}`,
  ].join('\n');

  // Build ordered candidate list: primary model first, then unique validated fallbacks (max 3)
  const fallbackList = Array.isArray(req.fallbackModels)
    ? req.fallbackModels
        .map((m) => String(m || '').trim())
        .filter((m) => m && m !== requestedModel)
        .slice(0, 3)
    : [];
  const candidates = [requestedModel, ...Array.from(new Set(fallbackList))];

  const attemptSingleModel = async (
    targetModel: string,
    perCallTimeoutMs: number
  ): Promise<{ ok: boolean; text?: string; retryable?: boolean; status?: number; error?: string }> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), perCallTimeoutMs);

    try {
      if (provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(key)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: maxTokens },
          }),
        });
        if (!res.ok) {
          const rawMsg = await readUpstreamErrorMessage(res);
          return {
            ok: false,
            status: res.status,
            retryable: isRetryableStatus(res.status),
            error: formatUpstreamAiError(spec.name, targetModel, res.status, rawMsg, key),
          };
        }
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
        };
        const parts: Array<{ text?: string; thought?: boolean }> = data?.candidates?.[0]?.content?.parts || [];
        const text = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('')
          .trim();
        if (!text) {
          return { ok: false, retryable: false, error: `Gemini (${targetModel}) returned an empty response.` };
        }
        return { ok: true, text };
      }

      if (provider === 'anthropic') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: targetModel,
            max_tokens: maxTokens,
            system: systemPrompt,
            messages: [{ role: 'user', content: userMessage }],
          }),
        });
        if (!res.ok) {
          const rawMsg = await readUpstreamErrorMessage(res);
          return {
            ok: false,
            status: res.status,
            retryable: isRetryableStatus(res.status),
            error: formatUpstreamAiError(spec.name, targetModel, res.status, rawMsg, key),
          };
        }
        const data = (await res.json()) as { content?: Array<{ text?: string }> };
        const text = data?.content?.[0]?.text;
        if (!text) {
          return { ok: false, retryable: false, error: `Anthropic (${targetModel}) returned an empty response.` };
        }
        return { ok: true, text };
      }

      // OpenAI-compatible providers (OpenAI, Groq, OpenRouter, DeepSeek, Custom allowlisted HTTPS)
      let endpointUrl: string;
      if (provider === 'openai') endpointUrl = 'https://api.openai.com/v1/chat/completions';
      else if (provider === 'groq') endpointUrl = 'https://api.groq.com/openai/v1/chat/completions';
      else if (provider === 'openrouter') endpointUrl = 'https://openrouter.ai/api/v1/chat/completions';
      else if (provider === 'deepseek') endpointUrl = 'https://api.deepseek.com/v1/chat/completions';
      else {
        const check = validateCustomAiEndpoint(req.customEndpoint || '');
        if (!check.ok || !check.url) {
          return { ok: false, retryable: false, error: check.error || 'Invalid custom endpoint.' };
        }
        endpointUrl = check.url.toString();
      }

      const res = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: targetModel,
          temperature: 0.4,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!res.ok) {
        const rawMsg = await readUpstreamErrorMessage(res);
        return {
          ok: false,
          status: res.status,
          retryable: isRetryableStatus(res.status),
          error: formatUpstreamAiError(spec.name, targetModel, res.status, rawMsg, key),
        };
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data?.choices?.[0]?.message?.content;
      if (!text) {
        return { ok: false, retryable: false, error: `${spec.name} (${targetModel}) returned an empty response.` };
      }
      return { ok: true, text };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          ok: false,
          retryable: true,
          error: `${spec.name} (${targetModel}) request timed out. Try a faster Flash model.`,
        };
      }
      return {
        ok: false,
        retryable: false,
        error: `Failed to reach ${spec.name}. Check your network and settings.`,
      };
    } finally {
      clearTimeout(timeout);
    }
  };

  let lastError = `Failed to get a response from ${spec.name}.`;
  let primaryStatus: number | undefined;

  for (let i = 0; i < candidates.length; i++) {
    const targetModel = candidates[i];
    const maxAttempts = i === 0 ? 2 : 1; // 1 retry on primary for transient 503/429
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const outcome = await attemptSingleModel(targetModel, is20PageReport ? 50000 : isFullReport ? 38000 : 25000);
      if (outcome.ok && outcome.text) {
        const usedFallback = i > 0;
        return {
          ok: true,
          text: outcome.text,
          provider: spec.name,
          model: targetModel,
          requestedModel,
          fallbackNotice: usedFallback
            ? `${requestedModel} මොඩලය තාවකාලිකව කාර්යබහුල/ලබාගත නොහැකි වූ බැවින්${primaryStatus ? ` (HTTP ${primaryStatus})` : ''}, ${targetModel} මගින් වාර්තාව සකස් කරන ලදී.`
            : undefined,
        };
      }
      if (i === 0 && attempt === 1) primaryStatus = outcome.status;
      lastError = outcome.error || lastError;

      // Never retry or fallback on auth errors (401/403)
      if (outcome.status === 401 || outcome.status === 403) {
        return { ok: false, error: lastError };
      }

      if (outcome.retryable && attempt < maxAttempts) {
        await sleep(1200);
        continue;
      }
      break;
    }
  }

  return { ok: false, error: lastError };
}

/**
 * Extracts a compact, accurate structured JSON summary from a calculated FullHoroscope
 * so AI interpreters receive real calculated facts without blowing token limits.
 */
export function buildCompactChartSummaryForAi(horoscope: FullHoroscope) {
  return {
    birth: {
      name: horoscope.birth_details?.name,
      date: horoscope.birth_details?.birth_date,
      time: horoscope.birth_details?.birth_time,
      place: horoscope.birth_details?.place_name,
      country: horoscope.birth_details?.country,
    },
    meta: {
      ayanamsa: horoscope.metadata?.ayanamsa,
      ayanamsa_value: horoscope.metadata?.ayanamsa_value,
      house_system: horoscope.metadata?.house_system_si,
      node_mode: horoscope.metadata?.node_mode_si,
      birth_utc: horoscope.metadata?.birth_utc,
      timezone_iana: horoscope.metadata?.timezone_iana,
    },
    lagna: {
      rashi_si: horoscope.lagna.rashi_name_si,
      rashi_en: horoscope.lagna.rashi_name_en,
      degree: horoscope.lagna.degree_in_rashi,
      nakshatra_si: horoscope.lagna.nakshatra_name_si,
      pada: horoscope.lagna.pada,
      lord_si: horoscope.lagna.lord_si,
    },
    moon: {
      rashi_si: horoscope.chandra_lagna.rashi_name_si,
      nakshatra_si: horoscope.chandra_lagna.nakshatra_name_si,
      pada: horoscope.chandra_lagna.pada,
    },
    panchanga: horoscope.panchanga
      ? {
          tithi: `${horoscope.panchanga.tithi.paksha_si} ${horoscope.panchanga.tithi.name_si}`,
          nakshatra: horoscope.panchanga.nakshatra?.name_si,
          yoga: horoscope.panchanga.yoga?.name_si,
          karana: horoscope.panchanga.karana?.name_si,
          vara: horoscope.panchanga.vara?.name_si,
        }
      : undefined,
    planets: Object.values(horoscope.planets).map((p) => ({
      name_en: p.name_en,
      name_si: p.name_si,
      rashi_si: p.rashi_name_si,
      deg: p.degree_in_rashi,
      house_sripati: p.house_sripati,
      house_whole_sign: p.house_whole_sign,
      nakshatra_si: p.nakshatra_name_si,
      pada: p.pada,
      dignity_si: p.dignity_si,
      retrograde: p.retrograde,
      combust: p.is_combust,
      functional_nature_si: p.functional_nature_si,
    })),
    bhavas: horoscope.bhavas
      ? Object.entries(horoscope.bhavas).map(([num, b]) => ({
          house: Number(num),
          rashi_si: b.rashi_name_si,
          lord_si: b.lord_si,
          occupants: b.occupants_si,
          bhava_bala: horoscope.bhava_bala?.find((bb) => bb.bhava === Number(num))?.total_rupas,
        }))
      : [],
    yogas: (horoscope.yogas || []).map((y) => ({
      name_si: y.name_si,
      strength_si: y.strength_si,
      is_auspicious: y.is_auspicious,
      is_cancelled: y.is_cancelled,
      cancellation_reason_si: y.cancellation_reason_si,
      factors: y.factors,
    })),
    dasha: {
      current_mahadasha: horoscope.dasha?.current_mahadasha,
      current_antardasha: horoscope.dasha?.current_antardasha,
      current_pratyantardasha: horoscope.dasha?.current_pratyantardasha,
      upcoming_mahadashas: (horoscope.dasha?.periods || [])
        .slice(0, 6)
        .map((d) => ({ planet_si: d.planet_si, start: d.start_date, end: d.end_date })),
    },
    shadbala: horoscope.shadbala
      ? [...horoscope.shadbala]
          .sort((a, b) => b.ratio - a.ratio)
          .map((s) => ({ planet_si: s.planet_si, rupas: s.total_rupas, ratio: s.ratio, strength_si: s.strength_si }))
      : [],
    ashtakavarga_sav: horoscope.ashtakavarga?.sav,
    divisional_lagnas: horoscope.vargas
      ? Object.fromEntries(Object.entries(horoscope.vargas).map(([k, v]) => [k, v.lagna.rashi_name_si]))
      : {},
  };
}
