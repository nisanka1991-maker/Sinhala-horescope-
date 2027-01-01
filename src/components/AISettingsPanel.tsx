/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { buildCompactChartSummaryForAi } from '../utils/aiProviders';
import { useAISession } from '../context/AISessionContext';
import {
  Sparkles,
  ShieldCheck,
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
  const {
    model,
    setModel,
    availableModels,
    autoFallback,
    setAutoFallback,
    aiConfigured,
    isLoadingModels,
    modelStatus,
    refreshModels,
  } = useAISession();

  const [reportMode, setReportMode] = useState<'full_report' | 'question'>('full_report');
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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const chartSummary = buildCompactChartSummaryForAi(horoscope);
      const selectedModel = model.trim() || 'gemini-helium';
      const fallbackModels =
        autoFallback && availableModels.length > 0
          ? availableModels.filter((m) => m.id !== selectedModel).map((m) => m.id).slice(0, 3)
          : undefined;

      const res = await fetch('/api/ai-interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          fallbackModels,
          autoFallback,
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
            provider: String(data.provider || 'Google Gemini'),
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
            <Sparkles className="w-4 h-4 text-amber-700" />
            <span>Google Gemini AI සම්පූර්ණ පලාපල වාර්තාව</span>
          </h4>
          <p className="text-xs text-stone-600 mt-0.5">
            Swiss Ephemeris මගින් ගණනය කළ සත්‍ය කේන්දර දත්ත පදනම් කරගෙන සේවාදායකය හරහා සම්පූර්ණ අංශ 14 පලාපල වාර්තාව ලබාගන්න.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shrink-0 self-start sm:self-center">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>{aiConfigured === false ? 'Backend වින්‍යාසය අවශ්‍යයි' : 'සේවාදායකය හරහා සම්බන්ධයි'}</span>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-3.5">
        {/* Model Selector (server-configured Gemini models) */}
        <div className="space-y-1.5">
          <label htmlFor="ai-model" className="block text-xs font-semibold text-stone-800">
            1. Google Gemini මොඩලය තෝරන්න ({availableModels.length} ලබාගත හැක)
          </label>
          <div className="flex items-center gap-2">
            <select
              id="ai-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="flex-1 px-3 py-2 bg-amber-50/40 border border-amber-300 rounded-xl text-xs sm:text-sm font-mono text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden"
            >
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.recommended ? '⭐ ' : ''}
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isLoadingModels}
              onClick={() => refreshModels()}
              className="px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title="AI තත්ත්වය නැවුම් කරන්න"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">නැවුම්</span>
            </button>
          </div>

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

          <label className="inline-flex items-start gap-2 text-[11px] text-stone-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoFallback}
              onChange={(e) => setAutoFallback(e.target.checked)}
              className="mt-0.5 rounded border-stone-300 text-amber-800"
            />
            <span>
              තෝරාගත් මොඩලය තාවකාලිකව කාර්යබහුල නම් (HTTP 503/429), ස්වයංක්‍රීයව වෙනත් ක්‍රියාකාරී Gemini මොඩලයකට මාරු වන්න.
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
          disabled={isLoading || aiConfigured === false}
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
