/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { BirthDetailsForm, type BirthFormData } from './components/BirthDetailsForm';
import { ChartTraditional } from './components/ChartTraditional';
import { ChartModern } from './components/ChartModern';
import { PlanetaryTable } from './components/PlanetaryTable';
import { PanchangaCard } from './components/PanchangaCard';
import { DashaTimeline } from './components/DashaTimeline';
import { PredictionsSection } from './components/PredictionsSection';
import { BhavasAnalysis } from './components/BhavasAnalysis';
import { DivisionalChartsPanel } from './components/DivisionalChartsPanel';
import { StrengthsPanel } from './components/StrengthsPanel';
import { YogasPanel } from './components/YogasPanel';
import { QuickAstrologyTools } from './components/QuickAstrologyTools';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { ComprehensiveReport20Pages } from './components/ComprehensiveReport20Pages';
import { PanchangaView } from './components/PanchangaView';
import { GocharaPanel } from './components/GocharaPanel';
import { PorondamPanel } from './components/PorondamPanel';
import { SubaNakathPanel } from './components/SubaNakathPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { FullHoroscope, PredictionCategory, TimelineEvent } from './types/astrology';
import { Printer, Share2, Sparkles, Check, Info, BookOpen, Download, AlertTriangle } from 'lucide-react';
import { calculateLocalHoroscope } from './utils/ephemeris';
import { analyzeEntireHoroscope } from './utils/horoscopePredictions';
import { formatDMS } from './utils/astrology';

export default function App() {
  const [horoscope, setHoroscope] = useState<FullHoroscope | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [chartStyle, setChartStyle] = useState<'traditional' | 'modern'>('traditional');
  const [activeTab, setActiveTab] = useState<
    'planets' | 'vargas' | 'strength' | 'yogas' | 'dasha' | 'panchanga' | 'predictions' | 'bhavas'
  >('planets');
  const [copied, setCopied] = useState<boolean>(false);
  const [showFull20PageReport, setShowFull20PageReport] = useState<boolean>(false);
  const [activeMenu, setActiveMenu] = useState<'kendraya' | 'panchanga' | 'gochara' | 'porondam' | 'suba_nakath'>('kendraya');

  const handleSelectMenu = (tab: string) => {
    if (['kendraya', 'panchanga', 'gochara', 'porondam', 'suba_nakath'].includes(tab)) {
      setActiveMenu(tab as typeof activeMenu);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Predictions & calculation error state
  const [predictions, setPredictions] = useState<PredictionCategory[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState<boolean>(false);
  const [calculationError, setCalculationError] = useState<string | null>(null);

  const reportRef = useRef<HTMLDivElement>(null);

  // Automatically calculate clearly labeled sample chart on initial load
  useEffect(() => {
    const defaultChart = calculateLocalHoroscope({
      name: 'නිදර්ශන උදාහරණය (Sample: Nimal Perera)',
      birth_date: '1990-05-15',
      birth_time: '10:30',
      place_name: 'කොළඹ',
      country: 'Sri Lanka',
      country_si: 'ශ්‍රී ලංකාව',
      timezone_iana: 'Asia/Colombo',
      latitude: 6.9271,
      longitude: 79.8612,
      gender: 'male',
      kendara_mode: 'traditional',
      house_system: 'sripati',
      node_mode: 'mean',
    });
    const sampleChart: FullHoroscope = { ...(defaultChart as FullHoroscope), is_sample: true };
    setHoroscope(sampleChart);

    // Derive predictions & timeline strictly from the calculated sample chart (no hardcoded strings)
    const computed = analyzeEntireHoroscope(sampleChart);
    setPredictions(computed.predictions);
    setTimeline(computed.timeline);

    // Upgrade initial sample chart to authoritative Swiss Ephemeris v2.10.03 WASM from API
    let cancelled = false;
    fetch('/api/horoscope', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'නිදර්ශන උදාහරණය (Sample: Nimal Perera)',
        birth_date: '1990-05-15',
        birth_time: '10:30',
        place_name: 'කොළඹ',
        country: 'Sri Lanka',
        country_si: 'ශ්‍රී ලංකාව',
        timezone_iana: 'Asia/Colombo',
        latitude: 6.9271,
        longitude: 79.8612,
        gender: 'male',
        kendara_mode: 'traditional',
        house_system: 'sripati',
        node_mode: 'mean',
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.success || !data?.horoscope) return;
        const upgraded: FullHoroscope = {
          ...normalizeHoroscopeData(data.horoscope),
          is_sample: true,
        };
        setHoroscope(upgraded);
        const upgradedPreds = analyzeEntireHoroscope(upgraded);
        setPredictions(upgradedPreds.predictions);
        setTimeline(upgradedPreds.timeline);
      })
      .catch(() => {
        // Offline or unreachable — retain initial local sample preview
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const normalizeHoroscopeData = (chart: any, fallbackForm?: Partial<BirthFormData>): FullHoroscope => {
    if (!chart) return chart;
    const bd = chart.birth_details || {};
    const birthDate = bd.birth_date || bd.date || fallbackForm?.birthDate || '1990-05-15';
    const birthTime = bd.birth_time || bd.time || fallbackForm?.birthTime || '10:30';
    const placeName = bd.place_name || bd.place || bd.original_place || fallbackForm?.city || 'කොළඹ';
    const personName = bd.name || fallbackForm?.name || 'ජන්මියා';
    const gender = bd.gender || fallbackForm?.gender || 'male';

    return {
      ...chart,
      birth_details: {
        ...bd,
        name: personName,
        birth_date: birthDate,
        date: birthDate,
        birth_time: birthTime,
        time: birthTime,
        place_name: placeName,
        place: placeName,
        country: bd.country || fallbackForm?.country || (fallbackForm?.locationType === 'international' ? fallbackForm.country : 'Sri Lanka'),
        country_si: bd.country_si || fallbackForm?.country_si || (fallbackForm?.locationType === 'international' ? fallbackForm.country_si : 'ශ්‍රී ලංකාව'),
        timezone_offset: typeof bd.timezone_offset === 'number' ? bd.timezone_offset : (fallbackForm?.timezone_offset ?? 5.5),
        timezone_label: bd.timezone_label || fallbackForm?.timezone_label,
        is_dst: Boolean(bd.is_dst ?? fallbackForm?.is_dst),
        gender: gender,
        latitude: typeof bd.latitude === 'number' ? bd.latitude : (fallbackForm?.latitude ?? 6.9271),
        longitude: typeof bd.longitude === 'number' ? bd.longitude : (fallbackForm?.longitude ?? 79.8612),
      },
    };
  };

  const handleCalculate = async (formData: BirthFormData) => {
    setIsLoading(true);
    setCalculationError(null);
    try {
      const response = await fetch('/api/horoscope', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          birth_date: formData.birthDate,
          birth_time: formData.birthTime,
          place_name: formData.city,
          country: formData.country,
          country_si: formData.country_si,
          timezone_iana: formData.timezone_iana,
          timezone_offset: formData.timezone_offset,
          timezone_label: formData.timezone_label,
          is_dst: formData.is_dst,
          latitude: formData.latitude,
          longitude: formData.longitude,
          gender: formData.gender,
          kendara_mode: formData.kendaraMode,
          house_system: formData.houseSystem,
          node_mode: formData.nodeMode,
        }),
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.success && data?.horoscope) {
        const nextChart: FullHoroscope = {
          ...normalizeHoroscopeData(data.horoscope, formData),
          is_sample: false,
        };
        setHoroscope(nextChart);
        setChartStyle(formData.kendaraMode === 'modern' ? 'modern' : 'traditional');
        const computed = analyzeEntireHoroscope(nextChart);
        setPredictions(computed.predictions);
        setTimeline(computed.timeline);
      } else {
        // Do NOT silently fall back to Astronomy Engine when Swiss Ephemeris returns an error!
        const msg =
          data?.error ||
          `Swiss Ephemeris calculation failed (HTTP ${response.status}). Please verify your birth date, time, and location.`;
        setCalculationError(msg);
      }
    } catch {
      // Network unreachable (true offline PWA mode): explicitly notify user and use offline calculation
      setCalculationError(
        'සේවාදායකය (Swiss Ephemeris WASM) හා සම්බන්ධ විය නොහැක — නොබැඳි (Offline) Astronomy Engine ගණනය භාවිතා කර ඇත.'
      );
      fallbackToLocal(formData);
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  };

  const fallbackToLocal = (formData: BirthFormData) => {
    const localChart = calculateLocalHoroscope({
      name: formData.name,
      birth_date: formData.birthDate,
      birth_time: formData.birthTime,
      place_name: formData.city,
      country: formData.country,
      country_si: formData.country_si,
      timezone_iana: formData.timezone_iana,
      timezone_offset: formData.timezone_offset,
      timezone_label: formData.timezone_label,
      is_dst: formData.is_dst,
      latitude: formData.latitude,
      longitude: formData.longitude,
      gender: formData.gender,
      kendara_mode: formData.kendaraMode,
      house_system: formData.houseSystem,
      node_mode: formData.nodeMode,
    });
    const nextChart: FullHoroscope = {
      ...normalizeHoroscopeData(localChart, formData),
      is_sample: false,
    };
    setHoroscope(nextChart);
    setChartStyle(formData.kendaraMode === 'modern' ? 'modern' : 'traditional');
    const computed = analyzeEntireHoroscope(nextChart);
    setPredictions(computed.predictions);
    setTimeline(computed.timeline);
  };

  const handleFetchPredictions = async () => {
    if (!horoscope) return;
    setIsLoadingPredictions(true);
    try {
      // 1. Calculate predictions and timeline from all factors in the entire horoscope
      const calculated = analyzeEntireHoroscope(horoscope);
      setPredictions(calculated.predictions);
      setTimeline(calculated.timeline);

      // 2. Also try upstream/server if available
      try {
        const res = await fetch('/api/predictions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: horoscope.birth_details?.name || 'ජන්මියා',
            birth_date: horoscope.birth_details?.birth_date || (horoscope.birth_details as any)?.date || '1990-05-15',
            birth_time: horoscope.birth_details?.birth_time || (horoscope.birth_details as any)?.time || '10:30',
            place_name: horoscope.birth_details?.place_name || (horoscope.birth_details as any)?.place || 'කොළඹ',
            latitude: horoscope.birth_details?.latitude ?? 6.9271,
            longitude: horoscope.birth_details?.longitude ?? 79.8612,
            timezone_iana: horoscope.birth_details?.timezone_iana || horoscope.metadata?.timezone_iana,
            timezone_offset: horoscope.birth_details?.timezone_offset,
            is_dst: horoscope.birth_details?.is_dst,
            house_system: horoscope.metadata?.house_system || 'sripati',
            node_mode: horoscope.metadata?.node_mode || 'mean',
            kendara_mode: horoscope.kendara_type || 'traditional',
            horoscope,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.predictions && !data.is_fallback) {
            if (data.predictions.predictions && data.predictions.predictions.length > 0) {
              setPredictions(data.predictions.predictions);
            }
            if (data.predictions.event_timeline && data.predictions.event_timeline.length > 0) {
              setTimeline(data.predictions.event_timeline);
            }
          }
        }
      } catch {
        // Authentically computed client-side analysis is already populated
      }
    } catch (e) {
      console.error('Predictions calculation failed', e);
    } finally {
      setIsLoadingPredictions(false);
    }
  };


  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] flex flex-col font-sans text-stone-900">
      <Header activeTab={activeMenu} onSelectTab={handleSelectMenu} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Active Horoscope Context Bar on non-Kendraya menu views */}
        {activeMenu !== 'kendraya' && horoscope && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-100/70 border border-amber-300 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-amber-950">
              <span className="font-bold">
                {horoscope.is_sample ? 'නිදර්ශන කේන්දරය (DEMO):' : 'සක්‍රීය කේන්දරය:'}{' '}
                {horoscope.birth_details?.name || 'ජන්මියා'}
              </span>
              <span className="text-amber-700">•</span>
              <span>ලග්නය: <strong>{horoscope.lagna.rashi_name_si}</strong></span>
              <span className="text-amber-700">•</span>
              <span>
                ජන්ම රාශිය: <strong>{horoscope.chandra_lagna.rashi_name_si}</strong> ({horoscope.chandra_lagna.nakshatra_name_si} නැකත)
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectMenu('kendraya')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold cursor-pointer"
            >
              ← කේන්දරය / උපන් තොරතුරු වෙනස් කරන්න
            </button>
          </div>
        )}

        {activeMenu === 'panchanga' && horoscope && (
          <PanchangaView horoscope={horoscope} />
        )}

        {activeMenu === 'gochara' && horoscope && (
          <GocharaPanel
            horoscope={horoscope}
            chartStyle={chartStyle}
            onChartStyleChange={setChartStyle}
          />
        )}

        {activeMenu === 'porondam' && horoscope && (
          <PorondamPanel horoscope={horoscope} />
        )}

        {activeMenu === 'suba_nakath' && horoscope && (
          <SubaNakathPanel horoscope={horoscope} />
        )}

        {activeMenu === 'kendraya' && (
          <>
        {/* Intro Hero Banner */}
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>සාම්ප්‍රදායික ශ්‍රී ලාංකික ජ්‍යෝතිෂ්‍ය සේවාව</span>
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-stone-900 tracking-tight">
            නොමිලේ සිංහල උපත් කේන්දරය (Sinhala Kendraya)
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            ඔබේ ජන්ම දිනය, වේලාව සහ ස්ථානය ඇතුළත් කර රාශි කේන්දරය, නවාංශකය (D9), ග්‍රහ ස්ථාන, ජන්ම පඤ්චාංගය සහ වසර 120 ක විමශෝත්තරී දශා කාලසටහන ක්ෂණිකව ලබාගන්න.
          </p>
        </div>

        {/* PWA Install Banner */}
        <PWAInstallButton variant="banner" className="my-2" />

        {/* Input Form */}
        <BirthDetailsForm onSubmit={handleCalculate} isLoading={isLoading} />

        {/* Explicit Swiss Ephemeris Error / Offline Fallback Notice */}
        {calculationError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm flex items-start gap-2.5 shadow-2xs"
          >
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div className="flex-1">{calculationError}</div>
            <button
              type="button"
              onClick={() => setCalculationError(null)}
              className="text-xs font-bold text-rose-800 hover:underline cursor-pointer"
            >
              වසන්න
            </button>
          </div>
        )}

        {/* Generated Horoscope Report Section */}
        {horoscope && (
          <div ref={reportRef} className="space-y-6 pt-4 border-t-2 border-amber-900/10">
            {/* Sample / Demo Data Notice */}
            {horoscope.is_sample && (
              <div className="p-3.5 rounded-xl bg-amber-100/90 border border-amber-400 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5 shadow-2xs">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>නිදර්ශන කේන්දරය (Sample / Demo Data):</strong>{' '}
                  පහත දැක්වෙන්නේ පද්ධතියේ හැකියාවන් පෙන්වීම සඳහා සකස් කළ උදාහරණ දත්තයකි. ඔබගේ සත්‍ය කේන්දරය ලබා ගැනීමට ඉහත ආකෘතියේ ඔබේ උපන් දිනය, වේලාව සහ ස්ථානය ඇතුළත් කර &quot;කේන්දරය ගණනය කරන්න&quot; ඔබන්න.
                </div>
              </div>
            )}

            {/* Header with Birth Particulars & Print Actions */}
            <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-900/10">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xl">📜</span>
                    <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                      {horoscope.is_sample
                        ? `නිදර්ශන කේන්දරය (${horoscope.birth_details?.name || 'Sample'})`
                        : `ඔබේ කේන්දරය (${horoscope.birth_details?.name || 'ජන්මියා'})`}
                    </h2>
                    {horoscope.is_sample && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-950 text-[10px] font-bold border border-amber-400">
                        DEMO
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-stone-600 flex flex-wrap items-center gap-y-1 gap-x-3">
                    <span>
                      <strong className="text-stone-800">උපන් දිනය:</strong> {horoscope.birth_details?.birth_date || (horoscope.birth_details as any)?.date || '1990-05-15'}
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="text-stone-800">උපන් වේලාව:</strong> {horoscope.birth_details?.birth_time || (horoscope.birth_details as any)?.time || '10:30'}
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="text-stone-800">ස්ථානය:</strong>{' '}
                      {horoscope.birth_details?.place_name || (horoscope.birth_details as any)?.place || 'කොළඹ'}
                      {horoscope.birth_details?.country && horoscope.birth_details.country !== 'Sri Lanka'
                        ? `, ${horoscope.birth_details.country}`
                        : ''}
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="text-stone-800">කාල කලාපය:</strong>{' '}
                      {horoscope.birth_details?.timezone_label ||
                        (typeof horoscope.birth_details?.timezone_offset === 'number'
                          ? `UTC${horoscope.birth_details.timezone_offset >= 0 ? '+' : ''}${horoscope.birth_details.timezone_offset}`
                          : 'UTC+05:30 (ශ්‍රී ලංකාව)')}
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="text-stone-800">ක්‍රමය:</strong> {horoscope.kendara_type_si || '🟫 සම්ප්‍රදායික කේන්දරය'}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 self-start md:self-center no-print">
                  <button
                    onClick={() => setShowFull20PageReport(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-800 hover:to-amber-950 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer border border-amber-600/40"
                    title="පිටු 20 ක පරිපූර්ණ වාර්තාව සහ PDF බාගත කිරීම"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-300" />
                    <span>📥 පිටු 20 ක වාර්තාව (PDF බාගත)</span>
                  </button>
                  <button
                    onClick={() => setShowFull20PageReport(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
                    title="සම්පූර්ණ පිටු 20 PDF බාගත කරන්න"
                  >
                    <Printer className="w-3.5 h-3.5 text-stone-600" />
                    <span>මුද්‍රණය / PDF</span>
                  </button>
                  <button
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-100/80 hover:bg-amber-200/80 text-amber-900 border border-amber-300 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{copied ? 'පිටපත් විය!' : 'බෙදාගන්න'}</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Astronomical Metadata Strip */}
              <div className="mt-4 p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl text-xs text-amber-950 space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="flex flex-wrap gap-x-3 gap-y-1 leading-relaxed">
                    {horoscope.metadata?.engine && (
                      <>
                        <span>
                          <strong>තාරකා එන්ජිම:</strong> {horoscope.metadata.engine}
                        </span>
                        <span>•</span>
                      </>
                    )}
                    <span>
                      <strong>ලහිරි අයනාංශය:</strong>{' '}
                      {typeof horoscope.metadata?.ayanamsa_value === 'number'
                        ? formatDMS(horoscope.metadata.ayanamsa_value)
                        : '—'}
                    </span>
                    <span>•</span>
                    <span>
                      <strong>භාව පද්ධතිය:</strong> {horoscope.metadata?.house_system_si || 'ශ්‍රීපති (Sripati)'}
                    </span>
                    <span>•</span>
                    <span>
                      <strong>රාහු/කේතු:</strong> {horoscope.metadata?.node_mode_si || 'මධ්‍යම රාහු (Mean)'}
                    </span>
                    {(horoscope.metadata?.sunrise_local || horoscope.metadata?.sunset_local) && (
                      <>
                        <span>•</span>
                        <span>
                          <strong>සූර්යෝදය / අස්තය:</strong>{' '}
                          {horoscope.metadata.sunrise_local || '—'} / {horoscope.metadata.sunset_local || '—'}
                        </span>
                      </>
                    )}
                    {horoscope.metadata?.birth_utc && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-[11px]">
                          <strong>UTC:</strong> {horoscope.metadata.birth_utc.replace('T', ' ').slice(0, 19)}Z
                        </span>
                      </>
                    )}
                    {horoscope.metadata?.timezone_iana && (
                      <>
                        <span>•</span>
                        <span>
                          <strong>IANA:</strong> {horoscope.metadata.timezone_iana}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {horoscope.metadata?.timezone_historical_note && (
                  <div className="pl-6 text-[11px] text-amber-900 font-medium">
                    ⏱ {horoscope.metadata.timezone_historical_note}
                  </div>
                )}
              </div>

              {/* 20-Page Report Highlight Banner */}
              <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-900 via-amber-800 to-amber-950 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-amber-600/30">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>ප්‍රවීණ ජ්‍යෝතිෂ්‍යවේදී වාර්තාව • Expert Astrological Reading</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-amber-100">
                    පිටු 20 ක පරිපූර්ණ ජන්ම පත්‍ර පලාපල වාර්තාව (20-Page Detailed Report)
                  </h3>
                  <p className="text-xs text-amber-200/80 max-w-2xl leading-relaxed">
                    කේන්දරයේ සියලුම අංශ විග්‍රහ කරමින් වර්තමාන ජීවිත අවධිය, ඉදිරි වසර 10 ක (2026–2035) වාර්ෂික පලාපල, ඉදිරියට පැමිණිය හැකි ගැටලු හා අපල සහ ඒවායින් මිදීමේ සෙත් කවි හා ශාන්ති කර්ම සහිත ප්‍රවීණ වාර්තාව නොමිලේ කියවන්න හා PDF ලෙස බාගත කරන්න.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFull20PageReport(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-amber-950 font-extrabold text-xs sm:text-sm shadow-md transition cursor-pointer shrink-0 active:scale-95"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>පිටු 20 ක වාර්තාව බලන්න &amp; PDF</span>
                </button>
              </div>

              {/* Highlights: Lagna & Chandra Lagna */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                {/* Lagna */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50/60 border border-amber-200 flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="block text-xs font-semibold text-amber-800 uppercase tracking-wide">
                      ලග්නය (Ascendant / Lagna)
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-amber-950">
                      {horoscope.lagna.rashi_name_si}
                    </span>
                    <span className="text-xs text-stone-500 block">
                      ({horoscope.lagna.rashi_name_en})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-stone-600 block">නක්ෂත්‍රය:</span>
                    <span className="font-bold text-sm text-stone-900">
                      {horoscope.lagna.nakshatra_name_si}
                    </span>
                    <span className="text-xs font-medium text-amber-800 block">
                      පාදය: {horoscope.lagna.pada} • {horoscope.lagna.lord_si || 'අධිපති'}
                    </span>
                  </div>
                </div>

                {/* Chandra Lagna */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/70 to-blue-50/60 border border-indigo-200 flex items-center justify-between shadow-2xs">
                  <div>
                    <span className="block text-xs font-semibold text-indigo-800 uppercase tracking-wide">
                      චන්ද්‍ර ලග්නය (Moon Sign)
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-indigo-950">
                      {horoscope.chandra_lagna.rashi_name_si}
                    </span>
                    <span className="text-xs text-stone-500 block">
                      ({horoscope.chandra_lagna.rashi_name_en})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-stone-600 block">ජන්ම නැකත:</span>
                    <span className="font-bold text-sm text-stone-900">
                      {horoscope.chandra_lagna.nakshatra_name_si}
                    </span>
                    <span className="text-xs font-medium text-indigo-800 block">
                      පාදය: {horoscope.chandra_lagna.pada} • {horoscope.chandra_lagna.lord_si || 'අධිපති'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Chart Layout Style Switcher */}
              <div className="mt-6 pt-5 border-t border-amber-900/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <label className="text-xs font-bold text-stone-900 block">
                      කේන්දර සටහන් ආකාරය (Chart Layout):
                    </label>
                    <span className="text-[11px] text-stone-500">
                      සටහන් ආකාරය වෙනස් වුවත් කේන්දර ගණනය එකේම වේ.
                    </span>
                  </div>

                  <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setChartStyle('traditional')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        chartStyle === 'traditional'
                          ? 'bg-amber-900 text-white shadow-2xs'
                          : 'text-stone-700 hover:text-stone-900'
                      }`}
                    >
                      🟫 සම්ප්‍රදායික සිංහල (මධ්‍යම කොටුව සහිත)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartStyle('modern')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        chartStyle === 'modern'
                          ? 'bg-amber-900 text-white shadow-2xs'
                          : 'text-stone-700 hover:text-stone-900'
                      }`}
                    >
                      🟦 නවීන (ත්‍රිකෝණ – Modern)
                    </button>
                  </div>
                </div>

                {/* Side-by-Side Charts: Rashi and Navamsa D9 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 justify-center items-center py-2">
                  {/* Rashi Chart */}
                  <div className="flex justify-center">
                    {chartStyle === 'traditional' ? (
                      <ChartTraditional
                        title="රාශි කේන්දරය (Rashi Chart)"
                        chartPositions={horoscope.chart_positions}
                        planets={horoscope.planets}
                        lagnaRashi={horoscope.lagna.rashi}
                        centerLabel={horoscope.lagna.rashi_name_si}
                        isNavamsa={false}
                      />
                    ) : (
                      <ChartModern
                        title="රාශි කේන්දරය (Rashi Chart)"
                        chartPositions={horoscope.chart_positions}
                        planets={horoscope.planets}
                        lagnaRashi={horoscope.lagna.rashi}
                        centerLabel={horoscope.lagna.rashi_name_si}
                        isNavamsa={false}
                      />
                    )}
                  </div>

                  {/* Navamsa Chart */}
                  <div className="flex justify-center">
                    {chartStyle === 'traditional' ? (
                      <ChartTraditional
                        title="නවාංශ කේන්දරය (Navamsa D9 Chart)"
                        chartPositions={horoscope.navamsa?.chart_positions || {}}
                        planets={horoscope.navamsa?.planets}
                        lagnaRashi={horoscope.navamsa?.lagna?.rashi || 5}
                        centerLabel={horoscope.navamsa?.lagna?.rashi_name_si || 'සිංහ'}
                        isNavamsa={true}
                      />
                    ) : (
                      <ChartModern
                        title="නවාංශ කේන්දරය (Navamsa D9 Chart)"
                        chartPositions={horoscope.navamsa?.chart_positions || {}}
                        planets={horoscope.navamsa?.planets}
                        lagnaRashi={horoscope.navamsa?.lagna?.rashi || 5}
                        centerLabel={horoscope.navamsa?.lagna?.rashi_name_si || 'සිංහ'}
                        isNavamsa={true}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Astrological Tools: Mangala Dosha & Lucky Gems */}
            <QuickAstrologyTools
              lagnaRashi={horoscope.lagna.rashi}
              planets={horoscope.planets}
              yogas={horoscope.yogas}
              chartPositions={horoscope.chart_positions}
            />

            {/* Section Tabs: Planetary Table, Panchanga, Dasha, Predictions, Bhavas */}
            <div className="space-y-4">
              <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2 border-b border-stone-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('planets')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'planets'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🪐 ග්‍රහ ස්ථාන
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('vargas')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'vargas'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🧩 වර්ග 16 (D1–D60)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('strength')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'strength'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  📊 ෂඩ්බල · අෂ්ටකවර්ග
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('yogas')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'yogas'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  ✨ යෝග ({horoscope.yogas?.length ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('dasha')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'dasha'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  ⏳ දශා (Maha/Antar/Pratyantar)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('panchanga')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'panchanga'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  📅 පඤ්චාංගය
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('predictions');
                    if (predictions.length === 0) handleFetchPredictions();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'predictions'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🔮 අනාවැකි (14) &amp; AI
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bhavas')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'bhavas'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🏛️ භාව 12
                </button>
              </div>

              {/* Tab Contents */}
              {activeTab === 'planets' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 px-1">
                    <span>ග්‍රහ පිහිටීම්, ශ්‍රීපති භාව, බලය/දහන, අක්ෂාංශ, වේගය හා දෘෂ්ටි</span>
                    <span className="font-semibold text-amber-900">
                      ලහිරි අයනාංශය:{' '}
                      {typeof horoscope.metadata?.ayanamsa_value === 'number'
                        ? formatDMS(horoscope.metadata.ayanamsa_value)
                        : '—'}
                    </span>
                  </div>
                  <PlanetaryTable
                    planets={horoscope.planets}
                    navamsaPlanets={horoscope.navamsa?.planets}
                  />
                </div>
              )}

              {activeTab === 'vargas' && (
                <DivisionalChartsPanel
                  vargas={horoscope.vargas}
                  chartStyle={chartStyle}
                  onChartStyleChange={setChartStyle}
                />
              )}

              {activeTab === 'strength' && (
                <StrengthsPanel
                  shadbala={horoscope.shadbala}
                  ashtakavarga={horoscope.ashtakavarga}
                  bhavaBala={horoscope.bhava_bala}
                />
              )}

              {activeTab === 'yogas' && <YogasPanel yogas={horoscope.yogas} />}

              {activeTab === 'dasha' && (
                <DashaTimeline
                  periods={horoscope.dasha?.periods}
                  currentMahadasha={horoscope.dasha?.current_mahadasha}
                  currentAntardasha={horoscope.dasha?.current_antardasha}
                  currentPratyantardasha={horoscope.dasha?.current_pratyantardasha}
                  balanceYearsAtBirth={horoscope.dasha?.balance_years_at_birth}
                  yearBasisDays={horoscope.dasha?.year_basis_days}
                />
              )}

              {activeTab === 'panchanga' && (
                <PanchangaCard
                  panchanga={horoscope.panchanga}
                  chandraNakshatra={{
                    name_si: horoscope.chandra_lagna.nakshatra_name_si,
                    lord_si: horoscope.chandra_lagna.lord_si || 'සූර්ය',
                    pada: horoscope.chandra_lagna.pada,
                  }}
                />
              )}

              {activeTab === 'predictions' && (
                <PredictionsSection
                  horoscope={horoscope}
                  predictions={predictions}
                  timeline={timeline}
                  onLoadPredictions={handleFetchPredictions}
                  isLoading={isLoadingPredictions}
                />
              )}

              {activeTab === 'bhavas' && (
                <BhavasAnalysis
                  bhavas={horoscope.bhavas}
                  houseSystem={horoscope.metadata?.house_system_si || 'ශ්‍රීපති භාව පද්ධතිය'}
                />
              )}
            </div>
          </div>
        )}
          </>
        )}

        {/* Informative Sri Lankan Astrological FAQs */}
        <FaqSection />
      </main>

      {/* 20-Page Comprehensive Sinhala Horoscope Report Modal */}
      {showFull20PageReport && horoscope && (
        <ComprehensiveReport20Pages
          horoscope={horoscope}
          onClose={() => setShowFull20PageReport(false)}
        />
      )}

      <Footer />
      <OfflineIndicator />
    </div>
  );
}
