/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { ChartTraditional } from './ChartTraditional';
import { ChartModern } from './ChartModern';
import { formatDMS } from '../utils/astrology';
import { AI_PROVIDERS, buildCompactChartSummaryForAi, type AIProviderId } from '../utils/aiProviders';
import { AI_20_PAGE_KEYS, parseAi20PageSections, type AI20PageSections } from '../utils/aiReportSections';
import { useAISession } from '../context/AISessionContext';
import {
  Printer,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Gem,
  Compass,
  Calendar,
  Award,
  Layers,
  Heart,
  Briefcase,
  Coins,
  HeartPulse,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  RefreshCw,
  KeyRound,
  Trash2,
} from 'lucide-react';
import {
  generateMultiPagePdf,
  generateSinglePagePdf,
  downloadOfflineHtmlReport,
} from '../utils/pdfGenerator';

interface ComprehensiveReportProps {
  horoscope: FullHoroscope;
  onClose: () => void;
}

export const ComprehensiveReport20Pages: React.FC<ComprehensiveReportProps> = ({
  horoscope,
  onClose,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'paginated' | 'continuous'>('paginated');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number; message: string } | null>(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const cancelPdfRef = useRef<boolean>(false);

  // AI-generated 20-page predictions state (uses shared RAM-only AI session)
  const aiSession = useAISession();
  const [showAiPanel, setShowAiPanel] = useState<boolean>(false);
  const [aiFocus, setAiFocus] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSections, setAiSections] = useState<AI20PageSections | null>(null);
  const [aiMeta, setAiMeta] = useState<{ provider: string; model: string; count: number; fallbackNotice?: string } | null>(null);
  const [showAiOverlay, setShowAiOverlay] = useState<boolean>(true);
  const activeAiSpec = AI_PROVIDERS.find((p) => p.id === aiSession.provider) || AI_PROVIDERS[0];

  const {
    provider: aiProvider,
    apiKey: aiApiKey,
    customEndpoint: aiCustomEndpoint,
    fetchModelsForKey: aiFetchModelsForKey,
    lastFetchedKeySig: aiLastFetchedKeySig,
  } = aiSession;

  useEffect(() => {
    if (!showAiPanel) return;
    const trimmed = aiApiKey.trim();
    if (!trimmed || trimmed.length < 16) return;
    if (aiProvider === 'custom' && !aiCustomEndpoint.trim()) return;
    const sig = `${aiProvider}|${aiCustomEndpoint.trim()}|${trimmed.slice(-6)}|${trimmed.length}`;
    if (aiLastFetchedKeySig.current === sig) return;
    const timer = setTimeout(() => {
      aiFetchModelsForKey(aiProvider, trimmed, aiCustomEndpoint);
    }, 650);
    return () => clearTimeout(timer);
  }, [showAiPanel, aiProvider, aiApiKey, aiCustomEndpoint, aiFetchModelsForKey, aiLastFetchedKeySig]);

  const handleGenerateAi20Pages = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setIsGeneratingAi(true);
    try {
      const selectedModel = aiSession.model.trim() || activeAiSpec.defaultModel;
      const fallbackModels =
        aiSession.autoFallback && aiSession.availableModels.length > 0
          ? [
              ...aiSession.availableModels.filter((m) => m.recommended && m.id !== selectedModel).map((m) => m.id),
              ...aiSession.availableModels.filter((m) => !m.recommended && m.id !== selectedModel).map((m) => m.id),
            ].slice(0, 3)
          : undefined;

      const chartSummary = buildCompactChartSummaryForAi(horoscope);
      const res = await fetch('/api/ai-interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: aiSession.provider,
          model: selectedModel,
          fallbackModels,
          apiKey: aiSession.apiKey.trim() || undefined,
          customEndpoint: aiSession.provider === 'custom' ? aiSession.customEndpoint.trim() : undefined,
          mode: 'report_20_pages',
          question: aiFocus.trim() || undefined,
          chartSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAiError(data.error || 'AI වාර්තාව ජනනය කිරීමට නොහැකි විය.');
        return;
      }
      const rawText = String(data.interpretation || data.text || '').trim();
      const parsed = parseAi20PageSections(rawText);
      if (parsed.matchedCount === 0) {
        if (rawText.length > 40) {
          setAiSections({ p20_blessing_summary: rawText, p9_personality: rawText.slice(0, 900) });
          setAiMeta({
            provider: String(data.provider || activeAiSpec.name),
            model: String(data.model || selectedModel),
            count: 2,
            fallbackNotice: data.fallbackNotice ? String(data.fallbackNotice) : undefined,
          });
          setShowAiOverlay(true);
          setStatusMessage({
            type: 'info',
            text: `AI විග්‍රහය ලැබුණි (පිටු 9 සහ 20 ට එක් කරන ලදී — ${data.model || selectedModel}).`,
          });
        } else {
          setAiError('AI සේවාවෙන් සම්පූර්ණ වාර්තාවක් නොලැබුණි. වෙනත් Flash මොඩලයක් තෝරා නැවත උත්සාහ කරන්න.');
        }
        return;
      }
      setAiSections(parsed.sections);
      setAiMeta({
        provider: String(data.provider || activeAiSpec.name),
        model: String(data.model || selectedModel),
        count: parsed.matchedCount,
        fallbackNotice: data.fallbackNotice ? String(data.fallbackNotice) : undefined,
      });
      setShowAiOverlay(true);
      setShowAiPanel(false);
      setStatusMessage({
        type: 'success',
        text: `AI පලාපල පිටු ${parsed.matchedCount} ක් සාර්ථකව පිටු 20 වාර්තාවට එක් කරන ලදී (${data.model || selectedModel})!`,
      });
      if (currentPage < 9) setCurrentPage(9);
    } catch {
      setAiError('සේවාදායකය හා සම්බන්ධ වීමට නොහැකි විය. අන්තර්ජාල සබඳතාව පරීක්ෂා කරන්න.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const {
    birth_details,
    lagna,
    chandra_lagna,
    planets,
    bhavas = [],
    panchanga,
    dasha,
    navamsa,
  } = horoscope || {};

  // Safely extract birth details with full fallbacks
  const bd = birth_details || ({} as any);
  const birthDateStr = String(bd.birth_date || bd.date || '1990-05-15');
  const birthTimeStr = String(bd.birth_time || bd.time || '10:30');
  const birthPlaceStr = String(bd.place_name || bd.place || bd.original_place || 'කොළඹ');
  const personName = String(bd.name || 'ජන්මියා');
  const personGender = String(bd.gender || 'male');

  const safeBirthDetails = {
    ...bd,
    name: personName,
    birth_date: birthDateStr,
    birth_time: birthTimeStr,
    place_name: birthPlaceStr,
    gender: personGender,
  };

  // Derive birth year safely
  const birthYearParts = birthDateStr.split('-');
  const birthYear = parseInt(birthYearParts[0] || '1990', 10) || 1990;
  const currentYear = 2026;
  const currentAge = Math.max(0, currentYear - birthYear);

  // Determine Sade Sati (ඒරාෂ්ටක)
  // Saturn in 12, 1, 2 from Moon = Chandra / Janma Erashtakaya
  // Saturn in 8 from Moon = Ashtama Erashtakaya
  // Saturn in 1, 8 from Lagna = Lagna / Lagna Ashtama Erashtakaya
  const moonRashi = chandra_lagna?.rashi || 4;
  const saturnRashi = planets?.Saturn?.rashi || 10;
  const lagnaRashi = lagna?.rashi || 1;
  const saturnFromMoon = (((saturnRashi - moonRashi) + 12) % 12) + 1;
  const saturnFromLagna = (((saturnRashi - lagnaRashi) + 12) % 12) + 1;

  let erashtakaStatus = 'වර්තමානයේ ප්‍රබල ඒරාෂ්ටක අපලයක් නැත.';
  let hasErashtaka = false;
  if ([12, 1, 2].includes(saturnFromMoon)) {
    erashtakaStatus = 'ලග්න/ජන්ම ඒරාෂ්ටක අපල කාලසීමාව (ශනි චන්ද්‍රයාට සමීපව ගමන් කරයි). ඉවසීම හා ධර්මානුකූල හැසිරීම අවශ්‍යයි.';
    hasErashtaka = true;
  } else if (saturnFromMoon === 8) {
    erashtakaStatus = 'අෂ්ටම ඒරාෂ්ටක අපල කාලසීමාව (ශනි 8 වැන්නේ ගමන් කරයි). හදිසි තීරණ හා සෞඛ්‍යය ගැන සැලකිලිමත් වන්න.';
    hasErashtaka = true;
  } else if (saturnFromLagna === 1) {
    erashtakaStatus = 'ලග්න ඒරාෂ්ටක තත්ත්වයකි. මානසික පීඩන අවම කර ගැනීමට බෝධි පූජා උපකාරී වේ.';
    hasErashtaka = true;
  }

  // Kuja Dosha
  let marsHouse = 1;
  if (planets?.Mars?.rashi && lagnaRashi) {
    marsHouse = (((planets.Mars.rashi - lagnaRashi) + 12) % 12) + 1;
  }
  const hasKujaDosha = [1, 2, 4, 7, 8, 12].includes(marsHouse);

  // Download Full 20-Page PDF
  const handleDownloadFullPdf = async () => {
    setShowDownloadMenu(false);
    setIsGeneratingPdf(true);
    setStatusMessage(null);
    cancelPdfRef.current = false;

    try {
      const pageIds = Array.from({ length: 20 }, (_, i) => `horoscope-page-${i + 1}`);
      const cleanName = personName.replace(/[^\w\u0D80-\u0DFF]/g, '_') || 'Horoscope';
      const filename = `${cleanName}_Horoscope_Report_20_Pages.pdf`;

      const completed = await generateMultiPagePdf(
        pageIds,
        filename,
        (current, total, message) => {
          setPdfProgress({ current, total, message });
        },
        () => cancelPdfRef.current
      );

      if (completed) {
        setStatusMessage({
          type: 'success',
          text: `පිටු 20 ක PDF වාර්තාව සාර්ථකව සකස් කර බාගත විය! (${filename})`,
        });
      } else {
        setStatusMessage({
          type: 'info',
          text: 'PDF සැකසීම ඔබ විසින් අවලංගු කරන ලදී.',
        });
      }
    } catch (err: any) {
      console.error('PDF generation error:', err);
      setStatusMessage({
        type: 'error',
        text: 'PDF සැකසීමේදී ගැටලුවක් මතු විය. කරුණාකර නැවත උත්සාහ කරන්න හෝ "නොබැඳි HTML වාර්තාව" බාගත කරගන්න.',
      });
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgress(null);
    }
  };

  // Download Current Page PDF
  const handleDownloadCurrentPagePdf = async () => {
    setShowDownloadMenu(false);
    setStatusMessage(null);
    try {
      const pageId = `horoscope-page-${currentPage}`;
      const cleanName = personName.replace(/[^\w\u0D80-\u0DFF]/g, '_') || 'Horoscope';
      const filename = `${cleanName}_Horoscope_Page_${currentPage.toString().padStart(2, '0')}.pdf`;
      setStatusMessage({
        type: 'info',
        text: `පිටුව ${currentPage} PDF ලෙස සකසමින් පවතී...`,
      });

      await generateSinglePagePdf(pageId, filename);
      setStatusMessage({
        type: 'success',
        text: `පිටුව ${currentPage} සාර්ථකව PDF ලෙස බාගත විය! (${filename})`,
      });
    } catch (err) {
      console.error('Single page PDF error:', err);
      setStatusMessage({
        type: 'error',
        text: 'වත්මන් පිටුව PDF ලෙස සුරැකීම අසාර්ථක විය.',
      });
    }
  };

  // Download Offline Standalone HTML
  const handleDownloadOfflineHtml = () => {
    setShowDownloadMenu(false);
    try {
      const pageElements = Array.from({ length: 20 }, (_, i) => document.getElementById(`horoscope-page-${i + 1}`));
      const cleanName = personName.replace(/[^\w\u0D80-\u0DFF]/g, '_') || 'Horoscope';
      const filename = `${cleanName}_Horoscope_Report_20_Pages.html`;

      const pagesHtml = pageElements
        .filter((el): el is HTMLElement => !!el)
        .map((el) => `<div class="print-page">${el.innerHTML}</div>`)
        .join('\n');

      downloadOfflineHtmlReport(personName, pagesHtml, filename);
      setStatusMessage({
        type: 'success',
        text: `නොබැඳි (Offline) වාර්තාව සාර්ථකව බාගත විය! (${filename})`,
      });
    } catch (err) {
      console.error('Offline HTML download error:', err);
      setStatusMessage({
        type: 'error',
        text: 'නොබැඳි වාර්තාව බාගත කිරීමේදී ගැටලුවක් මතු විය.',
      });
    }
  };

  // Browser Print Helper
  const handlePrint = () => {
    setShowDownloadMenu(false);
    try {
      window.print();
    } catch (e) {
      console.warn('window.print() error in iframe:', e);
      setStatusMessage({
        type: 'error',
        text: 'ඔබගේ බ්‍රවුසරයේ iframe ආරක්ෂණ සීමා නිසා සෘජු මුද්‍රණ කවුළුව විවෘත නොවීය. කරුණාකර "පිටු 20 ම PDF එක බාගත කරන්න" බොත්තම භාවිතා කරන්න.',
      });
    }
  };

  // Page titles list for table of contents
  const pageTitles = [
    '01. මුල් පිටුව සහ ජන්ම පත්‍ර සාරාංශය (Cover & Summary)',
    '02. රාශි සහ නවාංශක කේන්දර චක්‍ර (Rashi & Navamsa Charts)',
    '03. ග්‍රහ ස්ථාන සහ බල ප්‍රභේද (Planets & Dignities)',
    '04. ජන්ම පඤ්චාංග විග්‍රහය (Panchanga & Five Limbs)',
    '05. භාව 12 විග්‍රහය - 1 කොටස (Bhavas 1–4)',
    '06. භාව 12 විග්‍රහය - 2 කොටස (Bhavas 5–8)',
    '07. භාව 12 විග්‍රහය - 3 කොටස (Bhavas 9–12)',
    '08. ජන්ම කේන්දරයේ පිහිටි යෝග (Planetary Yogas)',
    '09. පෞරුෂය, චරිතය සහ මානසික ස්වභාවය (Mind & Nature)',
    '10. වෘත්තීය, රැකියා සහ අධ්‍යාපනය (Career & Education)',
    '11. ධන සම්පත්, දේපළ සහ මූල්‍ය ශක්තිය (Wealth & Property)',
    '12. විවාහය, මංගල දෝෂ සහ පවුල් ජීවිතය (Marriage & Dosha)',
    '13. ශරීර සෞඛ්‍යය සහ දීර්ඝායුෂ විග්‍රහය (Health & Vitality)',
    '14. වර්තමාන ජීවිත අවධිය සහ ග්‍රහ මාරු (Current Transits)',
    '15. ඉදිරියට පැමිණිය හැකි ගැටලු සහ අපල (Future Challenges)',
    '16. ඉදිරි වසර 10 ක පලාපල (2026 - 2028: වසර 1-3)',
    '17. ඉදිරි වසර 10 ක පලාපල (2029 - 2031: වසර 4-6)',
    '18. ඉදිරි වසර 10 ක පලාපල (2032 - 2035: වසර 7-10)',
    '19. අපල දුරු කර ගැනීමේ ශාන්ති කර්ම (Remedies & Rituals)',
    '20. සුභ සාධක, මැණික් සහ ආශිර්වාදය (Lucky Factors & Blessing)',
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/80 backdrop-blur-md flex flex-col items-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:inset-auto">
      {/* Control Bar (hidden during printing) */}
      <div className="w-full max-w-5xl bg-[#241c15] text-[#f7efe0] rounded-2xl p-3 sm:p-4 mb-4 shadow-xl border border-amber-800/40 flex flex-wrap items-center justify-between gap-3 no-print sticky top-2 z-50">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-bold text-sm sm:text-base text-amber-200">
              පිටු 20 ක පරිපූර්ණ ජන්ම පත්‍ර පලාපල වාර්තාව
            </h3>
            <p className="text-[11px] text-stone-400">
              ජන්මියා: <strong className="text-white">{personName}</strong> • ලග්නය:{' '}
              <strong className="text-amber-300">{lagna?.rashi_name_si || 'මේෂ'}</strong>
            </p>
          </div>
        </div>

        {/* View mode toggle & Page selector */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-stone-800 p-1 rounded-xl flex items-center text-xs">
            <button
              onClick={() => setViewMode('paginated')}
              className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                viewMode === 'paginated'
                  ? 'bg-amber-700 text-white font-bold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              පිටුවෙන් පිටුව
            </button>
            <button
              onClick={() => setViewMode('continuous')}
              className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                viewMode === 'continuous'
                  ? 'bg-amber-700 text-white font-bold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              සියලු පිටු 20
            </button>
          </div>

          {viewMode === 'paginated' && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 disabled:opacity-40 cursor-pointer"
                title="පෙර පිටුව"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                aria-label="පිටුව තෝරන්න"
                value={currentPage}
                onChange={(e) => setCurrentPage(parseInt(e.target.value, 10))}
                className="bg-stone-800 text-amber-300 font-bold text-xs rounded-lg px-2 py-1.5 border border-stone-700 outline-hidden cursor-pointer"
              >
                {pageTitles.map((t, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {t}
                  </option>
                ))}
              </select>

              <button
                disabled={currentPage >= 20}
                onClick={() => setCurrentPage((p) => Math.min(20, p + 1))}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 disabled:opacity-40 cursor-pointer"
                title="ඊළඟ පිටුව"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* AI 20-Page Predictions Toggle Button */}
          <button
            type="button"
            onClick={() => setShowAiPanel((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs shadow-md transition cursor-pointer border ${
              aiMeta
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-500/60'
                : 'bg-gradient-to-r from-indigo-600 to-purple-700 hover:from-indigo-500 hover:to-purple-600 text-white border-indigo-400/50'
            }`}
            title="AI මගින් පිටු 9–20 සඳහා පුද්ගලික පලාපල ජනනය කරන්න"
          >
            {isGeneratingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            )}
            <span>{aiMeta ? `AI යාවත්කාලීන (${aiMeta.count}/12)` : 'AI පලාපල ජනනය'}</span>
          </button>

          {/* PDF Download Dropdown & Action Buttons */}
          <div className="relative">
            <div className="flex items-center rounded-xl bg-gradient-to-r from-amber-600 to-amber-800 p-0.5 shadow-md">
              <button
                onClick={handleDownloadFullPdf}
                disabled={isGeneratingPdf}
                className="flex items-center gap-1.5 px-3 py-1.5 text-white font-bold text-xs hover:bg-amber-700/50 rounded-l-lg transition cursor-pointer disabled:opacity-50"
                title="සම්පූර්ණ පිටු 20 PDF එක සෘජුවම බාගත කරන්න"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-amber-200" />
                )}
                <span>පිටු 20 ම PDF බාගත</span>
              </button>
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                className="px-1.5 py-1.5 text-amber-200 hover:text-white hover:bg-amber-700/50 rounded-r-lg border-l border-amber-500/40 transition cursor-pointer"
                title="තවත් PDF / මුද්‍රණ විකල්ප"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Dropdown Menu */}
            {showDownloadMenu && (
              <div
                className="absolute right-0 mt-2 w-64 bg-stone-900 border border-amber-800/60 rounded-xl shadow-2xl py-1.5 z-50 text-xs text-stone-200 space-y-1"
                onMouseLeave={() => setShowDownloadMenu(false)}
              >
                <div className="px-3 py-1 text-[10px] text-amber-400/80 font-bold uppercase tracking-wider border-b border-stone-800">
                  PDF &amp; මුද්‍රණ විකල්ප
                </div>
                <button
                  onClick={handleDownloadFullPdf}
                  className="w-full text-left px-3 py-2 hover:bg-amber-950/80 hover:text-amber-200 flex items-center gap-2 cursor-pointer transition"
                >
                  <Download className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">සම්පූර්ණ පිටු 20 PDF එක</div>
                    <div className="text-[10px] text-stone-400">සියලු පිටු ඇතුළත් සම්පූර්ණ PDF ගොනුව</div>
                  </div>
                </button>
                <button
                  onClick={handleDownloadCurrentPagePdf}
                  className="w-full text-left px-3 py-2 hover:bg-amber-950/80 hover:text-amber-200 flex items-center gap-2 cursor-pointer transition"
                >
                  <FileText className="w-4 h-4 text-amber-300 shrink-0" />
                  <div>
                    <div className="font-bold text-white">වත්මන් පිටුව (පිටුව {currentPage}) PDF</div>
                    <div className="text-[10px] text-stone-400">ක්ෂණික තනි පිටු බාගත කිරීම</div>
                  </div>
                </button>
                <button
                  onClick={handleDownloadOfflineHtml}
                  className="w-full text-left px-3 py-2 hover:bg-amber-950/80 hover:text-amber-200 flex items-center gap-2 cursor-pointer transition border-t border-stone-800"
                >
                  <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">නොබැඳි HTML වාර්තාව (.html)</div>
                    <div className="text-[10px] text-stone-400">අන්තර්ජාලය නැතිව ඕනෑම තැනක විවෘත කළ හැක</div>
                  </div>
                </button>
                <button
                  onClick={handlePrint}
                  className="w-full text-left px-3 py-2 hover:bg-amber-950/80 hover:text-amber-200 flex items-center gap-2 cursor-pointer transition border-t border-stone-800"
                >
                  <Printer className="w-4 h-4 text-stone-300 shrink-0" />
                  <div>
                    <div className="font-bold text-white">බ්‍රවුසරයෙන් මුද්‍රණය</div>
                    <div className="text-[10px] text-stone-400">පද්ධති මුද්‍රණ සංවාද කවුළුව විවෘත කරන්න</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white cursor-pointer ml-1"
            title="වසන්න"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Collapsible AI 20-Page Generator Panel (no-print) */}
      {showAiPanel && (
        <form
          onSubmit={handleGenerateAi20Pages}
          className="w-full max-w-5xl bg-[#2a2018] text-[#f7efe0] rounded-2xl p-4 mb-3 shadow-xl border border-amber-600/50 space-y-3 no-print text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-800/40">
            <div className="flex items-center gap-2 font-bold text-amber-200 text-sm">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>AI මගින් පිටු 20 වාර්තාවේ පලාපල (Pages 9–20) ජනනය කරන්න</span>
            </div>
            <div className="flex items-center gap-2">
              {aiMeta && (
                <button
                  type="button"
                  onClick={() => setShowAiOverlay((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-200 border border-stone-600 cursor-pointer"
                >
                  {showAiOverlay ? 'AI පලාපල සඟවන්න' : 'AI පලාපල පෙන්වන්න'}
                </button>
              )}
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                API යතුර RAM හි පමණි
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-amber-200 mb-1">1. AI වේදිකාව</label>
              <select
                value={aiSession.provider}
                onChange={(e) => aiSession.setProvider(e.target.value as AIProviderId)}
                className="w-full px-2.5 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 outline-hidden"
              >
                {AI_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                2. {activeAiSpec.name} API යතුර
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={aiSession.apiKey}
                  onChange={(e) => aiSession.setApiKey(e.target.value)}
                  placeholder={activeAiSpec.keyPlaceholder}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 font-mono outline-hidden"
                />
                <button
                  type="button"
                  disabled={aiSession.isLoadingModels || !aiSession.apiKey.trim()}
                  onClick={() => aiSession.fetchModelsForKey(aiSession.provider, aiSession.apiKey, aiSession.customEndpoint)}
                  className="p-2 rounded-xl bg-amber-900 hover:bg-amber-800 text-amber-100 cursor-pointer disabled:opacity-40"
                  title="මොඩල් ලැයිස්තුව ගන්න"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${aiSession.isLoadingModels ? 'animate-spin' : ''}`} />
                </button>
                {aiSession.apiKey && (
                  <button
                    type="button"
                    onClick={() => aiSession.clearKey()}
                    className="p-2 rounded-xl bg-stone-800 hover:bg-rose-900 text-stone-300 cursor-pointer"
                    title="API යතුර මකන්න"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                3. මොඩලය {aiSession.availableModels.length > 0 ? `(${aiSession.availableModels.length} හමුවිය)` : ''}
              </label>
              {aiSession.availableModels.length > 0 ? (
                <select
                  value={aiSession.model}
                  onChange={(e) => aiSession.setModel(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-stone-900 border border-amber-500/60 text-amber-100 font-mono outline-hidden"
                >
                  {aiSession.availableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.recommended ? '⭐ ' : ''}
                      {m.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={aiSession.model}
                  onChange={(e) => aiSession.setModel(e.target.value)}
                  placeholder={activeAiSpec.defaultModel}
                  className="w-full px-2.5 py-2 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 font-mono outline-hidden"
                />
              )}
            </div>
          </div>

          {aiSession.provider === 'custom' && (
            <input
              type="url"
              required
              value={aiSession.customEndpoint}
              onChange={(e) => aiSession.setCustomEndpoint(e.target.value)}
              placeholder="https://api.mistral.ai/v1/chat/completions"
              className="w-full px-3 py-1.5 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 font-mono outline-hidden"
            />
          )}

          {aiSession.modelStatus && (
            <div className={`text-[11px] ${aiSession.modelStatus.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {aiSession.modelStatus.msg}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <input
              type="text"
              value={aiFocus}
              onChange={(e) => setAiFocus(e.target.value)}
              placeholder="විශේෂ අවධානය (Optional): උදා. වෘත්තීය වෙනසක්, විදේශ ගමන්, විවාහය..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 outline-hidden"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] text-stone-300 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={aiSession.autoFallback}
                onChange={(e) => aiSession.setAutoFallback(e.target.checked)}
              />
              <span>503/429 ස්වයංක්‍රීය මාරු වීම</span>
            </label>
            <button
              type="submit"
              disabled={isGeneratingAi}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-amber-950 font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isGeneratingAi ? 'පිටු 9–20 සකසමින් පවතී...' : 'පිටු 20 AI වාර්තාව ජනනය කරන්න'}</span>
            </button>
          </div>

          {aiError && (
            <div className="p-2.5 rounded-xl bg-rose-950/90 border border-rose-700 text-rose-100 text-[11px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}
        </form>
      )}

      {/* Active AI Report Status Strip (no-print) */}
      {aiMeta && !showAiPanel && (
        <div className="w-full max-w-5xl mb-3 px-3.5 py-2 rounded-xl bg-indigo-950/90 border border-indigo-500/40 text-indigo-100 text-[11px] flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              <strong>AI පලාපල සක්‍රීයයි:</strong> {aiMeta.provider} • <span className="font-mono">{aiMeta.model}</span> • පිටු {aiMeta.count}/12
            </span>
            {aiMeta.fallbackNotice && <span className="text-amber-300">({aiMeta.fallbackNotice})</span>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAiOverlay((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
            >
              {showAiOverlay ? 'AI සඟවා මුල් පිටු බලන්න' : 'AI පලාපල පෙන්වන්න'}
            </button>
            <button
              type="button"
              onClick={() => setShowAiPanel(true)}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
            >
              නැවත ජනනය කරන්න
            </button>
          </div>
        </div>
      )}

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`w-full max-w-5xl mb-3 p-3 rounded-xl flex items-center justify-between text-xs font-medium shadow-md transition no-print ${
            statusMessage.type === 'success'
              ? 'bg-emerald-900/90 text-emerald-100 border border-emerald-700'
              : statusMessage.type === 'error'
              ? 'bg-red-900/90 text-red-100 border border-red-700'
              : 'bg-amber-900/90 text-amber-100 border border-amber-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : statusMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
            ) : (
              <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-white/70 hover:text-white ml-2 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* PDF Generation Progress Modal Overlay */}
      {isGeneratingPdf && pdfProgress && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1f1914] text-[#f7efe0] border border-amber-700/60 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/20 rounded-xl text-amber-400">
                  <Download className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-amber-200">
                    පිටු 20 ක PDF වාර්තාව සකසමින් පවතී...
                  </h4>
                  <p className="text-[11px] text-stone-400">
                    උසස් තත්ත්වයේ (High-Resolution) පිටු එක්රැස් කෙරේ
                  </p>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-amber-300 font-medium">{pdfProgress.message}</span>
                <span className="font-mono font-bold text-amber-400">
                  {Math.round((pdfProgress.current / pdfProgress.total) * 100)}%
                </span>
              </div>
              <div className="w-full bg-stone-800 rounded-full h-3 overflow-hidden p-0.5 border border-stone-700">
                <div
                  className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(5, (pdfProgress.current / pdfProgress.total) * 100)}%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-stone-400 text-center pt-1">
                පිටුව {pdfProgress.current} / {pdfProgress.total} සම්පූර්ණයි • කරුණාකර කවුළුව වසා නොදමන්න
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  cancelPdfRef.current = true;
                  setIsGeneratingPdf(false);
                  setPdfProgress(null);
                }}
                className="px-4 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white text-xs font-semibold cursor-pointer border border-stone-700 transition"
              >
                අවලංගු කරන්න
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Report Document (A4 Container) */}
      <div className="w-full overflow-x-auto flex flex-col items-center py-2 px-1">
        <div id="pages-container" className="w-[210mm] min-w-[210mm] max-w-[210mm] space-y-6 print:space-y-0 print:w-full print:max-w-none relative flex flex-col items-center">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((pageNum) => {
            const isVisible = isGeneratingPdf || viewMode === 'continuous' || pageNum === currentPage;
            return (
              <ReportPageSheet
                key={pageNum}
                id={`horoscope-page-${pageNum}`}
                pageNum={pageNum}
                horoscope={horoscope}
                birthYear={birthYear}
                currentYear={currentYear}
                currentAge={currentAge}
                hasErashtaka={hasErashtaka}
                erashtakaStatus={erashtakaStatus}
                hasKujaDosha={hasKujaDosha}
                marsHouse={marsHouse}
                aiSectionText={(() => {
                  if (!showAiOverlay || !aiSections) return undefined;
                  const pageAiMeta = AI_20_PAGE_KEYS.find((k) => k.page === pageNum);
                  return pageAiMeta ? aiSections[pageAiMeta.key] : undefined;
                })()}
                aiModelLabel={aiMeta?.model}
                style={
                  isVisible
                    ? undefined
                    : {
                        position: 'fixed',
                        left: '-9999px',
                        top: 0,
                        width: '210mm',
                        minWidth: '210mm',
                        maxWidth: '210mm',
                        height: '297mm',
                        minHeight: '297mm',
                        maxHeight: '297mm',
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                        opacity: 1,
                        pointerEvents: 'none',
                        zIndex: -1,
                      }
                }
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Reusable Page Component
interface PageSheetProps {
  id?: string;
  style?: React.CSSProperties;
  className?: string;
  pageNum: number;
  horoscope: FullHoroscope;
  birthYear: number;
  currentYear: number;
  currentAge: number;
  hasErashtaka: boolean;
  erashtakaStatus: string;
  hasKujaDosha: boolean;
  marsHouse: number;
  aiSectionText?: string;
  aiModelLabel?: string;
}

const ReportPageSheet: React.FC<PageSheetProps> = ({
  id,
  style,
  className,
  pageNum,
  horoscope,
  birthYear,
  currentYear,
  currentAge,
  hasErashtaka,
  erashtakaStatus,
  hasKujaDosha,
  marsHouse,
  aiSectionText,
  aiModelLabel,
}) => {
  const { birth_details, lagna, chandra_lagna, planets, bhavas = [], panchanga, dasha, navamsa } = horoscope || {};
  const bd = birth_details || ({} as any);
  const safeBirthDetails = {
    ...bd,
    name: String(bd.name || 'ජන්මියා'),
    birth_date: String(bd.birth_date || bd.date || '1990-05-15'),
    birth_time: String(bd.birth_time || bd.time || '10:30'),
    place_name: String(bd.place_name || bd.place || bd.original_place || 'කොළඹ'),
    gender: String(bd.gender || 'male'),
  };

  return (
    <div
      id={id || `horoscope-page-${pageNum}`}
      style={style}
      className={`bg-[#fffefb] text-stone-900 border-2 border-amber-900/30 rounded-2xl shadow-2xl p-6 sm:p-10 min-h-[297mm] flex flex-col justify-between relative print:shadow-none print:border-none print:rounded-none print:p-8 print:break-after-page print:min-h-screen ${className || ''}`}
    >
      {/* Ornamental Frame Border */}
      <div className="absolute inset-2 sm:inset-3 border border-amber-900/20 rounded-xl pointer-events-none print:inset-0 print:border print:border-amber-900/40" />

      {/* Header */}
      <div className="relative pb-3 border-b-2 border-amber-900/20 flex items-center justify-between text-xs text-stone-600">
        <div className="flex items-center gap-2">
          <span className="text-amber-800 text-sm font-bold">🔮 ශ්‍රී ලාංකික ජ්‍යෝතිෂ්‍ය මණ්ඩලය</span>
          <span>•</span>
          <span className="font-semibold text-stone-800">ජන්මියා: {safeBirthDetails.name}</span>
        </div>
        <div className="text-[11px] text-amber-900 font-mono font-bold">
          පිටුව {pageNum.toString().padStart(2, '0')} / 20
        </div>
      </div>

      {/* Page Body Content */}
      <div className="relative py-4 flex-1">
        {aiSectionText && pageNum >= 9 && pageNum <= 20 && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-50/90 border border-amber-400/80 text-stone-900 space-y-1.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-amber-900 pb-1 border-b border-amber-300/60">
              <span>✨ AI ගණනය-පදනම් විග්‍රහය (AI-Generated Chart Reading)</span>
              {aiModelLabel && <span className="font-mono opacity-80">{aiModelLabel}</span>}
            </div>
            <div className="text-[11px] leading-relaxed text-stone-800 space-y-1">
              {aiSectionText
                .split(/\n{2,}/)
                .map((para) => para.trim())
                .filter(Boolean)
                .map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
            </div>
          </div>
        )}
        {pageNum === 1 && (
          <Page01Cover
            birth_details={safeBirthDetails}
            lagna={lagna}
            chandra_lagna={chandra_lagna}
            panchanga={panchanga}
            currentAge={currentAge}
          />
        )}
        {pageNum === 2 && (
          <Page02Charts
            horoscope={horoscope}
            lagna={lagna}
            navamsa={navamsa}
          />
        )}
        {pageNum === 3 && (
          <Page03Planets
            planets={planets}
            navamsaPlanets={navamsa?.planets}
          />
        )}
        {pageNum === 4 && (
          <Page04Panchanga
            panchanga={panchanga}
            chandra_lagna={chandra_lagna}
          />
        )}
        {pageNum === 5 && (
          <Page05Bhavas1To4
            bhavas={bhavas}
            lagna={lagna}
          />
        )}
        {pageNum === 6 && (
          <Page06Bhavas5To8
            bhavas={bhavas}
            lagna={lagna}
          />
        )}
        {pageNum === 7 && (
          <Page07Bhavas9To12
            bhavas={bhavas}
            lagna={lagna}
          />
        )}
        {pageNum === 8 && (
          <Page08Yogas
            lagna={lagna}
            planets={planets}
          />
        )}
        {pageNum === 9 && (
          <Page09MindPersonality
            lagna={lagna}
            chandra_lagna={chandra_lagna}
            planets={planets}
          />
        )}
        {pageNum === 10 && (
          <Page10CareerEducation
            lagna={lagna}
            bhavas={bhavas}
            planets={planets}
          />
        )}
        {pageNum === 11 && (
          <Page11WealthProperty
            lagna={lagna}
            bhavas={bhavas}
            planets={planets}
          />
        )}
        {pageNum === 12 && (
          <Page12MarriageFamily
            lagna={lagna}
            bhavas={bhavas}
            planets={planets}
            hasKujaDosha={hasKujaDosha}
            marsHouse={marsHouse}
          />
        )}
        {pageNum === 13 && (
          <Page13HealthVitality
            lagna={lagna}
            bhavas={bhavas}
            planets={planets}
          />
        )}
        {pageNum === 14 && (
          <Page14CurrentSituation
            dasha={dasha}
            hasErashtaka={hasErashtaka}
            erashtakaStatus={erashtakaStatus}
            planets={planets}
            lagna={lagna}
          />
        )}
        {pageNum === 15 && (
          <Page15FutureChallenges
            hasErashtaka={hasErashtaka}
            hasKujaDosha={hasKujaDosha}
            dasha={dasha}
            planets={planets}
          />
        )}
        {pageNum === 16 && (
          <Page16Forecast2026_2028
            birthYear={birthYear}
            dasha={dasha}
            lagna={lagna}
          />
        )}
        {pageNum === 17 && (
          <Page17Forecast2029_2031
            birthYear={birthYear}
            dasha={dasha}
            lagna={lagna}
          />
        )}
        {pageNum === 18 && (
          <Page18Forecast2032_2035
            birthYear={birthYear}
            dasha={dasha}
            lagna={lagna}
          />
        )}
        {pageNum === 19 && (
          <Page19RemediesRituals
            lagna={lagna}
            hasErashtaka={hasErashtaka}
            hasKujaDosha={hasKujaDosha}
          />
        )}
        {pageNum === 20 && (
          <Page20LuckyFactorsBlessing
            lagna={lagna}
            chandra_lagna={chandra_lagna}
            birth_details={safeBirthDetails}
          />
        )}
      </div>

      {/* Footer */}
      <div className="relative pt-3 border-t border-amber-900/20 flex flex-col sm:flex-row items-center justify-between text-[10px] text-stone-500 gap-2">
        <div>
          නිරයන ලහිරි අයනාංශය (Lahiri Ayanamsa{' '}
          {typeof horoscope?.metadata?.ayanamsa_value === 'number'
            ? `${Math.floor(horoscope.metadata.ayanamsa_value)}° ${Math.floor((horoscope.metadata.ayanamsa_value % 1) * 60)}'`
            : 'Chitrapaksha'}
          ) • {horoscope?.metadata?.house_system_si || 'ශ්‍රීපති භාව පද්ධතිය'} • නක්ෂත්‍ර පදනම
        </div>
        <div className="font-semibold text-amber-900">
          සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය උපදේශන වාර්තාව
        </div>
      </div>
    </div>
  );
};

// ==========================================
// INDIVIDUAL DETAILED PAGES (1 to 20)
// ==========================================

// Page 1: Cover & Summary
function Page01Cover({ birth_details, lagna, chandra_lagna, panchanga, currentAge }: any) {
  return (
    <div className="space-y-6 text-center py-2">
      <div className="space-y-1">
        <div className="text-amber-800 text-xs font-bold tracking-widest uppercase">
          නමෝ තස්ස භගවතෝ අරහතෝ සම්මා සම්බුද්ධස්ස
        </div>
        <div className="text-amber-900 text-lg font-bold">
          ❖ ස්වස්ති සිද්ධම් ❖
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-amber-950 mt-2">
          පරිපූර්ණ ජන්ම පත්‍ර පලාපල මහා වාර්තාව
        </h1>
        <p className="text-xs text-stone-600 italic">
          ශ්‍රී ලාංකික සම්ප්‍රදායික ඍෂි වරෝක්ත ජ්‍යෝතිෂ්‍ය න්‍යාය හා නූතන ගණිතමය අයනාංශ පදනම්ව සකසන ලදී
        </p>
      </div>

      {/* Seal & Insignia */}
      <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-amber-700 via-amber-800 to-amber-950 text-amber-200 flex items-center justify-center text-3xl shadow-lg ring-4 ring-amber-300/40">
        ☸
      </div>

      {/* Birth Particulars Box */}
      <div className="max-w-xl mx-auto bg-amber-50/70 border-2 border-amber-900/30 rounded-2xl p-4 sm:p-5 text-left text-xs sm:text-sm space-y-2.5">
        <div className="text-center font-bold text-amber-950 text-sm pb-2 border-b border-amber-900/20">
          ජන්මියාගේ මූලික තොරතුරු (Birth Particulars)
        </div>

        <div className="grid grid-cols-2 gap-y-2 gap-x-4">
          <div>
            <span className="text-stone-500 text-xs block">ජන්මියාගේ නම:</span>
            <span className="font-bold text-stone-900">{birth_details?.name || 'ජන්මියා'}</span>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">ස්ත්‍රී / පුරුෂ භාවය:</span>
            <span className="font-semibold text-stone-800">{birth_details?.gender === 'female' ? 'ස්ත්‍රී' : 'පුරුෂ'}</span>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">උපන් දිනය:</span>
            <span className="font-bold text-stone-900">{birth_details?.birth_date || birth_details?.date || '1990-05-15'}</span>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">උපන් වේලාව:</span>
            <span className="font-bold text-stone-900">{birth_details?.birth_time || birth_details?.time || '10:30'}</span>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">උපන් ස්ථානය (Place):</span>
            <span className="font-semibold text-stone-800">
              {birth_details?.place_name || birth_details?.place || 'කොළඹ'}
              {birth_details?.country && birth_details.country !== 'Sri Lanka' ? `, ${birth_details.country}` : ', ශ්‍රී ලංකාව'}
            </span>
          </div>
          <div>
            <span className="text-stone-500 text-xs block">කාල කලාපය (Timezone):</span>
            <span className="font-bold text-sky-900">
              {birth_details?.timezone_label ||
                (typeof birth_details?.timezone_offset === 'number'
                  ? `UTC${birth_details.timezone_offset >= 0 ? '+' : ''}${birth_details.timezone_offset}`
                  : 'UTC+05:30 (Sri Lanka)')}
            </span>
            {birth_details?.latitude !== undefined && birth_details?.longitude !== undefined && (
              <span className="text-[10px] text-stone-400 block font-mono">
                {Math.abs(birth_details.latitude).toFixed(2)}°{birth_details.latitude >= 0 ? 'N' : 'S'},{' '}
                {Math.abs(birth_details.longitude).toFixed(2)}°{birth_details.longitude >= 0 ? 'E' : 'W'}
              </span>
            )}
          </div>
          <div className="col-span-2">
            <span className="text-stone-500 text-xs block">වර්තමාන වයස (Current Age):</span>
            <span className="font-bold text-amber-900">{currentAge || 36} වසරයි</span>
          </div>
        </div>

        <div className="pt-2 border-t border-amber-900/20 grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 bg-white rounded-lg border border-amber-200">
            <span className="text-amber-800 font-bold block">උපන් ලග්නය:</span>
            <span className="font-extrabold text-base text-stone-900">{lagna?.rashi_name_si || 'මේෂ'} ({lagna?.rashi_name_en || 'Aries'})</span>
            <span className="text-[11px] text-stone-500 block">නැකත: {lagna?.nakshatra_name_si || 'අස්විද'} - පාදය {lagna?.pada || 1}</span>
          </div>
          <div className="p-2 bg-white rounded-lg border border-amber-200">
            <span className="text-indigo-800 font-bold block">චන්ද්‍ර ලග්නය:</span>
            <span className="font-extrabold text-base text-stone-900">{chandra_lagna?.rashi_name_si || 'කටක'} ({chandra_lagna?.rashi_name_en || 'Cancer'})</span>
            <span className="text-[11px] text-stone-500 block">ජන්ම නැකත: {chandra_lagna?.nakshatra_name_si || 'පුෂ'} - පාදය {chandra_lagna?.pada || 1}</span>
          </div>
        </div>
      </div>

      <div className="text-xs text-stone-600 max-w-lg mx-auto leading-relaxed">
        මෙම වාර්තාව මඟින් ඔබේ කේන්දරයේ පිහිටි සියලුම භාව 12, ග්‍රහ බල, රාජ යෝග, වර්තමාන ග්‍රහ මාරු (Transits), ඒරාෂ්ටක තත්ත්වයන් සහ ඉදිරි වසර 10 ක (2026–2035) අනාගත පලාපල සවිස්තරාත්මකව ඉදිරිපත් කෙරේ. තවද ජීවිතයට එල්ල විය හැකි බාධක හා අපල දුරු කර ගැනීමට අවශ්‍ය සියලුම ශාන්ති කර්ම හා සෙත් කවි මෙහි අන්තර්ගතයි.
      </div>
    </div>
  );
}

// Page 2: Rashi & Navamsa Charts
function Page02Charts({ horoscope, lagna, navamsa }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          02. රාශි කේන්දරය සහ නවාංශක (D9) චක්‍රය
        </h2>
        <p className="text-xs text-stone-600">
          සාම්ප්‍රදායික ශ්‍රී ලාංකික මධ්‍යම කොටුව සහිත කේන්දර සටහන
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 justify-items-center py-2">
        <ChartTraditional
          title="රාශි කේන්දරය (Rashi Chart)"
          chartPositions={horoscope.chart_positions}
          planets={horoscope.planets}
          lagnaRashi={lagna.rashi}
          centerLabel={lagna.rashi_name_si}
          isNavamsa={false}
        />
        <ChartTraditional
          title="නවාංශක කේන්දරය (Navamsa D9 Chart)"
          chartPositions={navamsa?.chart_positions || {}}
          planets={navamsa?.planets}
          lagnaRashi={navamsa?.lagna?.rashi || 5}
          centerLabel={navamsa?.lagna?.rashi_name_si || 'සිංහ'}
          isNavamsa={true}
        />
      </div>

      <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 text-xs space-y-1.5 text-stone-800 leading-relaxed">
        <strong className="text-amber-900 block font-bold">චක්‍ර දෙක කියවීමේ මූලධර්මය:</strong>
        <p>
          • <strong>රාශි කේන්දරය (Rashi Chart):</strong> ජන්මියාගේ භෞතික ශරීරය, බාහිර ජීවිතය, පවුල් පසුබිම, ධන සම්පත් සහ සමාජ තත්ත්වය ප්‍රකාශ කරයි.
        </p>
        <p>
          • <strong>නවාංශක කේන්දරය (D9 Navamsa Chart):</strong> රාශි චක්‍රයේ ශක්තිය අභ්‍යන්තරව තහවුරු කරන ප්‍රධානතම සූක්ෂ්ම චක්‍රයයි. විශේෂයෙන් විවාහය, සහකරුගේ ස්වභාවය, භාග්‍යය සහ ජීවිතයේ දෙවන භාගයේ ඵල තීරණය කිරීමට නවාංශකය අනිවාර්යයෙන් විග්‍රහ කළ යුතුය.
        </p>
      </div>
    </div>
  );
}

// Page 3: Planetary Positions Table
function Page03Planets({ planets, navamsaPlanets }: any) {
  const pKeys = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          03. ග්‍රහ පිහිටීම්, අංශක සහ බල ප්‍රභේද
        </h2>
        <p className="text-xs text-stone-600">
          නවග්‍රහයින්ගේ සත්‍ය නිරයන ලහිරි අංශක, නක්ෂත්‍ර පාද සහ තත්ත්වයන්
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border border-amber-900/20 rounded-xl overflow-hidden">
          <thead className="bg-[#f7efe0] text-amber-950 font-bold">
            <tr>
              <th className="p-2 border-b border-amber-900/10">ග්‍රහයා</th>
              <th className="p-2 border-b border-amber-900/10">රාශිය</th>
              <th className="p-2 border-b border-amber-900/10">නවාංශය</th>
              <th className="p-2 border-b border-amber-900/10">නැකත</th>
              <th className="p-2 border-b border-amber-900/10 text-center">පාදය</th>
              <th className="p-2 border-b border-amber-900/10">අංශකය</th>
              <th className="p-2 border-b border-amber-900/10 text-center">ග්‍රහ තත්ත්වය</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-900/10 bg-white">
            {pKeys.map((k) => {
              const p = planets?.[k];
              if (!p) return null;
              const nav = navamsaPlanets?.[k];
              return (
                <tr key={k} className="hover:bg-amber-50/40">
                  <td className="p-2 font-bold text-stone-900 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-900 text-center font-bold text-[11px] leading-5">
                      {p.short_si || p.name_si?.[0]}
                    </span>
                    <span>{p.name_si}</span>
                  </td>
                  <td className="p-2 font-medium">{p.rashi_name_si}</td>
                  <td className="p-2">{nav?.rashi_name_si || p.rashi_name_si}</td>
                  <td className="p-2">{p.nakshatra_name_si}</td>
                  <td className="p-2 text-center font-bold text-amber-900">{p.pada}</td>
                  <td className="p-2 font-mono text-stone-600">
                    {typeof p.degree_in_rashi === 'number' ? formatDMS(p.degree_in_rashi) : '-'}
                  </td>
                  <td className="p-2 text-center">
                    {p.retrograde && <span className="text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded font-bold mr-1">වක්‍ර</span>}
                    {p.is_exalted && <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">උච්ච</span>}
                    {p.is_debilitated && <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold">නීච</span>}
                    {p.is_own_sign && <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">ස්වක්ෂේත්‍ර</span>}
                    {!p.is_exalted && !p.is_debilitated && !p.is_own_sign && <span className="text-stone-500 text-[11px]">සාමාන්‍ය</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60 text-xs space-y-1 text-stone-700">
        <strong className="text-amber-900 font-bold block">ග්‍රහ බල සාරාංශය:</strong>
        <p>
          කේන්දරයක ග්‍රහයින්ගේ ශක්තිය තීරණය වන්නේ ඔවුන් රැඳී සිටින රාශිය, නවාංශකය, මිත්‍ර/ශත්‍රූ සම්බන්ධතා සහ වක්‍ර ගමන් මඟිනි. උච්ච හා ස්වක්ෂේත්‍ර ග්‍රහයින් තම දශා කාල වලදී ඉහළ ශුභ ඵල උදාකරයි.
        </p>
      </div>
    </div>
  );
}

// Page 4: Panchanga Analysis
function Page04Panchanga({ panchanga, chandra_lagna }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          04. ජන්ම පඤ්චාංග විග්‍රහය සහ ජීවන ශක්තිය
        </h2>
        <p className="text-xs text-stone-600">
          තිථි, නක්ෂත්‍ර, යෝග, කරණ හා වාර යන පංච අංගයන්ගේ ගැඹුරු බලපෑම
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/60 space-y-1">
          <span className="font-bold text-amber-900 text-sm block">1. තිථිය (Tithi): {panchanga?.tithi?.name_si}</span>
          <span className="text-stone-600 block">පක්ෂය: {panchanga?.tithi?.paksha_si || 'පුර / අව පක්ෂය'}</span>
          <p className="text-stone-700 leading-relaxed pt-1 border-t border-amber-200/60">
            තිථිය මඟින් ජන්මියාගේ මානසික සංවේදීතාව සහ සමාජ සබඳතා පාලනය වේ. මෙම තිථිය සර්ව කාර්ය සාධනය සඳහා හිතකර පසුබිමක් සලසයි.
          </p>
        </div>

        <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/60 space-y-1">
          <span className="font-bold text-indigo-900 text-sm block">2. නක්ෂත්‍රය (Nakshatra): {chandra_lagna.nakshatra_name_si}</span>
          <span className="text-stone-600 block">පාදය: {chandra_lagna.pada} • අධිපති: {chandra_lagna.lord_si || 'සූර්ය'}</span>
          <p className="text-stone-700 leading-relaxed pt-1 border-t border-indigo-200/60">
            ජන්ම නැකත පුද්ගලයාගේ මූලික සහජ කුසලතා, කථන විලාසය හා ජීවිතයේ ආරම්භක විමශෝත්තරී දශාව තීරණය කරන මූලික මිනුම් දණ්ඩයි.
          </p>
        </div>

        <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-1">
          <span className="font-bold text-emerald-900 text-sm block">3. යෝගය (Yoga): {panchanga?.yoga?.name_si}</span>
          <span className="text-stone-600 block">ස්වභාවය: {panchanga?.yoga?.nature_si || 'ශුභ'}</span>
          <p className="text-stone-700 leading-relaxed pt-1 border-t border-emerald-200/60">
            රවි සහ චන්ද්‍රයා අතර කෝණික එකතුවෙන් ජනනය වන යෝගය ජන්මියාගේ වාසනාව හා බාහිර ලෝකය සමඟ ගැළපීම තහවුරු කරයි.
          </p>
        </div>

        <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/60 space-y-1">
          <span className="font-bold text-rose-900 text-sm block">4. කරණය (Karana): {panchanga?.karana?.name_si}</span>
          <span className="text-stone-600 block">වර්ගය: {panchanga?.karana?.type_si || 'චර'}</span>
          <p className="text-stone-700 leading-relaxed pt-1 border-t border-rose-200/60">
            කරණය මඟින් එදිනෙදා කාර්යයන් සාර්ථකව අවසන් කිරීමේ ක්‍රියාශීලී උත්සාහය සහ නොපසුබට උත්සාහය පාලනය කෙරේ.
          </p>
        </div>
      </div>

      <div className="p-3 bg-amber-100/60 rounded-xl border border-amber-300 text-xs">
        <strong className="text-amber-950 block font-bold mb-1">5. වාරය (Vara): {panchanga?.vara?.name_si}</strong>
        <p className="text-stone-800">
          දින අධිපති ග්‍රහයා වන්නේ {panchanga?.vara?.lord_si} ග්‍රහයායි. මෙම ග්‍රහයා ජන්මියාගේ ශරීරයේ අභ්‍යන්තර ජීව ශක්තිය සහ සෞඛ්‍යමය ශක්තිය කෙරෙහි ඍජු බලපෑමක් පවත්වයි.
        </p>
      </div>
    </div>
  );
}

// Page 5: Bhavas 1 - 4
function Page05Bhavas1To4({ bhavas, lagna }: any) {
  const bSlice = bhavas.slice(0, 4);
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          05. භාව 12 සම්පූර්ණ විග්‍රහය — 1 වන කොටස (1 සිට 4 දක්වා)
        </h2>
        <p className="text-xs text-stone-600">
          තනු (ලග්නය), ධන, සහෝදර සහ බන්ධු භාවයන්ගේ සවිස්තර පලාපල
        </p>
      </div>

      <div className="space-y-3">
        {bSlice.map((b: any) => (
          <div key={b.bhava} className="p-3.5 bg-white rounded-xl border border-stone-200 text-xs space-y-1.5 shadow-2xs">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <span className="font-bold text-amber-900 text-sm">
                {b.bhava} වන භාවය: {b.bhava_name_si}
              </span>
              <span className="font-semibold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                රාශිය: {b.rashi_name_si} • අධිපති: {b.lord_si}
              </span>
            </div>
            <p className="text-stone-700 leading-relaxed">
              <strong>කාරකත්ව:</strong> {b.signification_si}
            </p>
            <p className="text-stone-600 italic">
              {b.bhava === 1 && 'ශරීර ප්‍රකෘතිය, පෞරුෂය, ආත්ම ශක්තිය සහ ජීවන ගමනේ ආරම්භක ශක්තිය මෙම භාවයෙන් පිළිබිඹු වේ. ලග්නාධිපතිගේ බලවත්කම ජීවිතයේ ඕනෑම අභියෝගයක් ජය ගැනීමට අඩිතාලම සපයයි.'}
              {b.bhava === 2 && 'මූල්‍ය ශක්තිය, වචනයේ බලය, පවුලේ සමගිය සහ පාරම්පරික දේපළ පිළිබඳ මූලික තොරතුරු මෙයින් කියැවේ. 2 වැන්න ශුභදායක වීම ස්ථාවර ආදායමකට මඟ පාදයි.'}
              {b.bhava === 3 && 'ධෛර්යය, ආත්ම විශ්වාසය, සහෝදර සබඳතා සහ කෙටි ගමන් බිමන් මෙම භාවයෙන් පාලනය වේ. උත්සාහයෙන් දියුණු වීමේ ප්‍රවණතාව මෙයින් ප්‍රකාශිතයි.'}
              {b.bhava === 4 && 'මව, වාසස්ථාන, ඉඩකඩම්, වාහන සහ හදවතේ සැනසීම නිරූපණය වේ. මාතෘ භාවය බලවත් වීමෙන් ජීවිතයට නිවාස සහ යාන වාහන හිමිකම පහසුවෙන් හිමිවේ.'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Page 6: Bhavas 5 - 8
function Page06Bhavas5To8({ bhavas }: any) {
  const bSlice = bhavas.slice(4, 8);
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          06. භාව 12 සම්පූර්ණ විග්‍රහය — 2 වන කොටස (5 සිට 8 දක්වා)
        </h2>
        <p className="text-xs text-stone-600">
          පුත්‍ර, ශත්‍රූ, කලත්‍ර (විවාහ) සහ ආයුෂ් භාවයන්ගේ සවිස්තර පලාපල
        </p>
      </div>

      <div className="space-y-3">
        {bSlice.map((b: any) => (
          <div key={b.bhava} className="p-3.5 bg-white rounded-xl border border-stone-200 text-xs space-y-1.5 shadow-2xs">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <span className="font-bold text-amber-900 text-sm">
                {b.bhava} වන භාවය: {b.bhava_name_si}
              </span>
              <span className="font-semibold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                රාශිය: {b.rashi_name_si} • අධිපති: {b.lord_si}
              </span>
            </div>
            <p className="text-stone-700 leading-relaxed">
              <strong>කාරකත්ව:</strong> {b.signification_si}
            </p>
            <p className="text-stone-600 italic">
              {b.bhava === 5 && 'පෙර පින් (පූර්ව පුණ්‍ය), බුද්ධිය, උසස් අධ්‍යාපනය සහ දරු සම්පත් විග්‍රහ කරයි. ත්‍රිකෝණස්ථානයක් වන 5 වැන්න ශුභදායක වීමෙන් විශිෂ්ට දැනුමක් හා වාසනාවන්ත දරුවන් හිමිවේ.'}
              {b.bhava === 6 && 'රෝග, ණය, සතුරන් සහ බාධක පාලනය කරයි. මෙම භාවයේ පාප ග්‍රහයින් පිහිටීම සතුරන් පරාජය කිරීමටත් තරඟකාරී විභාග ජය ගැනීමටත් උපකාරී වේ.'}
              {b.bhava === 7 && 'විවාහ සහකරු හෝ සහකාරිය, විවාහ ජීවිතයේ සතුට, සහයෝගීතාව සහ ප්‍රසිද්ධිය නියෝජනය වේ. කේන්ද්‍රස්ථානයක් වන 7 වැන්න පවුල් සංස්ථාවේ ප්‍රධාන කණුවයි.'}
              {b.bhava === 8 && 'දීර්ඝායුෂ, හදිසි ධන ලාභ, රහස් විද්‍යා මෙන්ම අනතුරු හා හදිසි අර්බුද පාලනය කරයි. 8 වැන්න සුදුසු ලෙස පාලනය කර ගැනීමෙන් අනතුරු අවම කරගත හැකිය.'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Page 7: Bhavas 9 - 12
function Page07Bhavas9To12({ bhavas }: any) {
  const bSlice = bhavas.slice(8, 12);
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          07. භාව 12 සම්පූර්ණ විග්‍රහය — 3 වන කොටස (9 සිට 12 දක්වා)
        </h2>
        <p className="text-xs text-stone-600">
          භාග්‍ය, කර්ම (රැකියා), ලාභ සහ වැය භාවයන්ගේ සවිස්තර පලාපල
        </p>
      </div>

      <div className="space-y-3">
        {bSlice.map((b: any) => (
          <div key={b.bhava} className="p-3.5 bg-white rounded-xl border border-stone-200 text-xs space-y-1.5 shadow-2xs">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <span className="font-bold text-amber-900 text-sm">
                {b.bhava} වන භාවය: {b.bhava_name_si}
              </span>
              <span className="font-semibold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                රාශිය: {b.rashi_name_si} • අධිපති: {b.lord_si}
              </span>
            </div>
            <p className="text-stone-700 leading-relaxed">
              <strong>කාරකත්ව:</strong> {b.signification_si}
            </p>
            <p className="text-stone-600 italic">
              {b.bhava === 9 && 'භාග්‍යස්ථානය හෙවත් ධර්මස්ථානයයි. පියා, ගුරුවරුන්, ආධ්‍යාත්මික සුවය, විදේශ සංචාර සහ සාමාන්‍ය වාසනාව මෙයින් පාලනය වේ. 9 වැන්න බලවත් වීම සමස්ත කේන්දරයම ඔසවා තබයි.'}
              {b.bhava === 10 && 'කර්මස්ථානය හෙවත් රැකියා හා ව්‍යාපාරික ස්ථානයයි. සමාජ පිළිගැනීම, රාජ්‍ය ගෞරවය සහ නායකත්ව වගකීම් මෙයින් තීරණය වේ. 10 වැන්න ශක්තිමත් වීම ස්ථාවර වෘත්තියකට මඟ පාදයි.'}
              {b.bhava === 11 && 'අයස්ථානය හෙවත් ලාභස්ථානයයි. බලාපොරොත්තු ඉටුවීම, මිතුරු ඇසුර, ලාභ සහ විශාල ආර්ථික ප්‍රගතිය මෙයින් නිරූපණය කෙරේ.'}
              {b.bhava === 12 && 'වැයස්ථානය හෙවත් මෝක්ෂස්ථානයයි. වියදම්, ආයෝජන, විදේශගතවීම්, රෝහල්ගතවීම් සහ ආධ්‍යාත්මික විමුක්තිය මෙයින් විග්‍රහ කෙරේ.'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Page 8: Planetary Yogas
function Page08Yogas({ lagna, planets }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          08. ජන්ම කේන්දරයේ පිහිටි ප්‍රබල යෝග හා රාජ යෝග
        </h2>
        <p className="text-xs text-stone-600">
          සම්භාව්‍ය වෛදික ජ්‍යෝතිෂ්‍ය නීති අනුව කේන්දරයේ නිර්මාණය වන විශේෂ යෝග
        </p>
      </div>

      <div className="space-y-3 text-xs">
        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-900 text-sm">1. ගජ කේසරී යෝගය (Gaja Kesari Yoga)</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">ශුභ යෝගය</span>
          </div>
          <p className="text-stone-700 leading-relaxed">
            ගුරු ග්‍රහයා සහ චන්ද්‍රයා කේන්ද්‍රස්ථාන ගතව පිහිටීමෙන් සෑදෙන උසස් යෝගයකි. සමාජයේ ගෞරවනීය තනතුරු ලැබීමටත්, බුද්ධිමත් තීරණ ගැනීමටත්, ආර්ථික සමෘද්ධියටත් මෙම යෝගය ඉමහත් පිටුවහලක් සපයයි.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-900 text-sm">2. බුධාදිත්‍ය යෝගය (Budhaditya Yoga)</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">බුද්ධි යෝගය</span>
          </div>
          <p className="text-stone-700 leading-relaxed">
            රවි සහ බුධ ග්‍රහයින්ගේ සංයෝගයෙන් ඇතිවන මෙම යෝගය තියුණු මතක ශක්තියක්, වාග් චාතුර්‍යයක්, තාක්ෂණික හෝ කළමනාකරණ හැකියාවක් ලබා දීමට හේතු වේ.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-900 text-sm">3. ධන යෝග සහ ත්‍රිකෝණ රාජ යෝග (Dhana & Raja Yogas)</span>
            <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">ආර්ථික යෝගය</span>
          </div>
          <p className="text-stone-700 leading-relaxed">
            1, 5, 9 යන ත්‍රිකෝණාධිපතියන් සහ 1, 4, 7, 10 යන කේන්ද්‍රාධිපතියන් අතර ඇතිවන සම්බන්ධතා ජීවිතයේ මැදි වියේදී විශාල දියුණුවක් හා දේපළ අත්කර දීමට මඟ පාදයි.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-stone-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-stone-800 text-sm">4. අනප / සුනප යෝග (Chandra Yogas)</span>
            <span className="text-[10px] bg-stone-100 text-stone-700 font-bold px-2 py-0.5 rounded">චන්ද්‍ර යෝග</span>
          </div>
          <p className="text-stone-700 leading-relaxed">
            චන්ද්‍රයාගෙන් 2 වැන්නේ හෝ 12 වැන්නේ ශුභ ග්‍රහයින් පිහිටීම නිසා පරාර්ථකාමී බව, සමාජ සත්කාර සහ අන්‍යයන්ගේ ගෞරවය දිනා ගැනීමේ හැකියාව ලැබේ.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 9: Mind & Personality
function Page09MindPersonality({ lagna, chandra_lagna }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          09. පෞරුෂය, චරිත ලක්ෂණ සහ මානසික ස්වභාවය
        </h2>
        <p className="text-xs text-stone-600">
          ලග්නය හා චන්ද්‍ර ලග්නය අනුව සහජ ගතිපැවතුම් හා මනෝභාවයන්
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            ලග්න පෞරුෂය: {lagna.rashi_name_si} ලග්නය
          </strong>
          <p>
            {lagna.rashi_name_si} ලග්නය හිමි ඔබ සහජයෙන්ම සංවේදී, අන්‍යයන්ට උපකාර කිරීමට කැමති, සහ ශක්තිමත් ආරක්ෂණ සහජාශයක් සහිත පුද්ගලයෙකි. ඔබ තුළ ඉහළ බුද්ධිමය ශක්‍යතාවක් සහ දුරදක්නා නුවණක් පවතී. කෙසේ වෙතත්, විටෙක ක්ෂණිකව සිතුවිලි වෙනස් වීම හා හැඟීම්බර වීම පාලනය කර ගත යුතුය.
          </p>
        </div>

        <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200">
          <strong className="text-indigo-950 font-bold text-sm block mb-1">
            මානසික ශක්තිය: {chandra_lagna.rashi_name_si} රාශිය (චන්ද්‍ර ලග්නය)
          </strong>
          <p>
            ඔබේ චන්ද්‍රයා {chandra_lagna.rashi_name_si} රාශියේ පිහිටීම නිසා ඔබේ මනස ධර්මානුකූල, ස්වාධීන සහ අලුත් දේ ඉගෙන ගැනීමට මහත් උනන්දුවක් දක්වයි. අසත්‍යයට හා අසාධාරණයට අකමැති චරිතයකි. අභියෝග හමුවේ නොසැලී සිටීමේ ආත්ම ධෛර්යයක් සහජයෙන්ම හිමිය.
          </p>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            සමාජ සබඳතා සහ නායකත්ව හැකියාව:
          </strong>
          <p>
            මිතුරන් සහ හිතවතුන් අතර ඔබ විශ්වාසවන්ත පුද්ගලයෙකු ලෙස පිළිගැනීමට ලක්වේ. තීරණ ගැනීමේදී තාර්කිකව මෙන්ම හෘද සාක්ෂියට එකඟව කටයුතු කිරීමට කැමැත්තක් දක්වයි. නායකත්ව අවස්ථාවන්හිදී අන්‍යයන්ට මඟ පෙන්වීමට සුදුසු පෞරුෂයක් පවතී.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 10: Career & Education
function Page10CareerEducation({ lagna }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          10. වෘත්තීය, රැකියා, අධ්‍යාපන සහ ව්‍යාපාරික ජයග්‍රහණ
        </h2>
        <p className="text-xs text-stone-600">
          10 වන කර්ම භාවය සහ බුධ, ගුරු ග්‍රහ පිහිටීම් අනුව වෘත්තීය දිශානතිය
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-white rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            සුදුසුම වෘත්තීය ක්ෂේත්‍ර (Best Career Sectors):
          </strong>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>කළමනාකරණ හා පරිපාලන ක්ෂේත්‍රය:</strong> රාජ්‍ය හෝ පෞද්ගලික ආයතන වල වගකීම් සහගත විධායක තනතුරු.</li>
            <li><strong>තොරතුරු තාක්ෂණ හා මූල්‍ය අංශය:</strong> IT, ගිණුම්කරණය, බැංකු හා මූල්‍ය කළමනාකරණය.</li>
            <li><strong>අධ්‍යාපන, නීති හා උපදේශන සේවා:</strong> ගුරු, කථිකාචාර්ය, නීතිඥ හෝ උපදේශක වෘත්තීන්.</li>
            <li><strong>ස්වයං ව්‍යාපාර හා විදේශ වෙළඳාම:</strong> ආනයන/අපනයන හෝ තමන්ගේම සේවා සපයන ස්වාධීන ව්‍යාපාර.</li>
          </ul>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            අධ්‍යාපන හා පුහුණු කුසලතා:
          </strong>
          <p>
            5 වන භාවය අනුව උසස් අධ්‍යාපනය, පර්යේෂණ හෝ විශේෂිත වෘත්තීය සුදුසුකම් සම්පූර්ණ කර ගැනීමට ඉඩකඩ පවතී. අඛණ්ඩව අලුත් දැනුම ලබා ගැනීම රැකියා උසස්වීම් වලට අතිශය තීරණාත්මක වේ.
          </p>
        </div>

        <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-300">
          <strong className="text-amber-900 font-bold block mb-1">
            වෘත්තීය උපදෙස (Professional Guidance):
          </strong>
          <p>
            හවුල් ව්‍යාපාර වලට වඩා තනිව පාලනය කළ හැකි ව්‍යාපාර හෝ විශ්වාසවන්ත ගිවිසුම්ගත රැකියා වඩාත් සුදුසුය. අනවශ්‍ය වැඩපල ආතතියෙන් මිදී ක්‍රමානුකූල සැලසුම් අනුගමනය කරන්න.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 11: Wealth & Property
function Page11WealthProperty(_props?: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          11. ධන සම්පත්, දේපළ, යාන වාහන සහ මූල්‍ය ස්ථාවරත්වය
        </h2>
        <p className="text-xs text-stone-600">
          2 වන ධන සහ 11 වන ලාභ භාවයන්ගේ පිහිටීම අනුව ආර්ථික පෙරනිමිති
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200">
          <strong className="text-emerald-950 font-bold text-sm block mb-1">
            ආදායම් මාර්ග සහ ධන යෝග:
          </strong>
          <p>
            ඔබේ කේන්දරයේ 2 වන ධන භාවය සහ 11 වන ලාභ භාවය ශුභදායක සම්බන්ධතා පවත්වයි. ස්ථිර රැකියාවට අමතරව අතුරු ආදායම් මාර්ග හෝ ආයෝජන මඟින් අමතර ධනයක් උපයා ගැනීමේ භාග්‍යය පවතී.
          </p>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            ඉඩකඩම්, නිවාස හා යාන වාහන හිමිකම (4 වන භාවය):
          </strong>
          <p>
            4 වන භාවය අනුව තමන්ගේම ස්ථිර නිවසක් සහ සුවපහසු වාහන හිමිකමක් අත්පත් කර ගැනීමට භාග්‍යය ඇත. නිවාස ප්‍රතිසංස්කරණ හෝ ඉඩම් ගනුදෙනු වලදී ශුභ නැකත් භාවිතා කිරීම ප්‍රතිඵලදායක වේ.
          </p>
        </div>

        <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200">
          <strong className="text-rose-950 font-bold text-sm block mb-1">
            මූල්‍ය ආරක්ෂාව සහ අනතුරු ඇඟවීම් (12 වන වැය භාවය):
          </strong>
          <p>
            • අන්‍යයන්ට ඇපවීම් සහ මුදල් ණයට දීමේදී අතිශයින් කල්පනාකාරී වන්න.<br />
            • අනවශ්‍ය සුඛෝපභෝගී වියදම් පාලනය කර ස්ථාවර බැංකු තැන්පතු හෝ රන් ආභරණ වල ආයෝජනය කරන්න.<br />
            • ණය බරින් තොරව ජීවත්වීමට දැඩි මූල්‍ය විනයක් පවත්වා ගන්න.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 12: Marriage & Family
function Page12MarriageFamily({ hasKujaDosha, marsHouse }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          12. විවාහය, මංගල දෝෂ (කුජ දෝෂ) සහ පවුල් ජීවිතය
        </h2>
        <p className="text-xs text-stone-600">
          7 වන කලත්‍ර භාවය, සිකුරු ග්‍රහ බලය සහ පවුල් සංස්ථාවේ සාමය
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-white rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            විවාහ සහකරුගේ / සහකාරියගේ ස්වභාවය:
          </strong>
          <p>
            7 වන භාවයේ ග්‍රහ පිහිටීම අනුව ඔබේ විවාහ සහකරු/සහකාරිය ගෞරවනීය පවුල් පසුබිමක් සහිත, බුද්ධිමත් සහ ආගමානුකූල චරිතයක් වනු ඇත. දෙදෙනා අතර අදහස් හුවමාරුව හා සහයෝගය පවුල් ජීවිතයේ සාර්ථකත්වයේ රහසයි.
          </p>
        </div>

        {/* Kuja Dosha Evaluation */}
        <div className={`p-3.5 rounded-xl border ${hasKujaDosha ? 'bg-rose-50 border-rose-300' : 'bg-emerald-50 border-emerald-300'}`}>
          <div className="flex items-center gap-2 mb-1">
            {hasKujaDosha ? <ShieldAlert className="w-4 h-4 text-rose-700" /> : <ShieldCheck className="w-4 h-4 text-emerald-700" />}
            <strong className={`text-sm font-bold ${hasKujaDosha ? 'text-rose-900' : 'text-emerald-900'}`}>
              මංගල දෝෂ (කුජ දෝෂ) විශ්ලේෂණය:
            </strong>
          </div>
          <p className="text-stone-700">
            {hasKujaDosha
              ? `කුජ ග්‍රහයා ${marsHouse} වන භාවයේ පිහිටීම නිසා මධ්‍යස්ථ මංගල දෝෂයක් පවතී. විවාහයේදී සමාන කුජ දෝෂ සහිත කේන්දරයක් ගැළපීමෙන් හෝ සුදුසු ශාන්ති කර්ම මඟින් මෙම දෝෂය සම්පූර්ණයෙන්ම භංග වේ.`
              : `කුජ ග්‍රහයා ${marsHouse} වැන්නේ පිහිටන බැවින් විවාහයට අහිතකර ප්‍රබල කුජ දෝෂයක් නොමැත. මෙය විවාහ සතුට සඳහා ශුභදායක පිහිටීමකි.`}
          </p>
        </div>

        <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-300">
          <strong className="text-amber-900 font-bold block mb-1">
            පවුල් සාමය සඳහා ජ්‍යෝතිෂ්‍ය උපදෙස්:
          </strong>
          <p>
            සුළු මතභේද වලදී කෝපය පාලනය කර ඉවසීම ප්‍රගුණ කිරීම වැදගත් වේ. සිකුරාදා දිනවල සුවඳ මල් පූජා පැවැත්වීම සහ නිවසේ සාමූහික ආගමික කටයුතු සිදු කිරීම පවුලට වාසනාව කැඳවයි.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 13: Health & Vitality
function Page13HealthVitality(_props?: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          13. ශරීර සෞඛ්‍යය, රෝග පීඩා සහ දීර්ඝායුෂ විග්‍රහය
        </h2>
        <p className="text-xs text-stone-600">
          1 වන තනු, 6 වන රෝග සහ 8 වන ආයුෂ් භාවයන්ගේ සංයෝජනය
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            මූලික ශරීර සෞඛ්‍ය තත්ත්වය:
          </strong>
          <p>
            ලග්නාධිපතිගේ පිහිටීම අනුව ඔබේ සහජ ප්‍රතිශක්තීකරණ පද්ධතිය යහපත් මට්ටමක පවතී. නිසි විවේකය සහ සමබර ආහාර රටාවක් පවත්වා ගන්නේ නම් නිරෝගී දිගු ආයුෂයක් භුක්ති විඳීමට වාසනාව ඇත.
          </p>
        </div>

        <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            විශේෂ අවධානය යොමු කළ යුතු ශරීර අවයව:
          </strong>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>ආහාර ජීර්ණ පද්ධතිය හා ආමාශය:</strong> අධික තෙල්, මිරිස් සහිත ආහාර අවම කර ජලය බහුලව පානය කරන්න.</li>
            <li><strong>මානසික ආතතිය සහ නින්ද:</strong> දැඩි වෙහෙසකාරී වැඩ වලින් පසු ප්‍රමාණවත් නින්දක් ලබා ගැනීම අත්‍යවශ්‍යයි.</li>
            <li><strong>රුධිර පීඩනය සහ හෘදය:</strong> මැදි වියට එළඹෙන විට නිතිපතා වෛද්‍ය පරීක්ෂණ සිදු කර ගැනීම යහපත්ය.</li>
          </ul>
        </div>

        <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-300">
          <strong className="text-emerald-900 font-bold block mb-1">
            දීර්ඝායුෂ සහ සෞඛ්‍ය ප්‍රතිකර්ම:
          </strong>
          <p>
            ඖෂධීය දාන දීම, ගිලන් භික්ෂූන් වහන්සේලාට බෙහෙත් පූජා කිරීම, කරණීයමෙත්ත සූත්‍රය දිනපතා ශ්‍රවණය කිරීම සහ මාළුන්ට/සතුන්ට අභයදානය දීම සෞඛ්‍ය අපල සමනය කිරීමට ප්‍රබල ඖෂධයකි.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 14: Current Situation & Transits
function Page14CurrentSituation({ dasha, hasErashtaka, erashtakaStatus }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          14. වර්තමාන ජීවිත අවධිය සහ ග්‍රහ මාරු (2026 Current Transits)
        </h2>
        <p className="text-xs text-stone-600">
          ක්‍රියාත්මක විමශෝත්තරී දශාව, ගෝචාර ශනි, ගුරු හා රාහු මාරුවීම්
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3.5 bg-amber-100/70 rounded-xl border border-amber-300">
          <div className="flex items-center justify-between mb-1">
            <strong className="text-amber-950 font-bold text-sm">
              වර්තමාන දශාව: {dasha?.current_mahadasha || 'රාහු'} මහා දශාව
            </strong>
            <span className="text-[10px] bg-amber-800 text-white font-bold px-2 py-0.5 rounded">
              ක්‍රියාත්මකයි
            </span>
          </div>
          <p>
            වර්තමානයේ ඔබ ගත කරන්නේ තීරණාත්මක පරිවර්තනීය දශා කාලසීමාවකි. මෙම අවධියේදී රැකියාව, පදිංචි ස්ථාන හෝ ආශ්‍රය කරන පරිසරයේ පැහැදිලි වෙනස්කම් සිදුවිය හැක. සිතේ ඒකාග්‍රතාවය රැක ගැනීම වැදගත් වේ.
          </p>
        </div>

        <div className={`p-3.5 rounded-xl border ${hasErashtaka ? 'bg-rose-50 border-rose-300' : 'bg-emerald-50 border-emerald-300'}`}>
          <strong className={`font-bold text-sm block mb-1 ${hasErashtaka ? 'text-rose-900' : 'text-emerald-900'}`}>
            ඒරාෂ්ටක තත්ත්වය (Sade Sati Evaluation):
          </strong>
          <p>{erashtakaStatus}</p>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            ගෝචාර ගුරු සහ ශනි ග්‍රහ මාරුවීම් (2026 Transits):
          </strong>
          <p>
            ගුරු ග්‍රහයාගේ ශුභ දෘෂ්ටිය නිසා බාධක පැමිණියද අවසන් මොහොතේ සහනයක් උදාවේ. ශනි ග්‍රහයා ඉවසීම හා විනය පරීක්ෂා කරන බැවින් නීතිමය කරුණු වලදී සහ ලිපි ලේඛන අත්සන් කිරීමේදී අවධානයෙන් සිටින්න.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 15: Future Challenges & How to Avoid
function Page15FutureChallenges({ hasErashtaka, hasKujaDosha }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          15. ඉදිරියට පැමිණිය හැකි ගැටලු, අපල සහ ඒවායින් මිදෙන මඟ
        </h2>
        <p className="text-xs text-stone-600">
          දශා සන්ධි හා ග්‍රහ අපල හඳුනාගෙන පූර්ව ආරක්ෂණ සැලසුම් සකස් කිරීම
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200">
          <strong className="text-rose-950 font-bold text-sm block mb-1">
            අවදානම් 1: හදිසි මූල්‍ය පාඩු සහ ණය වීම්
          </strong>
          <p>
            <strong>හේතුව:</strong> වැය භාවයේ හෝ පාපී ග්‍රහ දශා වල බලපෑම.<br />
            <strong>වැළකීමේ මඟ:</strong> හදිසි පොහොසත් වීමේ යෝජනා, සූදු හෝ අනවශ්‍ය ඇපවීම් වලින් සහමුලින්ම වළකින්න. විශාල ගනුදෙනු වලදී විශ්වාසවන්ත නීතිඥ හෝ උපදේශක සහාය ලබා ගන්න.
          </p>
        </div>

        <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            අවදානම් 2: මානසික ආතතිය සහ පවුල් මතභේද
          </strong>
          <p>
            <strong>හේතුව:</strong> චන්ද්‍රයා සහ කුජ අතර කෝණික අසමතුලිතතා.<br />
            <strong>වැළකීමේ මඟ:</strong> කෝපය පාලනය කිරීම, විවේකය ලබා ගැනීම, භාවනා ක්‍රම ප්‍රගුණ කිරීම සහ පවුලේ අය සමඟ විවෘත සාකච්ඡා පැවැත්වීම.
          </p>
        </div>

        <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200">
          <strong className="text-blue-950 font-bold text-sm block mb-1">
            අවදානම් 3: නීතිමය කරුණු සහ හදිසි කරදර
          </strong>
          <p>
            <strong>හේතුව:</strong> රාහු/කේතු හා ශනිගේ අශුභ ගෝචාරය.<br />
            <strong>වැළකීමේ මඟ:</strong> සියලු බදු හා රාජ්‍ය ලියකියවිලි නිවැරදිව පවත්වා ගැනීම, රිය පැදවීමේදී ආවේගශීලී නොවී සන්සුන්ව ගමන් කිරීම.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 16: Forecast 2026 - 2028
function Page16Forecast2026_2028({ birthYear, dasha, lagna }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          16. ඉදිරි වසර 10 ක වාර්ෂික පලාපල — 1 වන කොටස (2026 - 2028)
        </h2>
        <p className="text-xs text-stone-600">
          ඉදිරි වසර 3 ක කාල පරිච්ඡේදයේ විශේෂ සන්ධිස්ථාන සහ අවස්ථා
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2026 වසර: නව ආරම්භයන් හා ප්‍රතිසංවිධානය</strong>
            <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">වසරේ ශ්‍රේණිය: 7.5/10</span>
          </div>
          <p>
            වෘත්තීය කටයුතු වල නව මුහුණුවරක් ගනී. ආයතනික වෙනස්කම් හෝ අමතර වගකීම් පැවරේ. වසරේ මුල් භාගය වියදම් අධික විය හැකි මුත් දෙවන භාගයේදී ආර්ථිකය ස්ථාවර මට්ටමකට පත්වේ. සෞඛ්‍යය ගැන උනන්දු වන්න.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2027 වසර: වෘත්තීය ප්‍රගතිය හා දේපළ සාධ්‍යතා</strong>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">වසරේ ශ්‍රේණිය: 8.5/10</span>
          </div>
          <p>
            ගුරු ග්‍රහයාගේ ශුභදායක ගමන නිසා රැකියාවේ උසස්වීම් හෝ නව ව්‍යාපාරික ජයග්‍රහණ උදාවේ. නිවාස, ඉඩකඩම් හෝ වාහනයක් මිලදී ගැනීමට හෝ අලුත්වැඩියා කිරීමට ඉතා හිතකර වසරකි. පවුලේ සතුට වර්ධනය වේ.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2028 වසර: බුද්ධිමය ජයග්‍රහණ හා ගමන් බිමන්</strong>
            <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">වසරේ ශ්‍රේණිය: 8.0/10</span>
          </div>
          <p>
            උසස් අධ්‍යාපන හෝ විදේශීය ගමන් බිමන් සාර්ථක වේ. ව්‍යාපාරික කටයුතු පුළුල් කරගත හැකි අතර සමාජයේ පිළිගත් මිතුරන්ගේ සහයෝගය නොමඳව ලැබේ. හදිසි වියදම් පාලනය කර ගැනීම යහපත්ය.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 17: Forecast 2029 - 2031
function Page17Forecast2029_2031(_props?: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          17. ඉදිරි වසර 10 ක වාර්ෂික පලාපල — 2 වන කොටස (2029 - 2031)
        </h2>
        <p className="text-xs text-stone-600">
          මැදි කාලීන මූල්‍ය ස්ථාවරත්වය, දශා මාරුවීම් සහ පවුල් ප්‍රගතිය
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2029 වසර: මහා දශා මාරුව හා ජීවිතයේ හැරවුම් ලක්ෂ්‍යය</strong>
            <span className="text-[10px] bg-purple-100 text-purple-900 px-2 py-0.5 rounded font-bold">පරිවර්තන වසරක්</span>
          </div>
          <p>
            රාහු මහා දශාව අවසන් වී ගුරු මහා දශාව ආරම්භ වන තීරණාත්මක දශා සන්ධියකි. සිතට සැනසීම හා ආධ්‍යාත්මික සුවය උදාවේ. ජීවිතයේ විශාල ආයෝජන හෝ දිගුකාලීන තීරණ සාර්ථක කර ගැනීමට පසුබිම සකස් වේ.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2030 වසර: ගුරු මහා දශාවේ ස්වර්ණමය ඵල</strong>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">වසරේ ශ්‍රේණිය: 9.0/10</span>
          </div>
          <p>
            ගුරුගේ පූර්ණ ආශිර්වාදය හිමිවන ඉතා උසස් වසරකි. සමාජ තත්ත්වය ඉහළ යයි. දරුවන්ගේ අධ්‍යාපන ජයග්‍රහණ සහ පවුලේ සුබ මංගල කටයුතු සාර්ථක වේ. නොසිතූ ධන ලාභ හා කීර්තිය අත්වේ.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2031 වසර: ස්ථාවරත්වය හා දීර්ඝකාලීන සම්පත්</strong>
            <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">වසරේ ශ්‍රේණිය: 8.0/10</span>
          </div>
          <p>
            ආර්ථික වශයෙන් ස්වයංපෝෂිත භාවයක් අත්පත් කරගනී. නිවාස දේපළ වල වටිනාකම ඉහළ යාම සහ පින්කම් කටයුතු වල නිරත වීමෙන් සිතට සතුට උදාවේ.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 18: Forecast 2032 - 2035
function Page18Forecast2032_2035(_props?: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          18. ඉදිරි වසර 10 ක වාර්ෂික පලාපල — 3 වන කොටස (2032 - 2035)
        </h2>
        <p className="text-xs text-stone-600">
          දීර්ඝකාලීන අනාගත පලාපල, සමාජ කීර්තිය සහ පරිණත ජීවන අවධිය
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2032–2033 වසර: නායකත්වය සහ සමාජ මෙහෙවර</strong>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">ශුභ ඵල</span>
          </div>
          <p>
            ඔබේ අත්දැකීම් සහ දැනුම නිසා සමාජයේ හෝ ආයතනික ක්ෂේත්‍රයේ ගෞරවනීය තත්ත්වයක් හිමිවේ. අන්‍යයන්ට උපදෙස් ලබා දෙන මඟපෙන්වන්නෙකු බවට පත්වේ. සෞඛ්‍යය පිළිබඳව සැලකිලිමත් වීම යහපත්ය.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between pb-1 border-b border-stone-150 mb-1.5">
            <strong className="text-amber-900 font-bold text-sm">2034–2035 වසර: පරිපූර්ණ සැනසීම හා ආධ්‍යාත්මික උන්නතිය</strong>
            <span className="text-[10px] bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded font-bold">සමෘද්ධිමත් අවධිය</span>
          </div>
          <p>
            වසර 10 ක කාලසීමාව අවසන් වන විට පවුල, ධනය හා සමාජ ගෞරවය අතින් සතුටුදායක තත්ත්වයකට පත්වේ. ආගමික කටයුතු, වන්දනා ගමන් හා පුණ්‍යකර්ම වල නිරත වීමෙන් මනසේ ඉහළම ශාන්තිය ළඟා කරගත හැකි වනු ඇත.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 19: Remedies & Rituals
function Page19RemediesRituals({ lagna, hasErashtaka, hasKujaDosha }: any) {
  return (
    <div className="space-y-4">
      <div className="text-center pb-2 border-b border-amber-900/10">
        <h2 className="text-lg font-bold text-amber-950">
          19. අපල දුරු කර ගැනීමේ ශාන්ති කර්ම, බෝධි පූජා හා සෙත් කවි
        </h2>
        <p className="text-xs text-stone-600">
          ශ්‍රී ලාංකික බෞද්ධ හා සාම්ප්‍රදායික ආගමික වතාවත් මඟින් ග්‍රහ අපල සමනය කිරීම
        </p>
      </div>

      <div className="space-y-3 text-xs text-stone-800 leading-relaxed">
        <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200">
          <strong className="text-amber-950 font-bold text-sm block mb-1">
            1. සති 7 ක අභිසම්භිධාන බෝධි පූජා විධිය:
          </strong>
          <p>
            සෙනසුරාදා හෝ අඟහරුවාදා සවස් භාගයේ ඓතිහාසික බෝධීන් වහන්සේ නමක් අභියස:
            <br />• නිල් මානෙල් හෝ කහ මල් පූජා කරන්න.
            <br />• තල තෙල් හා අබ තෙල් මිශ්‍ර පහන් 9 ක් දල්වන්න.
            <br />• සුවඳ ධූප, කිරි ආහාර සහ ගිලන්පස පූජා කර කරණීයමෙත්ත සූත්‍රය, රතන සූත්‍රය හා අටවිසි පිරිත 3 වරක් බැගින් සජ්ඣායනා කරන්න.
          </p>
        </div>

        <div className="p-3 bg-white rounded-xl border border-stone-200">
          <strong className="text-stone-900 font-bold text-sm block mb-1">
            2. සෙත් කවි ගායනය හා යන්ත්‍ර ධාරණය:
          </strong>
          <p>
            දශා අපල හා ඒරාෂ්ටක දුරු කර ගැනීමට ‘නවරත්න යන්ත්‍රය’ හෝ ‘අංගුලිමාල යන්ත්‍රය’ නිවැරදිව ජීවම් කර කර පැළඳීම හෝ නිවසේ තැන්පත් කිරීම අතිශය බලගතු ආරක්ෂාවකි.
          </p>
        </div>

        <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-300">
          <strong className="text-emerald-950 font-bold text-sm block mb-1">
            3. ජීව දානය සහ පුණ්‍යකර්ම:
          </strong>
          <p>
            මරණයට කැපවූ ගවයින්, එළුවන් හෝ මසුන් නිදහස් කිරීම (අභයදානය), අසරණ රෝගීන්ට ඖෂධ පරිත්‍යාග කිරීම සහ වැඩිහිටි නිවාස වලට දානය පිරිනැමීමෙන් කේන්දරයේ පවතින ඕනෑම දරුණු පාපී ග්‍රහ බලපෑමක් අහෝසි වේ.
          </p>
        </div>
      </div>
    </div>
  );
}

// Page 20: Lucky Factors & Benediction
function Page20LuckyFactorsBlessing({ lagna, chandra_lagna, birth_details }: any) {
  return (
    <div className="space-y-5 text-center py-2">
      <div className="border-b border-amber-900/10 pb-2">
        <h2 className="text-lg font-bold text-amber-950">
          20. පෞද්ගලික සුභ සාධක සහ ආශිර්වාද සටහන
        </h2>
        <p className="text-xs text-stone-600">
          ජන්මියාගේ සුභ වර්ණ, මැණික්, දිශා, අංක සහ අවසන් ජ්‍යෝතිෂ්‍ය ආශිර්වාදය
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-left text-xs max-w-xl mx-auto">
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">සුභ මැණික් ගල:</span>
          <span className="font-bold text-amber-900 text-sm">මුතු / චන්ද්‍රකාන්ති</span>
        </div>
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">සුභ ලෝහය:</span>
          <span className="font-bold text-amber-900 text-sm">රිදී (Silver)</span>
        </div>
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">පළඳින ඇඟිල්ල:</span>
          <span className="font-bold text-amber-900 text-sm">සුළැඟිල්ල</span>
        </div>
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">සුභ වර්ණ:</span>
          <span className="font-bold text-amber-900 text-sm">සුදු, ක්‍රීම්, කහ</span>
        </div>
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">ජයග්‍රාහී දිශාව:</span>
          <span className="font-bold text-amber-900 text-sm">ඊසාන හා උතුර</span>
        </div>
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
          <span className="text-stone-500 text-[10px] block">වාසනාවන්ත අංක:</span>
          <span className="font-bold text-amber-900 text-sm">2, 7, 9</span>
        </div>
      </div>

      {/* Official Sign & Astrologer's Benediction */}
      <div className="p-5 bg-gradient-to-br from-amber-50 via-stone-50 to-orange-50/70 border-2 border-amber-900/30 rounded-2xl max-w-lg mx-auto space-y-3 text-center shadow-xs">
        <div className="text-amber-900 text-xs font-bold tracking-wider">
          ❖ ජ්‍යෝතිෂ්‍ය ආශිර්වාදය ❖
        </div>
        <div className="text-stone-800 text-xs font-serif leading-relaxed italic">
          “භවතු සබ්බ මංගලං - රක්ඛන්තු සබ්බ දේවතා<br />
          සබ්බ බුද්ධානුභාවේන - සදා සොත්ථි භවන්තු තේ!”
        </div>
        <p className="text-[11px] text-stone-600 leading-relaxed">
          {birth_details?.name || 'ජන්මියා'} වන ඔබට ලක්වැසි නවග්‍රහ ශාන්තිය හා ත්‍රිවිධ රත්නයේ සදා ආශිර්වාදයෙන් සියලු ග්‍රහ අපල දුරු වී, නිරෝගී සුවය, දීර්ඝායුෂය, ධන සම්පත හා නිදුක් නිරෝගී භාවය සදා සැලසේවායි ප්‍රාර්ථනා කරමු!
        </p>

        <div className="pt-3 border-t border-amber-900/20 flex items-center justify-between text-[11px] text-stone-600">
          <div>
            <div className="font-bold text-amber-950">ශ්‍රී ලංකා ජ්‍යෝතිෂ්‍ය කාර්යාංශය</div>
            <div className="text-[10px] text-stone-500">ප්‍රවීණ ජ්‍යෝතිෂ්‍යවේදී මණ්ඩලයේ සත්‍යාපනය</div>
          </div>
          <div className="text-center">
            <div className="w-16 h-8 mx-auto border-b border-stone-800 mb-0.5"></div>
            <div className="text-[10px] font-bold text-amber-900">නිල මුද්‍රාව (Certified)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
