/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { DashaItem } from '../types/astrology';
import { Clock, ChevronDown, ChevronUp } from 'lucide-react';

interface DashaTimelineProps {
  periods?: DashaItem[];
  currentMahadasha?: string;
  currentAntardasha?: string;
  currentPratyantardasha?: string;
  balanceYearsAtBirth?: number;
  yearBasisDays?: number;
}

export const DashaTimeline: React.FC<DashaTimelineProps> = ({
  periods = [],
  currentMahadasha,
  currentAntardasha,
  currentPratyantardasha,
  balanceYearsAtBirth,
  yearBasisDays = 365.2425,
}) => {
  const initialExpanded = periods.findIndex((p) => p.is_current);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(initialExpanded >= 0 ? initialExpanded : 0);
  const [expandedAntarKey, setExpandedAntarKey] = useState<string | null>(null);

  if (!periods || periods.length === 0) return null;

  const toggleExpand = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  const toggleAntar = (key: string) => {
    setExpandedAntarKey(expandedAntarKey === key ? null : key);
  };

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <span className="text-amber-700">⏳</span>
            <span>විමශෝත්තරී දශා කාලසටහන (Maha · Antar · Pratyantar Dasha)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            වසර 120 ක UTC-ආරක්ෂිත විමශෝත්තරී දශා • වසර පදනම: {yearBasisDays} දින
            {typeof balanceYearsAtBirth === 'number' ? ` • උපන් දශා ශේෂය: ${balanceYearsAtBirth.toFixed(2)} වසර` : ''}
          </p>
        </div>

        {currentMahadasha && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300 self-start sm:self-center">
            <Clock className="w-3.5 h-3.5 text-amber-700" />
            <span>
              දැනට: {currentMahadasha}
              {currentAntardasha ? ` / ${currentAntardasha}` : ''}
              {currentPratyantardasha ? ` / ${currentPratyantardasha}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 text-xs mb-4 text-stone-600 flex-wrap">
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> ශුභ (හිතකර)
        </span>
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> අශුභ (අභියෝග)
        </span>
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> මිශ්‍ර (සමබර)
        </span>
        <span className="text-[11px] text-stone-500 ml-auto">
          ප්‍රත්‍යන්තර දශා බැලීමට අන්තර් දශාව මත ක්ලික් කරන්න
        </span>
      </div>

      {/* Timeline items */}
      <div className="space-y-3">
        {periods.map((period, idx) => {
          const isExpanded = expandedIndex === idx;
          const isCurrent = period.is_current;

          let badgeColor = 'bg-amber-100 text-amber-900 border-amber-300';
          if (period.nature_si === 'ශුභ') badgeColor = 'bg-emerald-100 text-emerald-900 border-emerald-300';
          else if (period.nature_si === 'අශුභ') badgeColor = 'bg-rose-100 text-rose-900 border-rose-300';

          return (
            <div
              key={idx}
              className={`rounded-xl border transition-all ${
                isCurrent
                  ? 'bg-amber-50/90 border-amber-600/70 shadow-sm ring-1 ring-amber-500/30'
                  : 'bg-white border-stone-200 hover:border-amber-300'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleExpand(idx)}
                aria-expanded={isExpanded}
                className="w-full text-left p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                      isCurrent
                        ? 'bg-amber-700 text-white shadow-xs'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {period.planet_si?.[0]}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-stone-900 text-sm sm:text-base">
                        {period.planet_si} මහා දශාව
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${badgeColor}`}>
                        {period.nature_si || 'මිශ්‍ර'}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-700 text-white">
                          ක්‍රියාත්මකයි
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{period.start_date}</span>
                      <span>→</span>
                      <span>{period.end_date}</span>
                      <span>•</span>
                      <span className="font-medium text-stone-700">{period.years} වසර</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  {isCurrent && typeof period.progress_percent === 'number' && (
                    <div className="flex items-center gap-2 min-w-[130px]">
                      <div className="w-20 bg-stone-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-600 h-full rounded-full"
                          style={{ width: `${Math.min(100, Math.max(0, period.progress_percent))}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-amber-900">
                        {period.progress_percent}%
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-1 text-xs text-stone-500">
                    <span>අන්තර් දශා</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </button>

              {/* Expandable Antardashas + nested Pratyantardashas */}
              {isExpanded && period.antardashas && period.antardashas.length > 0 && (
                <div className="px-4 pb-4 pt-2 border-t border-stone-200/70 bg-[#faf8f4] rounded-b-xl space-y-2.5">
                  <div className="text-xs font-semibold text-stone-700">
                    {period.planet_si} මහා දශාවට අයත් අන්තර් දශා (Sub-periods):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {period.antardashas.map((sub, sIdx) => {
                      const antarKey = `${idx}-${sIdx}`;
                      const isAntarExpanded = expandedAntarKey === antarKey;
                      const hasPratyantar = Boolean(sub.pratyantardashas && sub.pratyantardashas.length > 0);
                      return (
                        <div
                          key={antarKey}
                          className={`rounded-lg border text-xs transition ${
                            sub.is_current
                              ? 'bg-amber-100/90 border-amber-400 text-amber-950'
                              : 'bg-white border-stone-200 text-stone-800'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => hasPratyantar && toggleAntar(antarKey)}
                            aria-expanded={isAntarExpanded}
                            className="w-full text-left p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div>
                              <div className="font-semibold flex items-center gap-1.5">
                                <span>{sub.planet_si}</span>
                                {sub.is_current && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-700 text-white text-[9px] font-bold">
                                    දැන්
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500">
                                {sub.start_date} → {sub.end_date}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-stone-600 font-mono text-[11px]">{sub.years} වසර</div>
                              {hasPratyantar && (
                                <div className="text-[10px] text-amber-800 font-semibold">
                                  {isAntarExpanded ? '▲ ප්‍රත්‍යන්තර' : '▼ ප්‍රත්‍යන්තර'}
                                </div>
                              )}
                            </div>
                          </button>

                          {isAntarExpanded && sub.pratyantardashas && (
                            <div className="px-2.5 pb-2.5 pt-1.5 border-t border-amber-900/10 space-y-1 bg-white/80 rounded-b-lg">
                              {sub.pratyantardashas.map((pd, pdIdx) => (
                                <div
                                  key={pdIdx}
                                  className={`flex items-center justify-between text-[11px] px-2 py-1 rounded ${
                                    pd.is_current
                                      ? 'bg-amber-200/80 text-amber-950 font-bold'
                                      : 'text-stone-700'
                                  }`}
                                >
                                  <span>{pd.planet_si}</span>
                                  <span className="font-mono text-[10px] text-stone-600">
                                    {pd.start_date} → {pd.end_date}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
