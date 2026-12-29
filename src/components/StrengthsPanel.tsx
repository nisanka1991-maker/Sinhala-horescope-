/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { ShadbalaItem, AshtakavargaData, BhavaBalaItem } from '../types/astrology';
import { RASHI_NAMES_SI } from '../utils/astrology';
import { BarChart3, Grid2X2, Building2 } from 'lucide-react';

interface StrengthsPanelProps {
  shadbala?: ShadbalaItem[];
  ashtakavarga?: AshtakavargaData;
  bhavaBala?: BhavaBalaItem[];
}

const BAV_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const BAV_LABELS_SI: Record<string, string> = {
  Sun: 'රවි',
  Moon: 'සඳු',
  Mars: 'කුජ',
  Mercury: 'බුධ',
  Jupiter: 'ගුරු',
  Venus: 'සිකුරු',
  Saturn: 'ශනි',
};

export const StrengthsPanel: React.FC<StrengthsPanelProps> = ({
  shadbala = [],
  ashtakavarga,
  bhavaBala = [],
}) => {
  const [subTab, setSubTab] = useState<'shadbala' | 'ashtakavarga' | 'bhavabala'>('shadbala');

  const getStrengthBadge = (strength: string) => {
    if (strength === 'අති ප්‍රබල' || strength === 'ප්‍රබල') {
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    }
    if (strength === 'මධ්‍යම') {
      return 'bg-amber-100 text-amber-900 border-amber-300';
    }
    return 'bg-rose-100 text-rose-900 border-rose-300';
  };

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-700" />
            <span>ග්‍රහ බල සහ භාව බල විශ්ලේෂණය (Shadbala · Ashtakavarga · Bhava Bala)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            සම්භාව්‍ය වෛදික ගණිතමය බල මිනුම්: ෂඩ්බල (විරූප/රූප), සර්වාෂ්ටකවර්ග (බින්දු 337) සහ භාව බල
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl self-start sm:self-center flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('shadbala')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1 ${
              subTab === 'shadbala'
                ? 'bg-amber-900 text-white shadow-2xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>ෂඩ්බල</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ashtakavarga')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1 ${
              subTab === 'ashtakavarga'
                ? 'bg-amber-900 text-white shadow-2xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            <span>අෂ්ටකවර්ග</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bhavabala')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1 ${
              subTab === 'bhavabala'
                ? 'bg-amber-900 text-white shadow-2xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>භාව බල</span>
          </button>
        </div>
      </div>

      {/* Shadbala Table */}
      {subTab === 'shadbala' && (
        <div className="space-y-3">
          {shadbala.length === 0 ? (
            <div className="text-sm text-stone-600 py-6 text-center">ෂඩ්බල දත්ත නොමැත.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
                  <tr>
                    <th className="py-2.5 px-3">ග්‍රහයා</th>
                    <th className="py-2.5 px-2 text-right">ස්ථාන</th>
                    <th className="py-2.5 px-2 text-right">දික්</th>
                    <th className="py-2.5 px-2 text-right">කාල</th>
                    <th className="py-2.5 px-2 text-right">චේෂ්ටා</th>
                    <th className="py-2.5 px-2 text-right">නෛසර්ගික</th>
                    <th className="py-2.5 px-2 text-right">දෘක්</th>
                    <th className="py-2.5 px-3 text-right">මුළු විරූප</th>
                    <th className="py-2.5 px-3 text-right">රූප / අවශ්‍ය</th>
                    <th className="py-2.5 px-3 text-center">අනුපාතය</th>
                    <th className="py-2.5 px-3 text-center">තත්ත්වය</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-900/10">
                  {shadbala.map((item) => (
                    <tr key={item.planet} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-stone-900 whitespace-nowrap">
                        {item.planet_si}
                        <span className="text-[11px] text-stone-400 font-normal ml-1">({item.planet})</span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.sthana_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.dig_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.kala_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.cheshta_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.naisargika_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs">{item.drik_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-stone-900">
                        {item.total_virupas.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-stone-700 whitespace-nowrap">
                        {item.total_rupas.toFixed(2)} / {item.required_rupas.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-xs font-semibold text-amber-900">
                        {item.ratio.toFixed(2)}x
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${getStrengthBadge(item.strength_si)}`}>
                          {item.strength_si}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-stone-500">
            සටහන: අනුපාතය 1.00x හෝ ඊට වැඩි නම් ග්‍රහයා සම්භාව්‍ය අවම ෂඩ්බල අවශ්‍යතාව සපුරා ඇත. (විරූප 60 = 1 රූපය)
          </p>
        </div>
      )}

      {/* Ashtakavarga Matrix */}
      {subTab === 'ashtakavarga' && (
        <div className="space-y-3">
          {!ashtakavarga ? (
            <div className="text-sm text-stone-600 py-6 text-center">අෂ්ටකවර්ග දත්ත නොමැත.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-stone-700">
                  රාශි 12 අනුව භින්නාෂ්ටකවර්ග (BAV) සහ සර්වාෂ්ටකවර්ග (SAV) බින්දු සංඛ්‍යා
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold">
                  සර්වාෂ්ටකවර්ග එකතුව: {ashtakavarga.total_bindus} / 337 බින්දු
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                <table className="w-full text-center text-xs">
                  <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
                    <tr>
                      <th className="py-2.5 px-3 text-left sticky left-0 bg-[#f7efe0]">ග්‍රහයා</th>
                      {RASHI_NAMES_SI.map((name, idx) => (
                        <th key={idx} className="py-2.5 px-2 whitespace-nowrap">
                          {name}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 font-extrabold border-l border-amber-900/10">එකතුව</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-900/10">
                    {BAV_ORDER.map((pKey) => {
                      const row = ashtakavarga.bav[pKey] || [];
                      const sum = row.reduce((a, b) => a + b, 0);
                      return (
                        <tr key={pKey} className="hover:bg-amber-50/50 transition-colors">
                          <td className="py-2 px-3 text-left font-bold text-stone-900 sticky left-0 bg-white whitespace-nowrap">
                            {BAV_LABELS_SI[pKey] || pKey}
                          </td>
                          {row.map((val, idx) => (
                            <td
                              key={idx}
                              className={`py-2 px-2 font-mono ${
                                val >= 5
                                  ? 'text-emerald-800 font-bold bg-emerald-50/50'
                                  : val <= 2
                                  ? 'text-rose-700 bg-rose-50/40'
                                  : 'text-stone-700'
                              }`}
                            >
                              {val}
                            </td>
                          ))}
                          <td className="py-2 px-3 font-mono font-bold text-amber-900 border-l border-amber-900/10">
                            {sum}
                          </td>
                        </tr>
                      );
                    })}
                    {/* SAV Total Row */}
                    <tr className="bg-amber-100/80 font-extrabold text-amber-950 border-t-2 border-amber-700/40">
                      <td className="py-2.5 px-3 text-left sticky left-0 bg-amber-100/95 whitespace-nowrap">
                        සර්වාෂ්ටක (SAV)
                      </td>
                      {ashtakavarga.sav.map((val, idx) => (
                        <td
                          key={idx}
                          className={`py-2.5 px-2 font-mono ${
                            val >= 30
                              ? 'text-emerald-900'
                              : val < 25
                              ? 'text-rose-800'
                              : 'text-amber-950'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                      <td className="py-2.5 px-3 font-mono border-l border-amber-700/30">
                        {ashtakavarga.total_bindus}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-stone-500">
                සාමාන්‍යයෙන් රාශියකට බින්දු 28ක් මධ්‍යම අගය වේ. බින්දු 30+ ඉතා ශුභදායී රාශි ලෙසත්, 25ට අඩු රාශි වැඩි අවධානයක් අවශ්‍ය රාශි ලෙසත් සැලකේ.
              </p>
            </>
          )}
        </div>
      )}

      {/* Bhava Bala Table */}
      {subTab === 'bhavabala' && (
        <div className="space-y-3">
          {bhavaBala.length === 0 ? (
            <div className="text-sm text-stone-600 py-6 text-center">භාව බල දත්ත නොමැත.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
                  <tr>
                    <th className="py-2.5 px-3">භාවය</th>
                    <th className="py-2.5 px-3">අධිපති</th>
                    <th className="py-2.5 px-3 text-right">භාවාධිපති බල</th>
                    <th className="py-2.5 px-3 text-right">භාව දික් බල</th>
                    <th className="py-2.5 px-3 text-right">භාව දෘෂ්ටි බල</th>
                    <th className="py-2.5 px-3 text-right">මුළු විරූප</th>
                    <th className="py-2.5 px-3 text-right">රූප</th>
                    <th className="py-2.5 px-3 text-center">තත්ත්වය</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-900/10">
                  {bhavaBala.map((b) => (
                    <tr key={b.bhava} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-stone-900 whitespace-nowrap">
                        {b.bhava}. {b.bhava_name_si}
                      </td>
                      <td className="py-2.5 px-3 text-amber-900 font-semibold">{b.lord_si}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">{b.bhavadhipati_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">{b.bhava_dig_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">{b.bhava_drishti_bala.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-stone-900">{b.total_virupas.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-stone-700">{b.total_rupas.toFixed(2)}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${getStrengthBadge(b.strength_si)}`}>
                          {b.strength_si}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
