/**
 * Netlify Function: /api/ai-models
 * Fetches available models for a user-supplied AI API key (never logged or persisted).
 */
import { listAiModels, type AIProviderId } from '../../src/utils/aiProviders';

export const handler = async (event: any) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const result = await listAiModels({
      provider: String(body.provider || 'gemini') as AIProviderId,
      apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
      customEndpoint: typeof body.customEndpoint === 'string' ? body.customEndpoint : undefined,
    });

    return {
      statusCode: result.ok ? 200 : 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        result.ok
          ? { success: true, provider: result.provider, models: result.models || [] }
          : { success: false, error: result.error }
      ),
    };
  } catch {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: 'Failed to load AI model list.' }),
    };
  }
};
