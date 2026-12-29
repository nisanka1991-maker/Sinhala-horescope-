/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { calculateCurrentTransits } from '../utils/ephemeris';
import { analyzeEntireHoroscope } from '../utils/horoscopePredictions';
import { ChartTraditional } from './ChartTraditional';
import { ChartModern } from './ChartModern';
import { Orbit, AlertTriangle, CheckCircle2, Calendar, Sparkles } from 'lucide-react';
import { PLANET_SHORT_SI } from '../utils/astrology';

interface GocharaPanelProps {
  horoscope: FullHoroscope;
  chartStyle: 'traditional' | 'modern';
  onChartStyleChange: (style: 'traditional' | 'modern') => void;
}

const HOUSE_TRANSIT_NOTES: Record<string, Record<number, string>> = {
  Saturn: {
    1: 'ජන්ම ශනි (ඒරාෂ්ටක මැද) — වගකීම්, ඉවසීම සහ දිගුකාලීන සැලසුම් අවශ්‍යයි.',
    2: 'ඒරාෂ්ටක අවසන් කොටස — මූල්‍ය විනය සහ පවුලේ කතාබහේ ප්‍රවේශම වැදගත්.',
    3: 'උපචය ශනි — උත්සාහයෙන් ජය, ධෛර්යය සහ කෙටි ගමන් වලින් ප්‍රතිලාභ.',
    4: 'අර්ධාෂ්ටම ශනි — නිවාස, මව සහ මනසේ සැනසීම ගැන වැඩි අවධානයක් යොමු කරන්න.',
    6: 'ශුභ ගෝචරය — බාධා ජයගැනීම, රැකියා ස්ථාවරත්වය සහ තරගකාරී ජයග්‍රහණ.',
    8: 'අෂ්ටම ශනි — සෞඛ්‍යය, අනපේක්ෂිත වියදම් සහ වාහන/ගමන් වලදී ප්‍රවේශම් වන්න.',
    10: 'වෘත්තීය වගකීම් වැඩි වන කාලයක්; කැපවීමෙන් ස්ථාවර ප්‍රතිඵල ලැබේ.',
    11: 'අති ශුභ ගෝචරය — ආදායම්, ජාලකරණය සහ දිගුකාලීන අරමුණු ඉටුවීම.',
    12: 'ඒරාෂ්ටක ආරම්භය — වියදම් පාලනය, විවේකය සහ විදේශ/ආධ්‍යාත්මික කටයුතු.',
  },
  Jupiter: {
    2: 'ධන, පවුල් සමගිය සහ අධ්‍යාපනික දියුණුවට ඉතා සුබ ගෝචරයකි.',
    5: 'බුද්ධිය, දරු සම්පත්, නිර්මාණශීලීත්වය සහ අධ්‍යයන ජයග්‍රහණ.',
    7: 'විවාහ, හවුල් ව්‍යාපාර සහ සමාජ සබඳතා වලට අතිශය හිතකරයි.',
    9: 'භාග්‍යය, උසස් අධ්‍යාපනය, විදේශ ගමන් සහ ගුරු ආශිර්වාදය.',
    11: 'ආදායම් වර්ධනය, මිතුරු උදව් සහ අපේක්ෂා සාර්ථක වන කාලය.',
    6: 'වියදම් සහ සෞඛ්‍ය විනය පවත්වා ගනිමින් කටයුතු කරන්න.',
    8: 'පර්යේෂණ හා ආධ්‍යාත්මික වැඩ වලට සුදුසුයි; විශාල අවදානම් අඩු කරන්න.',
    12: 'වියදම් වැඩි විය හැකි වුවද විදේශ හා පුණ්‍ය කටයුතු වලට සුබයි.',
  },
};

export const GocharaPanel: React.FC<GocharaPanelProps> = ({
  horoscope,
  chartStyle,
  onChartStyleChange,
}) => {
  const [targetDate, setTargetDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const referenceDate = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (targetDate === todayIso) return new Date();
    const [y, m, d] = targetDate.split('-').map(Number);
    return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 6, 30, 0));
  }, [targetDate]);

  const transits = useMemo(
    () =>
      calculateCurrentTransits(
        horoscope.lagna.rashi,
        horoscope.chandra_lagna.rashi,
        referenceDate,
        horoscope.metadata?.node_mode || 'mean'
      ),
    [horoscope, referenceDate]
  );

  const erashtaka = useMemo(() => analyzeEntireHoroscope(horoscope).summary.erashtaka, [horoscope]);

  // Build chartPositions for rendering the live Gochara Rashi chart
  const gocharaPositions = useMemo(() => {
    const pos: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>> = {};
    for (const p of Object.values(transits.planets)) {
      const key = String(p.rashi);
      if (!pos[key]) pos[key] = [];
      pos[key].push({
        planet: p.name_en,
        planet_si: p.name_si,
        short_si: PLANET_SHORT_SI[p.name_en] || p.name_si.slice(0, 2),
      });
    }
    return pos;
  }, [transits]);

  const gocharaPlanetsMap = useMemo(() => {
    const map: Record<string, any> = {};
    for (const p of Object.values(transits.planets)) {
      map[p.name_en] = {
        ...p,
        house_sripati: p.house_from_lagna,
        house_whole_sign: p.house_from_lagna,
      };
    }
    return map;
  }, [transits]);

  const saturnH = transits.planets.Saturn?.house_from_moon;
  const jupiterH = transits.planets.Jupiter?.house_from_moon;
  const rahuH = transits.planets.Rahu?.house_from_moon;
  const ketuH = transits.planets.Ketu?.house_from_moon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
              <Orbit className="w-6 h-6 text-amber-700" />
              <span>ග්‍රහ ගෝචරය (Gochara Transits)</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              <strong>{horoscope.birth_details?.name || 'ඔබගේ කේන්දරය'}</strong> — ලග්නය ({horoscope.lagna.rashi_name_si}) සහ චන්ද්‍ර රාශිය ({horoscope.chandra_lagna.rashi_name_si}) අනුව සජීවී ග්‍රහ ගමන
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-700" />
            <label htmlFor="gochara-date" className="text-xs font-semibold text-stone-700">
              දිනය:
            </label>
            <input
              id="gochara-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="px-3 py-1.5 bg-white border border-stone-300 rounded-xl text-xs font-medium text-stone-900 focus:ring-2 focus:ring-amber-600 outline-hidden"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
          <span>
            <strong>UTC:</strong>{' '}
            <span className="font-mono">{transits.calculated_for_utc.replace('T', ' ').slice(0, 16)}Z</span>
          </span>
          <span>•</span>
          <span>
            <strong>ලහිරි අයනාංශය:</strong> {transits.ayanamsa_value.toFixed(4)}°
          </span>
          <span>•</span>
          <span>
            <strong>රාහු/කේතු:</strong> {horoscope.metadata?.node_mode === 'true' ? 'සත්‍ය රාහු (True)' : 'මධ්‍යම රාහු (Mean)'}
          </span>
        </div>

        {/* Erashtaka / Sade Sati Highlight */}
        <div
          className={`p-4 rounded-xl border text-xs sm:text-sm ${
            erashtaka.hasErashtaka
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 font-bold">
            <span className="flex items-center gap-1.5">
              {erashtaka.hasErashtaka ? (
                <AlertTriangle className="w-4 h-4 text-amber-700" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              )}
              <span>ශනි ඒරාෂ්ටක තත්ත්වය (සඳුගෙන් ශනි {saturnH} වැන්නේ)</span>
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/80 border border-amber-200">
              {erashtaka.type}
            </span>
          </div>
          <p className="text-stone-700 text-xs leading-relaxed">{erashtaka.description}</p>
        </div>

        {/* Slow Planet Key Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-white border border-stone-200">
            <div className="font-bold text-stone-900 mb-1">
              ශනි (Saturn) — {transits.planets.Saturn?.rashi_name_si}
            </div>
            <div className="text-amber-900 font-semibold mb-1">
              ලග්නයෙන් {transits.planets.Saturn?.house_from_lagna} • සඳුගෙන් {saturnH} වැන්නේ
            </div>
            <p className="text-stone-600 leading-relaxed">
              {HOUSE_TRANSIT_NOTES.Saturn[saturnH] || 'ස්ථාවර උත්සාහය හා ක්‍රමානුකූලව කටයුතු කිරීම සුදුසුයි.'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-stone-200">
            <div className="font-bold text-stone-900 mb-1">
              ගුරු (Jupiter) — {transits.planets.Jupiter?.rashi_name_si}
            </div>
            <div className="text-emerald-900 font-semibold mb-1">
              ලග්නයෙන් {transits.planets.Jupiter?.house_from_lagna} • සඳුගෙන් {jupiterH} වැන්නේ
            </div>
            <p className="text-stone-600 leading-relaxed">
              {HOUSE_TRANSIT_NOTES.Jupiter[jupiterH] || 'දැනුම, අවබෝධය හා නව අවස්ථා වර්ධනය කරගැනීමට හොඳ කාලයක්.'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-stone-200">
            <div className="font-bold text-stone-900 mb-1">
              රාහු (Rahu) — {transits.planets.Rahu?.rashi_name_si}
            </div>
            <div className="text-purple-900 font-semibold mb-1">
              ලග්නයෙන් {transits.planets.Rahu?.house_from_lagna} • සඳුගෙන් {rahuH} වැන්නේ
            </div>
            <p className="text-stone-600 leading-relaxed">
              අභිලාෂ, නව තාක්ෂණ/විදේශ අවස්ථා සහ ක්ෂණික වෙනස්කම් වලදී සමබර තීරණ ගන්න.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-stone-200">
            <div className="font-bold text-stone-900 mb-1">
              කේතු (Ketu) — {transits.planets.Ketu?.rashi_name_si}
            </div>
            <div className="text-indigo-900 font-semibold mb-1">
              ලග්නයෙන් {transits.planets.Ketu?.house_from_lagna} • සඳුගෙන් {ketuH} වැන්නේ
            </div>
            <p className="text-stone-600 leading-relaxed">
              අධ්‍යාත්මික සිතුවිලි, අතහැරීම හා ගැඹුරු පර්යේෂණ කටයුතු වලට හිතකරය.
            </p>
          </div>
        </div>
      </div>

      {/* Side-by-Side Natal vs Gochara Chart */}
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700" />
            <span>ජන්ම කේන්දරය vs ගෝචර කේන්දරය (Natal vs Live Transit)</span>
          </h3>
          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onChartStyleChange('traditional')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'traditional' ? 'bg-amber-900 text-white' : 'text-stone-700'
              }`}
            >
              සම්ප්‍රදායික
            </button>
            <button
              type="button"
              onClick={() => onChartStyleChange('modern')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'modern' ? 'bg-amber-900 text-white' : 'text-stone-700'
              }`}
            >
              නවීන
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex justify-center">
            {chartStyle === 'traditional' ? (
              <ChartTraditional
                title="ජන්ම රාශි කේන්දරය (Natal D1)"
                chartPositions={horoscope.chart_positions}
                planets={horoscope.planets}
                lagnaRashi={horoscope.lagna.rashi}
                centerLabel={horoscope.lagna.rashi_name_si}
              />
            ) : (
              <ChartModern
                title="ජන්ම රාශි කේන්දරය (Natal D1)"
                chartPositions={horoscope.chart_positions}
                planets={horoscope.planets}
                lagnaRashi={horoscope.lagna.rashi}
                centerLabel={horoscope.lagna.rashi_name_si}
              />
            )}
          </div>
          <div className="flex justify-center">
            {chartStyle === 'traditional' ? (
              <ChartTraditional
                title={`ගෝචර කේන්දරය (${targetDate})`}
                chartPositions={gocharaPositions}
                planets={gocharaPlanetsMap}
                lagnaRashi={horoscope.lagna.rashi}
                centerLabel={`ගෝචර`}
              />
            ) : (
              <ChartModern
                title={`ගෝචර කේන්දරය (${targetDate})`}
                chartPositions={gocharaPositions}
                planets={gocharaPlanetsMap}
                lagnaRashi={horoscope.lagna.rashi}
                centerLabel={`ගෝචර`}
              />
            )}
          </div>
        </div>
      </div>

      {/* Detailed Gochara Table */}
      <div className="bg-white rounded-2xl border border-amber-900/15 p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-base text-stone-900">සියලු ග්‍රහයින්ගේ ගෝචර වගුව</h3>
        <div className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
              <tr>
                <th className="py-2.5 px-3">ග්‍රහයා</th>
                <th className="py-2.5 px-3">ගෝචර රාශිය</th>
                <th className="py-2.5 px-3">අංශකය</th>
                <th className="py-2.5 px-3">නක්ෂත්‍රය</th>
                <th className="py-2.5 px-3">ලග්නයෙන්</th>
                <th className="py-2.5 px-3">සඳුගෙන්</th>
                <th className="py-2.5 px-3">ගමන</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/10">
              {Object.values(transits.planets).map((tp) => (
                <tr key={tp.name_en} className="hover:bg-amber-50/40">
                  <td className="py-2.5 px-3 font-semibold text-stone-900">{tp.name_si}</td>
                  <td className="py-2.5 px-3 text-stone-800">{tp.rashi_name_si}</td>
                  <td className="py-2.5 px-3 font-mono text-stone-600">{tp.degree_in_rashi.toFixed(2)}°</td>
                  <td className="py-2.5 px-3 text-stone-700">{tp.nakshatra_name_si}</td>
                  <td className="py-2.5 px-3 font-semibold text-amber-900">{tp.house_from_lagna} වැන්න</td>
                  <td className="py-2.5 px-3 font-semibold text-indigo-900">{tp.house_from_moon} වැන්න</td>
                  <td className="py-2.5 px-3">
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
    </div>
  );
};
