/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { DashaItem } from '../types/astrology';
import { Clock, ChevronDown, ChevronUp, CheckCircle, ShieldAlert, Sparkles } from 'lucide-react';

interface DashaTimelineProps {
  periods?: DashaItem[];
  currentMahadasha?: string;
  currentAntardasha?: string;
}

export const DashaTimeline: React.FC<DashaTimelineProps> = ({
  periods = [],
  currentMahadasha,
  currentAntardasha,
}) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!periods || periods.length === 0) return null;

  const toggleExpand = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 pb-3 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <span className="text-amber-700">⏳</span>
            <span>විමශෝත්තරී දශා කාලසටහන (Vimshottari Dasha Timeline)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            වසර 120 ක සම්ප්‍රදායික විමශෝත්තරී මහා දශා හා අන්තර් දශා විග්‍රහය
          </p>
        </div>

        {currentMahadasha && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
            <Clock className="w-3.5 h-3.5 text-amber-700 animate-spin" />
            <span>දැනට: {currentMahadasha} {currentAntardasha ? `/ ${currentAntardasha}` : ''} දශාව</span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 text-xs mb-4 text-stone-600">
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> ශුභ (හිතකර)
        </span>
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> අශුභ (අභියෝග)
        </span>
        <span className="flex items-center gap-1 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> මිශ්‍ර (සමබර)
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
              <div
                onClick={() => toggleExpand(idx)}
                className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                      isCurrent
                        ? 'bg-amber-700 text-white shadow-xs'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {period.planet_si?.[0]}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900 text-sm sm:text-base">
                        {period.planet_si} මහා දශාව
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
                        {period.nature_si || 'මිශ්‍ර'}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-700 text-white animate-pulse">
                          ක්‍රියාත්මකයි
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-2">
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
                          style={{ width: `${period.progress_percent}%` }}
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
              </div>

              {/* Expandable Antardashas */}
              {isExpanded && period.antardashas && period.antardashas.length > 0 && (
                <div className="px-4 pb-4 pt-1 border-t border-stone-200/70 bg-[#faf8f4] rounded-b-xl">
                  <div className="text-xs font-semibold text-stone-700 mb-2">
                    {period.planet_si} මහා දශාවට අයත් අන්තර් දශා (Sub-periods):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {period.antardashas.map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                          sub.is_current
                            ? 'bg-amber-100/90 border-amber-400 font-bold text-amber-950'
                            : 'bg-white border-stone-200 text-stone-800'
                        }`}
                      >
                        <div>
                          <div className="font-semibold flex items-center gap-1">
                            <span>{sub.planet_si}</span>
                            {sub.is_current && (
                              <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping"></span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            {sub.start_date} → {sub.end_date}
                          </div>
                        </div>
                        <span className="text-stone-500 font-mono text-[11px]">
                          {sub.years} වසර
                        </span>
                      </div>
                    ))}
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
