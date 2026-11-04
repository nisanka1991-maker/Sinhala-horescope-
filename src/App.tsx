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
import { QuickAstrologyTools } from './components/QuickAstrologyTools';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { ComprehensiveReport20Pages } from './components/ComprehensiveReport20Pages';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { FullHoroscope, PredictionCategory, TimelineEvent } from './types/astrology';
import { Printer, Share2, Sparkles, Check, Info, Compass, HelpCircle, BookOpen, Download } from 'lucide-react';
import { calculateLocalHoroscope } from './utils/ephemeris';
import { analyzeEntireHoroscope } from './utils/horoscopePredictions';

export default function App() {
  const [horoscope, setHoroscope] = useState<FullHoroscope | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [chartStyle, setChartStyle] = useState<'traditional' | 'modern'>('traditional');
  const [activeTab, setActiveTab] = useState<'planets' | 'panchanga' | 'dasha' | 'predictions' | 'bhavas'>('planets');
  const [copied, setCopied] = useState<boolean>(false);
  const [showFull20PageReport, setShowFull20PageReport] = useState<boolean>(false);

  // Predictions state
  const [predictions, setPredictions] = useState<PredictionCategory[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState<boolean>(false);

  const reportRef = useRef<HTMLDivElement>(null);

  // Automatically calculate initial sample if query parameter or first run
  useEffect(() => {
    // Generate default sample on initial load so the user sees a complete, rich chart immediately
    const defaultChart = calculateLocalHoroscope({
      name: 'නිමල් පෙරේරා',
      birth_date: '1990-05-15',
      birth_time: '10:30',
      place_name: 'කොළඹ',
      latitude: 6.9271,
      longitude: 79.8612,
      gender: 'male',
      kendara_mode: 'traditional',
    });
    setHoroscope(defaultChart as FullHoroscope);

    // Initial predictions
    setPredictions([
      {
        category: 'career',
        category_si: 'රැකියාව සහ වෘත්තිය',
        prediction: '10 වන භාවය සහ දශා කාල අනුව වගකීම් සහගත තනතුරු, පරිපාලන හෝ කළමනාකරණ ක්ෂේත්‍ර වල සාර්ථකත්වයට සුදුසු පරිසරයක් නිර්මාණය වේ. ස්වයං උත්සාහයෙන් ඉදිරියට යාමට වාසනාව පවතී.',
        confidence: 'ඉහළ විශ්වාසනීයත්වය',
        confidence_level: 'high',
        analysis: {
          house: { number: 10, name_si: 'කර්ම භාවය', strength: 75 },
          dasha: { messages: ['ක්‍රියාත්මක දශාව රැකියා ප්‍රගතියට හිතකරයි'] },
        },
      },
      {
        category: 'wealth',
        category_si: 'ධන සම්පත් සහ ආදායම්',
        prediction: '2 සහ 11 වන භාවයන්හි පිහිටීම් මධ්‍යස්ථ ධන යෝග පෙන්නුම් කරයි. සැලසුම්සහගත ඉතිරිකිරීම් සහ කල්පනාකාරී ආයෝජන මඟින් මූල්‍ය ස්ථාවරත්වය තහවුරු කරගත හැකිය.',
        confidence: 'මධ්‍යම විශ්වාසනීයත්වය',
        confidence_level: 'medium',
        analysis: {
          house: { number: 2, name_si: 'ධන භාවය', strength: 65 },
          dasha: { messages: ['ආදායම් මාර්ග ක්‍රමානුකූලව වර්ධනය වේ'] },
        },
      },
      {
        category: 'health',
        category_si: 'ශරීර සෞඛ්‍යය',
        prediction: 'ලග්නාධිපතිගේ පිහිටීම අනුව සාමාන්‍ය ශරීර ශක්තිය යහපත් වේ. මානසික ආතතිය අවම කර ගැනීම, සමබර ආහාර රටාව සහ සුවබර නින්ද කෙරෙහි අවධානය යොමු කිරීම වැදගත් වේ.',
        confidence: 'ඉහළ විශ්වාසනීයත්වය',
        confidence_level: 'high',
        analysis: {
          house: { number: 1, name_si: 'තනු භාවය', strength: 70 },
          dasha: { messages: ['සෞඛ්‍ය තත්ත්වය පිළිබඳව විශේෂ සැලකිල්ලක් යෝග්‍යයි'] },
        },
      },
      {
        category: 'marriage',
        category_si: 'විවාහය සහ පවුල් ජීවිතය',
        prediction: '7 වන භාවය සහ සිකුරු ග්‍රහ පිහිටීම අනුව පවුලේ සහයෝගය සහ අවබෝධය තුළින් සතුට පවත්වා ගැනීමට හැකි වේ. සහකරු/සහකාරිය සමඟ විවෘත සන්නිවේදනයක් පවත්වා ගැනීම යහපත්ය.',
        confidence: 'මධ්‍යම විශ්වාසනීයත්වය',
        confidence_level: 'medium',
        analysis: {
          house: { number: 7, name_si: 'කලත්‍ර භාවය', strength: 60 },
          dasha: { messages: ['සම්බන්ධතා වල සහයෝගීතාවය වර්ධනය කරගත යුතුය'] },
        },
      },
    ]);

    setTimeline([
      {
        start_display: '2025',
        end_display: '2027',
        planet_si: 'ගුරු / රාහු',
        type_si: 'ශුභ කාලය',
        description_si: 'නව අවස්ථා සහ ජීවිතයේ ප්‍රගතිශීලී තීරණ සඳහා සුදුසු කාලසීමාවකි.',
      },
      {
        start_display: '2027',
        end_display: '2030',
        planet_si: 'ශනි / බුධ',
        type_si: 'ස්ථායිතා කාලය',
        description_si: 'කැපවීමෙන් වැඩකටයුතු කිරීමෙන් දිගුකාලීන ප්‍රතිඵල ලැබෙන අවධියකි.',
      },
    ]);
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
          timezone_offset: formData.timezone_offset,
          timezone_label: formData.timezone_label,
          is_dst: formData.is_dst,
          latitude: formData.latitude,
          longitude: formData.longitude,
          gender: formData.gender,
          kendara_mode: formData.kendaraMode,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.horoscope) {
          setHoroscope(normalizeHoroscopeData(data.horoscope, formData));
          // Set chart style to match form mode preference
          setChartStyle(formData.kendaraMode === 'modern' ? 'modern' : 'traditional');
          // Reset predictions so user can fetch new predictions for this chart
          setPredictions([]);
          setTimeline([]);
        } else {
          // Fallback to local ephemeris
          fallbackToLocal(formData);
        }
      } else {
        fallbackToLocal(formData);
      }
    } catch {
      fallbackToLocal(formData);
    } finally {
      setIsLoading(false);
      // Smooth scroll to report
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
      timezone_offset: formData.timezone_offset,
      timezone_label: formData.timezone_label,
      is_dst: formData.is_dst,
      latitude: formData.latitude,
      longitude: formData.longitude,
      gender: formData.gender,
      kendara_mode: formData.kendaraMode,
    });
    setHoroscope(normalizeHoroscopeData(localChart, formData));
    setChartStyle(formData.kendaraMode === 'modern' ? 'modern' : 'traditional');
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
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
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

        {/* Generated Horoscope Report Section */}
        {horoscope && (
          <div ref={reportRef} className="space-y-6 pt-4 border-t-2 border-amber-900/10">
            {/* Header with Birth Particulars & Print Actions */}
            <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-900/10">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">📜</span>
                    <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                      ඔබේ කේන්දරය ({horoscope.birth_details?.name || 'ජන්මියා'})
                    </h2>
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

              {/* Informational Banner */}
              <div className="mt-4 p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {horoscope.disclaimer_si ||
                    'සම්ප්‍රදායික කේන්දරය පැරණි ජ්‍යෝතිෂ්‍ය සම්ප්‍රදායන්ට සමීප වීම අරමුණු කරගනී. මෙය ලහිරි අයනාංශය සහ ශ්‍රීපති භාව පද්ධතිය අනුව ගණිතමය ලෙස නිවැරදිව සකසා ඇත.'}
                </p>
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
              chartPositions={horoscope.chart_positions}
            />

            {/* Section Tabs: Planetary Table, Panchanga, Dasha, Predictions, Bhavas */}
            <div className="space-y-4">
              <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2 border-b border-stone-200">
                <button
                  onClick={() => setActiveTab('planets')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'planets'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🪐 ග්‍රහ ස්ථාන (Planetary Positions)
                </button>
                <button
                  onClick={() => setActiveTab('dasha')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'dasha'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  ⏳ විමශෝත්තරී දශා (Dasha Timeline)
                </button>
                <button
                  onClick={() => setActiveTab('panchanga')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'panchanga'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  📅 පඤ්චාංගය (Panchanga)
                </button>
                <button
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
                  🔮 අනාවැකි (Predictions)
                </button>
                <button
                  onClick={() => setActiveTab('bhavas')}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === 'bhavas'
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  🏛️ භාව 12 විග්‍රහය (Bhavas)
                </button>
              </div>

              {/* Tab Contents */}
              {activeTab === 'planets' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-600 px-1">
                    <span>ග්‍රහ පිහිටීම්, අංශක, නක්ෂත්‍ර හා නවාංශක තත්ත්වය</span>
                    <span className="font-semibold text-amber-900">ලහිරි අයනාංශය: 23° 51'</span>
                  </div>
                  <PlanetaryTable
                    planets={horoscope.planets}
                    navamsaPlanets={horoscope.navamsa?.planets}
                  />
                </div>
              )}

              {activeTab === 'dasha' && (
                <DashaTimeline
                  periods={horoscope.dasha?.periods}
                  currentMahadasha={horoscope.dasha?.current_mahadasha}
                  currentAntardasha={horoscope.dasha?.current_antardasha}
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
