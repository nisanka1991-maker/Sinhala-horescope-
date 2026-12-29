/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { FullHoroscope } from '../types/astrology';
import {
  AI_PROVIDERS,
  ALLOWED_AI_HOSTS,
  buildCompactChartSummaryForAi,
  type AIProviderId,
  type AIModelOption,
} from '../utils/aiProviders';
import {
  KeyRound,
  Sparkles,
  ShieldCheck,
  Trash2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Copy,
  Check,
  Download,
  FileText,
  MessageSquare,
} from 'lucide-react';

interface AISettingsPanelProps {
  horoscope: FullHoroscope;
}

export const AISettingsPanel: React.FC<AISettingsPanelProps> = ({ horoscope }) => {
  const [provider, setProvider] = useState<AIProviderId>('gemini');
  const [model, setModel] = useState<string>(AI_PROVIDERS[0].defaultModel);
  const [availableModels, setAvailableModels] = useState<AIModelOption[]>([]);
  const [useManualModel, setUseManualModel] = useState<boolean>(false);
  const [isLoadingModels, setIsLoadingModels] = useState<boolean>(false);
  const [modelStatus, setModelStatus] = useState<{ kind: 'ok' | 'error'; msg: string } | null>(null);

  // Security: user-supplied API key is kept strictly in React memory only (never stored or logged)
  const [apiKey, setApiKey] = useState<string>('');
  const [customEndpoint, setCustomEndpoint] = useState<string>('');
  const [reportMode, setReportMode] = useState<'full_report' | 'question'>('full_report');
  const [autoFallback, setAutoFallback] = useState<boolean>(true);
  const [question, setQuestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [result, setResult] = useState<{
    text: string;
    provider: string;
    model: string;
    mode: string;
    fallbackNotice?: string;
  } | null>(null);

  const lastFetchedKeySig = useRef<string>('');
  const activeSpec = AI_PROVIDERS.find((p) => p.id === provider) || AI_PROVIDERS[0];

  const fetchModelsForKey = useCallback(
    async (targetProvider: AIProviderId, keyVal: string, endpointVal: string) => {
      const trimmedKey = keyVal.trim();
      if (!trimmedKey || trimmedKey.length < 10) return;
      if (targetProvider === 'custom' && !endpointVal.trim()) return;

      const sig = `${targetProvider}|${endpointVal.trim()}|${trimmedKey.slice(-6)}|${trimmedKey.length}`;
      lastFetchedKeySig.current = sig;

      setIsLoadingModels(true);
      setModelStatus(null);
      try {
        const res = await fetch('/api/ai-models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: targetProvider,
            apiKey: trimmedKey,
            customEndpoint: targetProvider === 'custom' ? endpointVal.trim() : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success || !Array.isArray(data.models) || data.models.length === 0) {
          setAvailableModels([]);
          setModelStatus({
            kind: 'error',
            msg: data.error || 'මොඩල් ලැයිස්තුව ලබා ගැනීමට නොහැකි විය. API යතුර පරීක්ෂා කරන්න.',
          });
          return;
        }
        const list: AIModelOption[] = data.models;
        setAvailableModels(list);
        setUseManualModel(false);
        const preferred = list.find((m) => m.recommended) || list[0];
        if (preferred) setModel(preferred.id);
        setModelStatus({
          kind: 'ok',
          msg: `මොඩල් ${list.length} ක් ස්වයංක්‍රීයව හඳුනාගත්තා (${preferred?.id || ''} තෝරා ඇත).`,
        });
      } catch {
        setAvailableModels([]);
        setModelStatus({
          kind: 'error',
          msg: 'සේවාදායකය හා සම්බන්ධ වී මොඩල් ලැයිස්තුව ලබා ගැනීමට නොහැකි විය.',
        });
      } finally {
        setIsLoadingModels(false);
      }
    },
    []
  );

  // Automatically discover models when user enters/pastes an API key (debounced)
  useEffect(() => {
    const trimmed = apiKey.trim();
    if (!trimmed || trimmed.length < 16) return;
    if (provider === 'custom' && !customEndpoint.trim()) return;

    const sig = `${provider}|${customEndpoint.trim()}|${trimmed.slice(-6)}|${trimmed.length}`;
    if (lastFetchedKeySig.current === sig) return;

    const timer = setTimeout(() => {
      fetchModelsForKey(provider, trimmed, customEndpoint);
    }, 650);

    return () => clearTimeout(timer);
  }, [apiKey, provider, customEndpoint, fetchModelsForKey]);

  const handleProviderChange = (nextId: AIProviderId) => {
    setProvider(nextId);
    const nextSpec = AI_PROVIDERS.find((p) => p.id === nextId);
    if (nextSpec) {
      setModel(nextSpec.defaultModel);
    }
    setAvailableModels([]);
    setUseManualModel(false);
    setModelStatus(null);
    setError(null);
    lastFetchedKeySig.current = '';
  };

  const handleClearKey = () => {
    setApiKey('');
    setAvailableModels([]);
    setModelStatus(null);
    setError(null);
    lastFetchedKeySig.current = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const chartSummary = buildCompactChartSummaryForAi(horoscope);
      const selectedModel = model.trim() || activeSpec.defaultModel;
      const fallbackModels =
        autoFallback && availableModels.length > 0
          ? [
              ...availableModels.filter((m) => m.recommended && m.id !== selectedModel).map((m) => m.id),
              ...availableModels.filter((m) => !m.recommended && m.id !== selectedModel).map((m) => m.id),
            ].slice(0, 3)
          : undefined;

      const res = await fetch('/api/ai-interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model: selectedModel,
          fallbackModels,
          apiKey: apiKey.trim() || undefined,
          customEndpoint: provider === 'custom' ? customEndpoint.trim() : undefined,
          mode: reportMode,
          question: question.trim() || undefined,
          chartSummary,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'AI විග්‍රහය ලබා ගැනීමට නොහැකි විය.');
      } else {
        const outputText = String(data.interpretation || data.text || '').trim();
        if (!outputText) {
          setError('AI සේවාවෙන් හිස් පිළිතුරක් ලැබුණි. වෙනත් මොඩලයක් තෝරා නැවත උත්සාහ කරන්න.');
        } else {
          setResult({
            text: outputText,
            provider: String(data.provider || activeSpec.name),
            model: String(data.model || selectedModel),
            mode: reportMode,
            fallbackNotice: data.fallbackNotice ? String(data.fallbackNotice) : undefined,
          });
        }
      }
    } catch {
      setError('සේවාදායකය හා සම්බන්ධ වීමට නොහැකි විය. අන්තර්ජාල සබඳතාව පරීක්ෂා කරන්න.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyReport = () => {
    if (!result?.text || !navigator.clipboard) return;
    navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadReport = () => {
    if (!result?.text) return;
    const header = [
      'සිංහල ජ්‍යෝතිෂ්‍ය — AI පලාපල වාර්තාව',
      `නම: ${horoscope.birth_details?.name || 'ජන්මියා'}`,
      `උපන් දිනය: ${horoscope.birth_details?.birth_date || ''} | වේලාව: ${horoscope.birth_details?.birth_time || ''}`,
      `ලග්නය: ${horoscope.lagna.rashi_name_si} | ජන්ම රාශිය: ${horoscope.chandra_lagna.rashi_name_si} (${horoscope.chandra_lagna.nakshatra_name_si})`,
      `AI: ${result.provider} (${result.model})`,
      '------------------------------------------------------------',
      '',
    ].join('\n');
    const blob = new Blob([header + result.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `horoscope-ai-report-${horoscope.birth_details?.birth_date || 'chart'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-amber-900/20 p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-900/10">
        <div>
          <h4 className="font-bold text-base text-stone-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-700" />
            <span>ඔබගේම AI API යතුරෙන් සම්පූර්ණ පලාපල වාර්තාව (Auto Model Detection)</span>
          </h4>
          <p className="text-xs text-stone-600 mt-0.5">
            API යතුර ඇතුළත් කළ වහාම ලබාගත හැකි මොඩල් ලැයිස්තුව ස්වයංක්‍රීයව පූරණය වේ. ඔබ කැමති මොඩලය තෝරා සම්පූර්ණ අංශ 14 පලාපල වාර්තාව ලබාගන්න.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-center">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>යතුර මතකයේ පමණි (Never Stored)</span>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-3.5">
        {/* Provider + API Key row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label htmlFor="ai-provider" className="block text-xs font-semibold text-stone-800 mb-1">
              1. AI වේදිකාව (Provider)
            </label>
            <select
              id="ai-provider"
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as AIProviderId)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
            >
              {AI_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ai-api-key" className="block text-xs font-semibold text-stone-800 mb-1">
              2. {activeSpec.name} API යතුර (API Key)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="ai-api-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={activeSpec.keyPlaceholder}
                className="flex-1 px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
              />
              <button
                type="button"
                disabled={isLoadingModels || !apiKey.trim()}
                onClick={() => fetchModelsForKey(provider, apiKey, customEndpoint)}
                className="px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Load available models for this API key"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">මොඩල්</span>
              </button>
              {apiKey && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-100 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-800 text-stone-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="Clear API Key from memory"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {provider === 'custom' && (
          <div>
            <label htmlFor="ai-custom-endpoint" className="block text-xs font-semibold text-stone-800 mb-1">
              HTTPS Endpoint URL (අනුමත සේවාදායක ලැයිස්තුවෙන්)
            </label>
            <input
              id="ai-custom-endpoint"
              type="url"
              required
              value={customEndpoint}
              onChange={(e) => setCustomEndpoint(e.target.value)}
              placeholder="https://api.mistral.ai/v1/chat/completions"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
            />
            <p className="text-[11px] text-stone-500 mt-1">
              ආරක්ෂාව සඳහා අනුමත HTTPS domains පමණක්: {Array.from(ALLOWED_AI_HOSTS).join(', ')}
            </p>
          </div>
        )}

        {/* Model Selector (auto-populated from live API key) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="ai-model" className="block text-xs font-semibold text-stone-800">
              3. මොඩලය තෝරන්න (Select Model {availableModels.length > 0 ? `• ${availableModels.length} හමුවිය` : ''})
            </label>
            {availableModels.length > 0 && (
              <button
                type="button"
                onClick={() => setUseManualModel((v) => !v)}
                className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
              >
                {useManualModel ? 'ලැයිස්තුවෙන් තෝරන්න' : 'වෙනත් මොඩල් නමක් ලියන්න'}
              </button>
            )}
          </div>

          {availableModels.length > 0 && !useManualModel ? (
            <select
              id="ai-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 bg-amber-50/40 border border-amber-300 rounded-xl text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
            >
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.recommended ? '⭐ ' : ''}
                  {m.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="ai-model"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={activeSpec.defaultModel}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
            />
          )}

          {isLoadingModels && (
            <div className="text-[11px] text-amber-800 flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>{activeSpec.name} වෙතින් ඔබගේ API යතුරට අදාළ මොඩල් ලැයිස්තුව ලබාගනිමින් පවතී...</span>
            </div>
          )}

          {modelStatus && (
            <div
              className={`text-[11px] flex items-center gap-1.5 ${
                modelStatus.kind === 'ok' ? 'text-emerald-800' : 'text-rose-700'
              }`}
            >
              {modelStatus.kind === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{modelStatus.msg}</span>
            </div>
          )}

          <p className="text-[11px] text-stone-500">
            ඔබේ API යතුර මෙම පිටුවේ මතකයේ (RAM) පමණක් තබා ගැනේ; කිසිවිටෙකත් සේවාදායකයේ, ගොනු වල හෝ බ්‍රවුසර් storage හි සුරැකෙන්නේ නැත.
          </p>

          <label className="inline-flex items-start gap-2 text-[11px] text-stone-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoFallback}
              onChange={(e) => setAutoFallback(e.target.checked)}
              className="mt-0.5 rounded border-stone-300 text-amber-800"
            />
            <span>
              තෝරාගත් මොඩලය තාවකාලිකව කාර්යබහුල නම් (HTTP 503/429), ස්වයංක්‍රීයව වෙනත් ක්‍රියාකාරී Flash මොඩලයකට මාරු වන්න.
            </span>
          </label>
        </div>

        {/* Report Mode Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setReportMode('full_report')}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              reportMode === 'full_report'
                ? 'bg-amber-900 text-white border-amber-900 shadow-2xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-amber-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>සම්පූර්ණ පලාපල වාර්තාව (අංශ 14)</span>
          </button>
          <button
            type="button"
            onClick={() => setReportMode('question')}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              reportMode === 'question'
                ? 'bg-amber-900 text-white border-amber-900 shadow-2xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-amber-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>විශේෂ ප්‍රශ්නයක් අසන්න</span>
          </button>
        </div>

        <div>
          <label htmlFor="ai-question" className="block text-xs font-semibold text-stone-800 mb-1">
            {reportMode === 'full_report'
              ? 'වාර්තාවේ විශේෂ අවධානය යොමු කළ යුතු කරුණු (Optional)'
              : 'ඔබට ඇසීමට අවශ්‍ය ප්‍රශ්නය'}
          </label>
          <textarea
            id="ai-question"
            rows={2}
            required={reportMode === 'question'}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              reportMode === 'full_report'
                ? 'උදා: වෘත්තීය වෙනසක් සහ විදේශ ගමන් අවස්ථා ගැන වැඩි විස්තරයක් දෙන්න...'
                : 'උදා: මගේ වර්තමාන දශාව සහ විවාහ යෝග්‍යතාව ගණනය කළ දත්ත අනුව විස්තර කරන්න...'
            }
            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-800 hover:to-amber-950 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-amber-300" />
          )}
          <span>
            {isLoading
              ? reportMode === 'full_report'
                ? 'සම්පූර්ණ වාර්තාව සකස් වෙමින් පවතී...'
                : 'විග්‍රහය සකස් වෙමින් පවතී...'
              : reportMode === 'full_report'
              ? 'සම්පූර්ණ AI පලාපල වාර්තාව ලබාගන්න'
              : 'AI පිළිතුර ලබාගන්න'}
          </span>
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="p-4 sm:p-5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
          {result.fallbackNotice && (
            <div className="p-2.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 text-[11px] flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
              <span>{result.fallbackNotice}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-amber-900 border-b border-amber-200 pb-2">
            <span>
              {result.provider} • <span className="font-mono">{result.model}</span> •{' '}
              {result.mode === 'full_report' ? 'සම්පූර්ණ වාර්තාව' : 'ප්‍රශ්න විග්‍රහය'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyReport}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'පිටපත් විය' : 'පිටපත්'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadReport}
                className="px-2.5 py-1 rounded-lg bg-amber-900 hover:bg-amber-950 text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>බාගන්න (.txt)</span>
              </button>
            </div>
          </div>
          <div className="text-xs sm:text-sm text-stone-800 leading-relaxed space-y-2.5">
            {result.text
              .split(/\n{2,}/)
              .map((para) => para.trim())
              .filter(Boolean)
              .map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
          </div>
          <div className="text-[11px] text-stone-500 italic pt-2 border-t border-amber-200">
            සාම්ප්‍රදායික අවවාදය: මෙය ගණනය කළ සත්‍ය කේන්දර දත්ත මත පදනම් වූ ජ්‍යෝතිෂ්‍ය සාම්ප්‍රදායික විග්‍රහයක් පමණක් වන අතර විද්‍යාත්මකව තහවුරු කළ කරුණු, වෛද්‍ය උපදෙස්, නීති උපදෙස් හෝ මූල්‍ය සහතිකයක් නොවේ.
          </div>
        </div>
      )}
    </div>
  );
};
