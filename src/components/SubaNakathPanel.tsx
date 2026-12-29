/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { calculateSubaNakathForecast } from '../utils/vedic/subaNakath';
import { Star, CheckCircle2, AlertTriangle, XCircle, Filter } from 'lucide-react';

interface SubaNakathPanelProps {
  horoscope: FullHoroscope;
}

const ACTIVITY_FILTERS = [
  { id: 'all', label: 'සියලුම දින' },
  { id: 'good_only', label: 'සුබ දින පමණි' },
  { id: 'ව්‍යාපාර / ආයෝජන', label: 'ව්‍යාපාර' },
  { id: 'ගමන් බිමන්', label: 'ගමන් බිමන්' },
  { id: 'අධ්‍යාපන / අකුරු කියවීම', label: 'අධ්‍යාපන' },
  { id: 'විවාහ / මංගල කතාබහ', label: 'විවාහ' },
  { id: 'නිවාස / දේපළ', label: 'නිවාස / දේපළ' },
];

export const SubaNakathPanel: React.FC<SubaNakathPanelProps> = ({ horoscope }) => {
  const [filter, setFilter] = useState<string>('all');
  const [days, setDays] = useState<number>(14);

  const natalNakNum = useMemo(() => {
    const fromP = horoscope.panchanga?.nakshatra?.nakshatra_num;
    if (typeof fromP === 'number') return fromP;
    const moonLon = horoscope.planets?.Moon?.longitude ?? 0;
    return Math.floor(moonLon / (360 / 27)) + 1;
  }, [horoscope]);

  const forecast = useMemo(
    () =>
      calculateSubaNakathForecast(
        natalNakNum,
        horoscope.chandra_lagna.rashi,
        horoscope.lagna.rashi,
        horoscope.metadata?.node_mode || 'mean',
        new Date(),
        days
      ),
    [natalNakNum, horoscope, days]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return forecast;
    if (filter === 'good_only') {
      return forecast.filter((d) => d.overallRating === 'excellent' || d.overallRating === 'good');
    }
    return forecast.filter((d) => d.bestActivities_si.includes(filter));
  }, [forecast, filter]);

  const goodDaysCount = forecast.filter((d) => d.overallRating === 'excellent' || d.overallRating === 'good').length;

  return (
    <div className="space-y-6">
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
              <Star className="w-6 h-6 text-amber-700" />
              <span>සුබ නැකත් හා තාරා බල (Personal Suba Nakath)</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              ඔබගේ ජන්ම නැකත ({horoscope.chandra_lagna.nakshatra_name_si}) සහ චන්ද්‍ර රාශිය ({horoscope.chandra_lagna.rashi_name_si}) අනුව තාරා බලය + චන්ද්‍ර බලය ගණනය කළ ඉදිරි දින {days}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold">
              සුබ දින {goodDaysCount}/{days}
            </span>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="px-2.5 py-1.5 bg-white border border-stone-300 rounded-xl text-xs font-semibold"
              aria-label="දින ගණන"
            >
              <option value={7}>දින 7</option>
              <option value={14}>දින 14</option>
              <option value={30}>දින 30</option>
            </select>
          </div>
        </div>

        {/* Activity Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-stone-500" />
          {ACTIVITY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filter === f.id
                  ? 'bg-amber-900 text-white shadow-2xs'
                  : 'bg-white text-stone-700 border border-stone-200 hover:bg-amber-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-dashed border-stone-300 text-xs text-stone-600">
            මෙම පෙරහනට ගැලපෙන දින නොමැත. &quot;සියලුම දින&quot; හෝ දින 30 තෝරන්න.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((item) => {
              const tone =
                item.overallRating === 'excellent'
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                  : item.overallRating === 'good'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                  : item.overallRating === 'avoid'
                  ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                  : 'bg-white border-stone-200 text-stone-900';
              const Icon =
                item.overallRating === 'excellent' || item.overallRating === 'good'
                  ? CheckCircle2
                  : item.overallRating === 'avoid'
                  ? XCircle
                  : AlertTriangle;

              return (
                <div key={item.dateIso} className={`p-4 rounded-xl border text-xs space-y-2 ${tone}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm font-mono">{item.displayDate_si}</div>
                      <div className="text-[11px] opacity-80">{item.vara_si} • {item.tithi_si}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold border border-black/10 shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.overallLabel_si} ({item.score})</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-1 border-t border-black/10">
                    <span>
                      <strong>නැකත:</strong> {item.nakshatra_si}
                    </span>
                    <span>
                      <strong>සඳු:</strong> {item.moon_rashi_si} ({item.chandraBalaHouse} වැන්න)
                    </span>
                  </div>

                  <div className="text-[11px] font-semibold">
                    {item.taraBala.name_si} —{' '}
                    <span className="font-normal opacity-90">{item.taraBala.meaning_si}</span>
                  </div>

                  {item.bestActivities_si.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.bestActivities_si.map((act) => (
                        <span
                          key={act}
                          className="px-2 py-0.5 rounded-md bg-white/90 border border-emerald-200 text-emerald-900 text-[10px] font-semibold"
                        >
                          ✓ {act}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.avoidNote_si && (
                    <div className="text-[10px] text-rose-900 bg-white/70 p-1.5 rounded-lg border border-rose-200/70">
                      {item.avoidNote_si}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-stone-700 text-center">
          ⚠️ සෑම දිනයකම පෙ.ව. 09:00 (Asia/Colombo) ගෝචර තත්ත්වය මත ගණනය කරන ලදී. ප්‍රධාන සුබ කටයුතු (විවාහ, නිවාස ආරම්භ) සඳහා නිශ්චිත ලග්න මුහුර්තය හා රාහු කාලයද සලකා බලන්න.
        </div>
      </div>
    </div>
  );
};
