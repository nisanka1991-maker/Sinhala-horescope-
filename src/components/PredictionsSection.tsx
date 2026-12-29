/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import type { FullHoroscope, PredictionCategory, TimelineEvent } from '../types/astrology';
import {
  Briefcase,
  Coins,
  Heart,
  HeartPulse,
  GraduationCap,
  Sparkles,
  Calendar,
  Home,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Award,
  Compass,
  Star,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  User,
  Store,
  Users,
  Baby,
  Plane,
  Orbit,
  History,
} from 'lucide-react';
import { analyzeEntireHoroscope, type ComprehensiveHoroscopeAnalysis } from '../utils/horoscopePredictions';
import { AISettingsPanel } from './AISettingsPanel';

interface PredictionsSectionProps {
  horoscope?: FullHoroscope;
  predictions?: PredictionCategory[];
  timeline?: TimelineEvent[];
  onLoadPredictions?: () => void;
  isLoading?: boolean;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  personality: User,
  education: GraduationCap,
  career: Briefcase,
  business: Store,
  marriage: Heart,
  wealth: Coins,
  family: Users,
  children: Baby,
  property: Home,
  foreign_travel: Plane,
  health: HeartPulse,
  current_dasha: Clock,
  future_dasha: History,
  current_transits: Orbit,
};

export const PredictionsSection: React.FC<PredictionsSectionProps> = ({
  horoscope,
  predictions = [],
  timeline = [],
  onLoadPredictions,
  isLoading = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showAllYogas, setShowAllYogas] = useState(false);

  // Compute rich horoscope synthesis
  const analysis: ComprehensiveHoroscopeAnalysis | null = useMemo(() => {
    if (!horoscope) return null;
    return analyzeEntireHoroscope(horoscope).summary;
  }, [horoscope]);

  const hasData = (predictions && predictions.length > 0) || Boolean(analysis);

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-7 shadow-xs space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-amber-900/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl">🔮</span>
            <h3 className="text-lg sm:text-xl font-bold text-stone-900">
              ජ්‍යෝතිෂ්‍ය පලාපල සහ අනාවැකි විස්තරය (Horoscope Predictions)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            සමස්ත කේන්දරයේ ලග්නය, 12 භාව, ග්‍රහ බල, විශේෂ යෝග, කුජ දෝෂය සහ විමශෝත්තරී දශා පදනම් කරගත් ගැඹුරු විග්‍රහය
          </p>
        </div>

        {onLoadPredictions && (
          <button
            type="button"
            onClick={onLoadPredictions}
            disabled={isLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-800 hover:to-amber-950 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50 self-start sm:self-center shrink-0"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300" />
            )}
            <span>{predictions.length > 0 ? 'පලාපල නැවත ගණනය කරන්න' : '🔮 අනාවැකි ලබාගන්න'}</span>
          </button>
        )}
      </div>

      {/* Main Content Area */}
      {hasData ? (
        <div className="space-y-6">
          {/* 1. Overall Horoscope Synthesis Banner */}
          {analysis && (
            <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50/40 rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-900/10">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-700 fill-amber-700" />
                  <h4 className="font-bold text-base sm:text-lg text-amber-950">
                    සමස්ත කේන්දර විග්‍රහය සහ පෞරුෂ මූලික සාරාංශය
                  </h4>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg border border-amber-200">
                    ලග්නය: {analysis.lagnaName} ({analysis.lagnaLord} හිමි)
                  </span>
                  <span className="px-2.5 py-1 bg-stone-100 text-stone-800 rounded-lg border border-stone-200">
                    ජන්ම රාශිය: {analysis.chandraRashi} ({analysis.chandraNakshatra} නැකත)
                  </span>
                </div>
              </div>

              {/* Main Destiny Text */}
              <div className="p-4 bg-white/90 rounded-xl border border-amber-200/70 text-xs sm:text-sm text-stone-800 leading-relaxed space-y-2">
                <p className="font-medium text-stone-900">
                  {analysis.overallVerdict}
                </p>
                <p className="text-stone-600 text-xs">
                  {analysis.lagnaTraits} {analysis.chandraTraits}
                </p>
              </div>

              {/* Kendra & Trikona House Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/60 text-xs">
                  <div className="font-bold text-amber-950 mb-1 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-amber-700" />
                    <span>කේන්ද්‍රස්ථාන (1, 4, 7, 10 - ජීවන කුළුණු)</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">
                    {analysis.kendraSummary}
                  </p>
                </div>

                <div className="p-3.5 bg-orange-50/80 rounded-xl border border-orange-200/60 text-xs">
                  <div className="font-bold text-orange-950 mb-1 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-orange-700" />
                    <span>ත්‍රිකෝණස්ථාන (1, 5, 9 - පුණ්‍ය හා භාග්‍යස්ථාන)</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">
                    {analysis.trikonaSummary}
                  </p>
                </div>
              </div>

              {/* Kuja Dosha & Erashtaka Evaluation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* Kuja Dosha Card */}
                <div className={`p-3.5 rounded-xl border text-xs ${
                  analysis.kujaDosha.hasDosha && !analysis.kujaDosha.isCancelled
                    ? 'bg-rose-50/90 border-rose-200 text-rose-950'
                    : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                }`}>
                  <div className="flex items-center justify-between mb-1.5 font-bold">
                    <div className="flex items-center gap-1.5">
                      {analysis.kujaDosha.hasDosha && !analysis.kujaDosha.isCancelled ? (
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      )}
                      <span>කුජ දෝෂ විග්‍රහය (Bhauma Dosha)</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      analysis.kujaDosha.isCancelled
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : analysis.kujaDosha.hasDosha
                        ? 'bg-rose-100 text-rose-900 border border-rose-300'
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}>
                      {analysis.kujaDosha.isCancelled ? 'දෝෂය භංගයි' : analysis.kujaDosha.severity}
                    </span>
                  </div>
                  <p className="text-stone-700 leading-relaxed mb-2">
                    {analysis.kujaDosha.description}
                  </p>
                  <div className="pt-2 border-t border-amber-900/10 text-[11px] text-stone-600 flex items-start gap-1">
                    <span className="font-semibold text-amber-900 shrink-0">ශාන්තිය:</span>
                    <span>{analysis.kujaDosha.remedy}</span>
                  </div>
                </div>

                {/* Erashtaka Card */}
                <div className={`p-3.5 rounded-xl border text-xs ${
                  analysis.erashtaka.hasErashtaka
                    ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                    : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                }`}>
                  <div className="flex items-center justify-between mb-1.5 font-bold">
                    <div className="flex items-center gap-1.5">
                      {analysis.erashtaka.hasErashtaka ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                      <span>ශනි ඒරාෂ්ටක තත්ත්වය (Saturn Transit)</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      analysis.erashtaka.hasErashtaka
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}>
                      {analysis.erashtaka.type}
                    </span>
                  </div>
                  <p className="text-stone-700 leading-relaxed mb-2">
                    {analysis.erashtaka.description}
                  </p>
                  <div className="pt-2 border-t border-amber-900/10 text-[11px] text-stone-600 flex items-start gap-1">
                    <span className="font-semibold text-amber-900 shrink-0">ශාන්තිය:</span>
                    <span>{analysis.erashtaka.remedy}</span>
                  </div>
                </div>
              </div>

              {/* Special Yogas */}
              {analysis.yogas.length > 0 && (
                <div className="p-4 bg-white rounded-xl border border-amber-200/60">
                  <div className="flex items-center justify-between mb-2.5">
                    <h5 className="font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>කේන්දරයේ පිහිටි සුවිශේෂී යෝග ({analysis.yogas.length})</span>
                    </h5>
                    {analysis.yogas.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setShowAllYogas(!showAllYogas)}
                        className="text-xs text-amber-800 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>{showAllYogas ? 'කෙටි කරන්න' : 'සියල්ල බලන්න'}</span>
                        {showAllYogas ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {(showAllYogas ? analysis.yogas : analysis.yogas.slice(0, 2)).map((yoga, yIdx) => (
                      <div key={yIdx} className="p-3 bg-amber-50/50 rounded-lg border border-amber-100 text-xs">
                        <div className="font-bold text-amber-950 mb-1 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                          <span>{yoga.name}</span>
                        </div>
                        <p className="text-stone-600 mb-1">{yoga.description}</p>
                        <p className="text-amber-900 font-medium text-[11px]">✦ {yoga.effect}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Current Active Dasha Summary */}
              <div className="p-4 bg-gradient-to-r from-amber-100/70 to-orange-100/60 rounded-xl border border-amber-300/80 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2 font-bold text-amber-950">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-800" />
                    <span className="text-sm">
                      වර්තමාන දශා පලාපලය: {analysis.currentDashaSummary.mahadasha} මහ දශාව ({analysis.currentDashaSummary.antardasha} අතුරු දශාව)
                    </span>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 bg-white/90 rounded-full text-amber-900 border border-amber-200">
                    {analysis.currentDashaSummary.period}
                  </span>
                </div>
                <p className="text-stone-800 leading-relaxed mb-1.5 font-medium">
                  {analysis.currentDashaSummary.influence}
                </p>
                <p className="text-amber-950 text-[11px] bg-white/60 p-2 rounded-lg border border-amber-200/50">
                  💡 <strong>උපදෙස:</strong> {analysis.currentDashaSummary.advice}
                </p>
              </div>
            </div>
          )}

          {/* 2. Categorized Predictions (Career, Wealth, Marriage, Health, Education, Property) */}
          <div>
            <h4 className="font-bold text-sm sm:text-base text-stone-900 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-700" />
              <span>සවිස්තරාත්මක ක්ෂේත්‍රමය අනාවැකි (In-Depth Life Domain Readings)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {predictions.map((p, idx) => {
                const Icon = CATEGORY_ICONS[p.category] || Sparkles;
                const isSelected = selectedCategory === p.category;

                let confBg = 'bg-stone-100 text-stone-700 border-stone-200';
                if (p.confidence_level === 'high' || p.confidence?.includes('ඉහළ')) {
                  confBg = 'bg-emerald-100 text-emerald-800 border-emerald-300';
                } else if (p.confidence_level === 'medium' || p.confidence?.includes('මධ්‍යම')) {
                  confBg = 'bg-amber-100 text-amber-800 border-amber-300';
                }

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedCategory(isSelected ? null : p.category)}
                    className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50/90 border-amber-600/70 shadow-sm'
                        : 'bg-white border-stone-200 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-stone-900 text-sm sm:text-base">
                          {p.category_si}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${confBg}`}>
                        {p.confidence}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                      {p.prediction}
                    </p>

                    {p.factors && p.factors.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-amber-900/10 flex flex-wrap gap-1.5">
                        {p.factors.map((factor, fIdx) => (
                          <span
                            key={fIdx}
                            className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] sm:text-[11px] border border-stone-200"
                          >
                            {factor}
                          </span>
                        ))}
                      </div>
                    )}

                    {p.analysis?.dasha?.messages && p.analysis.dasha.messages.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-amber-900/10 text-xs text-amber-900 font-medium flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{p.analysis.dasha.messages[0]}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Gochara Transit Snapshot Table */}
          {analysis?.transits && (
            <div className="p-4 sm:p-5 bg-white rounded-2xl border border-amber-900/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-sm sm:text-base text-stone-900 flex items-center gap-2">
                  <Orbit className="w-4 h-4 text-amber-700" />
                  <span>වර්තමාන ග්‍රහ ගෝචර සටහන (Live Gochara Transits)</span>
                </h4>
                <span className="text-[11px] font-mono text-stone-500">
                  {analysis.transits.calculated_for_utc.replace('T', ' ').slice(0, 16)} UTC • අයනාංශය {analysis.transits.ayanamsa_value.toFixed(2)}°
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
                    <tr>
                      <th className="py-2 px-3">ග්‍රහයා</th>
                      <th className="py-2 px-3">ගෝචර රාශිය</th>
                      <th className="py-2 px-3">අංශකය</th>
                      <th className="py-2 px-3">නක්ෂත්‍රය</th>
                      <th className="py-2 px-3">ලග්නයෙන්</th>
                      <th className="py-2 px-3">සඳුගෙන්</th>
                      <th className="py-2 px-3">ගමන</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-900/10">
                    {Object.values(analysis.transits.planets).map((tp) => (
                      <tr key={tp.name_en} className="hover:bg-amber-50/40">
                        <td className="py-2 px-3 font-semibold text-stone-900">{tp.name_si}</td>
                        <td className="py-2 px-3 text-stone-800">{tp.rashi_name_si}</td>
                        <td className="py-2 px-3 font-mono text-stone-600">{tp.degree_in_rashi.toFixed(2)}°</td>
                        <td className="py-2 px-3 text-stone-700">{tp.nakshatra_name_si}</td>
                        <td className="py-2 px-3 font-semibold text-amber-900">{tp.house_from_lagna} වැන්න</td>
                        <td className="py-2 px-3 font-semibold text-indigo-900">{tp.house_from_moon} වැන්න</td>
                        <td className="py-2 px-3">
                          {tp.retrograde ? (
                            <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">වක්‍ර</span>
                          ) : (
                            <span className="text-stone-500">සෘජු</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. Auspicious Guide & Planetary Remedies */}
          {analysis?.auspiciousGuide && (
            <div className="p-4 sm:p-5 bg-stone-900 text-amber-100 rounded-2xl border border-amber-500/30 space-y-3">
              <h4 className="font-bold text-sm sm:text-base text-amber-300 flex items-center gap-2">
                <span>💎</span>
                <span>ඔබගේ කේන්දරයට සුබ යෝග්‍යතා සහ ශාන්ති කර්ම (Auspicious Guidance & Remedies)</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                  <div className="text-stone-400 text-[11px] mb-1">සුබ දවස සහ දිශාව</div>
                  <div className="font-bold text-white">{analysis.auspiciousGuide.luckyDay}</div>
                  <div className="text-amber-300 text-[11px] mt-0.5">{analysis.auspiciousGuide.luckyDirection}</div>
                </div>
                <div className="p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                  <div className="text-stone-400 text-[11px] mb-1">සුබ වර්ණ & අංක</div>
                  <div className="font-bold text-white">{analysis.auspiciousGuide.luckyColors.join(', ')}</div>
                  <div className="text-amber-300 text-[11px] mt-0.5">අංක: {analysis.auspiciousGuide.luckyNumbers.join(', ')}</div>
                </div>
                <div className="p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                  <div className="text-stone-400 text-[11px] mb-1">ජයග්‍රාහී මැණික</div>
                  <div className="font-bold text-white">{analysis.auspiciousGuide.luckyGem}</div>
                  <div className="text-amber-300 text-[11px] mt-0.5">සුබ හෝරාවෙන් පලඳින්න</div>
                </div>
                <div className="p-3 bg-stone-800/80 rounded-xl border border-stone-700">
                  <div className="text-stone-400 text-[11px] mb-1">පින් දිය යුතු දෙවියන්</div>
                  <div className="font-bold text-white">{analysis.auspiciousGuide.deity}</div>
                  <div className="text-amber-300 text-[11px] mt-0.5">{analysis.auspiciousGuide.bodhiPoojaItem}</div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Life Event Timeline Forecast */}
          {timeline && timeline.length > 0 && (
            <div className="p-4 sm:p-5 bg-amber-50/50 rounded-xl border border-amber-200/60">
              <h4 className="font-bold text-sm sm:text-base text-amber-950 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-700" />
                <span>ඉදිරි කාල පරිච්ඡේද විග්‍රහය (Timeline Forecast of Future Years)</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {timeline.map((evt, eIdx) => (
                  <div key={eIdx} className="p-3.5 bg-white rounded-xl border border-stone-200 text-xs space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between text-amber-900 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-700" />
                        <span>{evt.start_display} → {evt.end_display}</span>
                      </span>
                      <span className="px-2 py-0.5 bg-amber-100 rounded-full text-[10px] text-amber-900 font-semibold border border-amber-200">
                        {evt.planet_si}
                      </span>
                    </div>
                    <div className="font-semibold text-stone-800 text-xs sm:text-sm">
                      {evt.type_si}
                    </div>
                    <p className="text-stone-600 leading-relaxed text-[11px] sm:text-xs">
                      {evt.description_si}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional Multi-Platform AI Reading */}
          {horoscope && <AISettingsPanel horoscope={horoscope} />}

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-stone-700 text-center leading-relaxed">
            ⚠️ <strong>සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය අවවාදය:</strong>{' '}
            {analysis?.disclaimer ||
              'මෙම පලාපල සටහන සම්ප්‍රදායික වෛදික ජ්‍යෝතිෂ්‍ය නියමයන්ට අනුව සකස් කරන ලද්දකි. මෙය විද්‍යාත්මකව තහවුරු කළ කරුණු, වෛද්‍ය රෝග විනිශ්චයක්, නීති උපදෙසක් හෝ මූල්‍ය සහතිකයක් නොවේ.'}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 px-4 bg-white rounded-xl border border-dashed border-amber-900/20 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 flex items-center justify-center text-amber-800 shadow-xs">
            <Sparkles className="w-7 h-7 animate-pulse text-amber-700" />
          </div>
          <div>
            <h4 className="font-bold text-base sm:text-lg text-stone-900 mb-1">
              සමස්ත කේන්දර පලාපල වාර්තාව සූදානම්
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 max-w-lg mx-auto">
              ඔබගේ ජන්ම ලග්නය, 12 භාව, ග්‍රහ පිහිටීම්, සුවිශේෂී යෝග, කුජ දෝෂය, ඒරාෂ්ටක තත්ත්වය සහ විමශෝත්තරී දශා පදනම් කරගත් ගැඹුරු අනාවැකි විස්තරයක් ලබා ගැනීමට පහත බොත්තම ඔබන්න.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadPredictions}
            disabled={isLoading}
            className="px-6 py-3 bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-800 hover:to-amber-950 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300" />
            )}
            <span>🔮 අනාවැකි ලබාගන්න</span>
          </button>
        </div>
      )}
    </div>
  );
};
