/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { NAKSHATRA_DATA, RASHI_NAMES_SI } from '../utils/astrology';
import { calculateLocalHoroscope } from '../utils/ephemeris';
import { calculatePorondam } from '../utils/vedic/porondam';
import { Heart, CheckCircle2, AlertTriangle, XCircle, Sparkles } from 'lucide-react';

interface PorondamPanelProps {
  horoscope: FullHoroscope;
}

export const PorondamPanel: React.FC<PorondamPanelProps> = ({ horoscope }) => {
  const [inputMode, setInputMode] = useState<'birth' | 'direct'>('birth');
  const [partnerName, setPartnerName] = useState<string>('සහකරු / සහකාරිය');
  const [partnerDate, setPartnerDate] = useState<string>('1992-09-18');
  const [partnerTime, setPartnerTime] = useState<string>('08:15');
  const [partnerNak, setPartnerNak] = useState<number>(13); // Hasta default
  const [partnerPada, setPartnerPada] = useState<number>(1);
  const [partnerRashi, setPartnerRashi] = useState<number>(6); // Kanya default
  const [partnerKuja, setPartnerKuja] = useState<boolean>(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const p1KujaActive = useMemo(() => {
    const kuja = (horoscope.yogas || []).find((y) => y.id === 'kuja_dosha');
    return Boolean(kuja && !kuja.is_cancelled);
  }, [horoscope.yogas]);

  const p1NakNum = useMemo(() => {
    const fromPanchanga = horoscope.panchanga?.nakshatra?.nakshatra_num;
    if (typeof fromPanchanga === 'number') return fromPanchanga;
    const moonLon = horoscope.planets?.Moon?.longitude ?? 0;
    return Math.floor(moonLon / (360 / 27)) + 1;
  }, [horoscope]);

  const report = useMemo(() => {
    setCalcError(null);
    let p2Nak = partnerNak;
    let p2Pada = partnerPada;
    let p2Rashi = partnerRashi;
    let p2Kuja = partnerKuja;

    if (inputMode === 'birth') {
      try {
        const partnerChart = calculateLocalHoroscope({
          name: partnerName || 'සහකරු',
          birth_date: partnerDate,
          birth_time: partnerTime,
          place_name: 'කොළඹ',
          country: 'Sri Lanka',
          country_si: 'ශ්‍රී ලංකාව',
          timezone_iana: 'Asia/Colombo',
          latitude: 6.9271,
          longitude: 79.8612,
          gender: horoscope.birth_details?.gender === 'male' ? 'female' : 'male',
          kendara_mode: 'traditional',
          house_system: (['sripati', 'whole_sign', 'equal'].includes(horoscope.metadata?.house_system || '')
            ? horoscope.metadata?.house_system
            : 'sripati') as 'sripati' | 'whole_sign' | 'equal',
          node_mode: horoscope.metadata?.node_mode || 'mean',
        });
        p2Nak = partnerChart.panchanga?.nakshatra?.nakshatra_num || 1;
        p2Pada = partnerChart.chandra_lagna.pada || 1;
        p2Rashi = partnerChart.chandra_lagna.rashi || 1;
        const kuja = (partnerChart.yogas || []).find((y) => y.id === 'kuja_dosha');
        p2Kuja = Boolean(kuja && !kuja.is_cancelled);
      } catch {
        setCalcError('සහකරුගේ උපන් දිනය හෝ වේලාව නිවැරදිව ඇතුළත් කරන්න.');
        return null;
      }
    }

    return calculatePorondam(
      {
        name: horoscope.birth_details?.name || 'පුද්ගලයා 1',
        nakshatraNum: p1NakNum,
        pada: horoscope.chandra_lagna.pada || 1,
        rashi: horoscope.chandra_lagna.rashi || 1,
        kujaDoshaActive: p1KujaActive,
      },
      {
        name: partnerName || 'සහකරු / සහකාරිය',
        nakshatraNum: p2Nak,
        pada: p2Pada,
        rashi: p2Rashi,
        kujaDoshaActive: p2Kuja,
      }
    );
  }, [
    horoscope,
    inputMode,
    partnerName,
    partnerDate,
    partnerTime,
    partnerNak,
    partnerPada,
    partnerRashi,
    partnerKuja,
    p1NakNum,
    p1KujaActive,
  ]);

  const verdictBadgeClass =
    report?.verdict_level === 'excellent'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : report?.verdict_level === 'good'
      ? 'bg-amber-100 text-amber-900 border-amber-300'
      : report?.verdict_level === 'caution'
      ? 'bg-rose-100 text-rose-900 border-rose-300'
      : 'bg-stone-100 text-stone-800 border-stone-300';

  return (
    <div className="space-y-6">
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
              <Heart className="w-6 h-6 text-rose-700" />
              <span>පොරොන්දම් ගැලපීම (Sri Lankan Porondam Matching)</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              ඔබගේ කේන්දරයේ ජන්ම නැකත ({horoscope.chandra_lagna.nakshatra_name_si}) සහ රාශිය ({horoscope.chandra_lagna.rashi_name_si}) මත පදනම්ව 15 අංග පොරොන්දම් හා කුජ දෝෂ සැසඳීම
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setInputMode('birth')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                inputMode === 'birth' ? 'bg-amber-900 text-white' : 'text-stone-700'
              }`}
            >
              උපන් දිනයෙන්
            </button>
            <button
              type="button"
              onClick={() => setInputMode('direct')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                inputMode === 'direct' ? 'bg-amber-900 text-white' : 'text-stone-700'
              }`}
            >
              නැකතින් / රාශියෙන්
            </button>
          </div>
        </div>

        {/* Partner Input */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-amber-900/10">
          <div>
            <label htmlFor="partner-name" className="block text-xs font-semibold text-stone-700 mb-1">
              සහකරු / සහකාරියගේ නම
            </label>
            <input
              id="partner-name"
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-amber-600"
            />
          </div>

          {inputMode === 'birth' ? (
            <>
              <div>
                <label htmlFor="partner-date" className="block text-xs font-semibold text-stone-700 mb-1">
                  උපන් දිනය
                </label>
                <input
                  id="partner-date"
                  type="date"
                  value={partnerDate}
                  onChange={(e) => setPartnerDate(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-amber-600"
                />
              </div>
              <div>
                <label htmlFor="partner-time" className="block text-xs font-semibold text-stone-700 mb-1">
                  උපන් වේලාව (Asia/Colombo)
                </label>
                <input
                  id="partner-time"
                  type="time"
                  value={partnerTime}
                  onChange={(e) => setPartnerTime(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-amber-600"
                />
              </div>
              <div className="flex items-end">
                <div className="text-[11px] text-stone-600 bg-amber-50 p-2 rounded-xl border border-amber-200 w-full">
                  සහකරුගේ නැකත, රාශිය හා කුජ දෝෂය <strong>astronomy-engine</strong> හරහා ස්වයංක්‍රීයව ගණනය වේ.
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="partner-nak" className="block text-xs font-semibold text-stone-700 mb-1">
                  ජන්ම නැකත
                </label>
                <select
                  id="partner-nak"
                  value={partnerNak}
                  onChange={(e) => setPartnerNak(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-amber-600"
                >
                  {NAKSHATRA_DATA.map((n, idx) => (
                    <option key={n.name_en} value={idx + 1}>
                      {idx + 1}. {n.name_si}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="partner-rashi" className="block text-xs font-semibold text-stone-700 mb-1">
                  ජන්ම රාශිය (Moon Sign)
                </label>
                <select
                  id="partner-rashi"
                  value={partnerRashi}
                  onChange={(e) => setPartnerRashi(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-amber-600"
                >
                  {RASHI_NAMES_SI.map((r, idx) => (
                    <option key={r} value={idx + 1}>
                      {idx + 1}. {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={partnerKuja}
                    onChange={(e) => setPartnerKuja(e.target.checked)}
                    className="rounded border-stone-300 text-amber-800"
                  />
                  <span>කුජ දෝෂය පවතී</span>
                </label>
                <select
                  value={partnerPada}
                  onChange={(e) => setPartnerPada(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  aria-label="පාදය"
                >
                  {[1, 2, 3, 4].map((p) => (
                    <option key={p} value={p}>
                      පාදය {p}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {calcError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {calcError}
          </div>
        )}

        {report && (
          <div className="space-y-5">
            {/* Summary Banner */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-rose-50/40 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${verdictBadgeClass}`}>
                    {report.percentage}% ගැලපීම • {report.totalScore} / {report.maxTotalScore}
                  </span>
                  <span className="text-xs text-stone-600 font-semibold">
                    සුබ/මධ්‍යම පොරොන්දම්: {report.passedCount} / {report.totalChecks}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-stone-800 font-medium leading-relaxed">
                  {report.verdict_si}
                </p>
                <div className="flex flex-wrap gap-3 text-[11px] text-stone-600">
                  <span>
                    <strong>{report.person1.name}:</strong> {report.person1.nakshatra_si} ({report.person1.pada}) • {report.person1.rashi_si} • {report.person1.gana_si}
                  </span>
                  <span>⇄</span>
                  <span>
                    <strong>{report.person2.name}:</strong> {report.person2.nakshatra_si} ({report.person2.pada}) • {report.person2.rashi_si} • {report.person2.gana_si}
                  </span>
                </div>
              </div>
              <div className="text-center md:text-right shrink-0">
                <div className="text-4xl font-extrabold text-amber-900">{report.percentage}%</div>
                <div className="text-[11px] text-stone-500 font-semibold">සමස්ත අනුකූලතාව</div>
              </div>
            </div>

            {/* Kuja Dosha Comparison */}
            <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-xs flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-stone-900">කුජ දෝෂ සැසඳීම:</strong>{' '}
                <span className="text-stone-700">{report.kujaComparison_si}</span>
              </div>
            </div>

            {/* Factors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {report.factors.map((f) => {
                const Icon =
                  f.status === 'excellent' || f.status === 'good'
                    ? CheckCircle2
                    : f.status === 'average'
                    ? AlertTriangle
                    : XCircle;
                const tone =
                  f.status === 'excellent'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : f.status === 'good'
                    ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                    : f.status === 'average'
                    ? 'bg-stone-50 border-stone-200 text-stone-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-950';
                return (
                  <div key={f.id} className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${tone}`}>
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{f.name_si}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/80 text-[10px] font-bold border border-black/10 shrink-0">
                        {f.score}/{f.maxScore} • {f.status_si}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-90 leading-relaxed">{f.description_si}</p>
                  </div>
                );
              })}
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-stone-700 text-center">
              ⚠️ {report.disclaimer_si}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
