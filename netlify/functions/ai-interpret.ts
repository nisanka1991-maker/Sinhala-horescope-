/**
 * Netlify Function: /api/ai-interpret
 * Multi-platform AI interpretation proxy (user-supplied keys are never logged or persisted).
 */
import { executeAiInterpretation, type AIProviderId } from '../../src/utils/aiProviders';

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
    const chartSummary = body.chartSummary;
    if (!chartSummary || typeof chartSummary !== 'object') {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, error: 'chartSummary object is required.' }),
      };
    }

    const fallbackModels = Array.isArray(body.fallbackModels)
      ? body.fallbackModels.filter((m: unknown): m is string => typeof m === 'string').slice(0, 3)
      : undefined;

    const result = await executeAiInterpretation({
      provider: String(body.provider || 'gemini') as AIProviderId,
      model: typeof body.model === 'string' ? body.model : undefined,
      fallbackModels,
      apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
      customEndpoint: typeof body.customEndpoint === 'string' ? body.customEndpoint : undefined,
      question: typeof body.question === 'string' ? body.question.slice(0, 1000) : undefined,
      mode:
        body.mode === 'report_20_pages'
          ? 'report_20_pages'
          : body.mode === 'question'
          ? 'question'
          : 'full_report',
      chartSummary,
    });

    return {
      statusCode: result.ok ? 200 : 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        result.ok
          ? {
              success: true,
              interpretation: result.text,
              text: result.text,
              provider: result.provider,
              model: result.model,
              requestedModel: result.requestedModel,
              fallbackNotice: result.fallbackNotice,
            }
          : { success: false, error: result.error }
      ),
    };
  } catch {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: 'AI interpretation request failed.' }),
    };
  }
};
