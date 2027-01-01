import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GEMINI_MODEL,
  getServerGeminiModelsResponse,
  isServerGeminiConfigured,
  resolveAllowedGeminiModel,
  runServerGeminiInterpretation,
} from './geminiClient';
import { handleApiRequest } from '../api/router';
import { getNodeSwissEph } from './swissEphNode';

test('resolveAllowedGeminiModel allows valid current models and rejects deprecated or unknown models', () => {
  assert.deepEqual(resolveAllowedGeminiModel(''), { model: DEFAULT_GEMINI_MODEL, valid: true });
  assert.deepEqual(resolveAllowedGeminiModel('gemini-helium'), { model: 'gemini-helium', valid: true });
  assert.deepEqual(resolveAllowedGeminiModel('models/gemini-3.5-flash-lite'), {
    model: 'gemini-3.5-flash-lite',
    valid: true,
  });

  const deprecated = resolveAllowedGeminiModel('gemini-2.0-flash');
  assert.equal(deprecated.valid, false);
  assert.ok(deprecated.error?.includes('deprecated'));

  const unknown = resolveAllowedGeminiModel('evil-custom-model');
  assert.equal(unknown.valid, false);
  assert.ok(unknown.error?.includes('Unsupported'));
});

test('getServerGeminiModelsResponse reports configuration status without exposing any secret value', () => {
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const unconfigured = getServerGeminiModelsResponse({ GEMINI_API_KEY: '' });
    assert.equal(unconfigured.ok, true);
    assert.equal(unconfigured.configured, false);
    assert.equal(unconfigured.defaultModel, 'gemini-helium');
    assert.ok(unconfigured.models.length >= 2);

    const secret = 'AIzaFAKE_TEST_SECRET_VALUE_987654321';
    const configured = getServerGeminiModelsResponse({ GEMINI_API_KEY: secret });
    assert.equal(configured.configured, true);
    assert.ok(!JSON.stringify(configured).includes(secret));
    assert.equal(isServerGeminiConfigured({ GEMINI_API_KEY: secret }), true);
  } finally {
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
  }
});

test('runServerGeminiInterpretation returns 503 when server GEMINI_API_KEY is missing', async () => {
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const res = await runServerGeminiInterpretation({
      model: 'gemini-helium',
      mode: 'question',
      question: 'Test question',
      chartSummary: { lagna: { rashi_en: 'Cancer' } },
      env: { GEMINI_API_KEY: '' },
    });
    assert.equal(res.ok, false);
    assert.equal(res.status, 503);
    assert.ok(res.error?.includes('GEMINI_API_KEY'));
  } finally {
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
  }
});

test('API router serves GET /api/ai-models and ignores client-supplied apiKey on /api/ai-interpret', async () => {
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const modelsRes = await handleApiRequest(new Request('http://localhost/api/ai-models', { method: 'GET' }), {
      runtime: 'node-server',
      getSwissEph: getNodeSwissEph,
      env: { GEMINI_API_KEY: '' },
    });
    assert.equal(modelsRes.status, 200);
    const modelsJson = (await modelsRes.json()) as {
      success: boolean;
      configured: boolean;
      defaultModel: string;
      models: Array<{ id: string }>;
    };
    assert.equal(modelsJson.success, true);
    assert.equal(modelsJson.configured, false);
    assert.equal(modelsJson.defaultModel, 'gemini-helium');
    assert.ok(modelsJson.models.some((m) => m.id === 'gemini-helium'));

    // Passing a client apiKey must NOT bypass missing server GEMINI_API_KEY
    const interpretRes = await handleApiRequest(
      new Request('http://localhost/api/ai-interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: 'AIzaCLIENT_SUPPLIED_KEY_MUST_BE_IGNORED',
          model: 'gemini-helium',
          mode: 'question',
          question: 'Test',
          chartSummary: { lagna: { rashi_en: 'Cancer' } },
        }),
      }),
      {
        runtime: 'node-server',
        getSwissEph: getNodeSwissEph,
        env: { GEMINI_API_KEY: '' },
      }
    );
    assert.equal(interpretRes.status, 503);
    const interpretJson = (await interpretRes.json()) as { success: boolean; error: string };
    assert.equal(interpretJson.success, false);
    assert.ok(!interpretJson.error.includes('AIzaCLIENT_SUPPLIED_KEY_MUST_BE_IGNORED'));
  } finally {
    if (saved !== undefined) process.env.GEMINI_API_KEY = saved;
  }
});
