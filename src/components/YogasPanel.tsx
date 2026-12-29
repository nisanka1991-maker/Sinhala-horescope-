/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import type { YogaDetection } from '../types/astrology';
import { Sparkles, ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';

interface YogasPanelProps {
  yogas?: YogaDetection[];
}

export const YogasPanel: React.FC<YogasPanelProps> = ({ yogas = [] }) => {
  const [filter, setFilter] = useState<'all' | 'auspicious' | 'dosha' | 'cancelled'>('all');

  const filtered = useMemo(() => {
    if (filter === 'auspicious') return yogas.filter((y) => y.is_auspicious && !y.is_cancelled);
    if (filter === 'dosha') return yogas.filter((y) => !y.is_auspicious && !y.is_cancelled);
    if (filter === 'cancelled') return yogas.filter((y) => y.is_cancelled);
    return yogas;
  }, [yogas, filter]);

  const counts = useMemo(() => ({
    all: yogas.length,
    auspicious: yogas.filter((y) => y.is_auspicious && !y.is_cancelled).length,
    dosha: yogas.filter((y) => !y.is_auspicious && !y.is_cancelled).length,
    cancelled: yogas.filter((y) => y.is_cancelled).length,
  }), [yogas]);

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-700" />
            <span>සත්‍ය යෝග සහ දෝෂ පරීක්ෂාව (Classical Yogas &amp; Doshas)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            සම්භාව්‍ය නීති, දහන (combustion), නීච භංග සහ දෝෂ භංග නියමයන් සැලකිල්ලට ගෙන ගණනය කරන ලදී — කිසිදු ව්‍යාජ යෝගයක් නැත
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              filter === 'all'
                ? 'bg-amber-900 text-white border-amber-900'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            සියල්ල ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setFilter('auspicious')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              filter === 'auspicious'
                ? 'bg-emerald-800 text-white border-emerald-800'
                : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50'
            }`}
          >
            ශුභ යෝග ({counts.auspicious})
          </button>
          <button
            type="button"
            onClick={() => setFilter('dosha')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              filter === 'dosha'
                ? 'bg-rose-800 text-white border-rose-800'
                : 'bg-white text-rose-900 border-rose-200 hover:bg-rose-50'
            }`}
          >
            දෝෂ / අභියෝග ({counts.dosha})
          </button>
          {counts.cancelled > 0 && (
            <button
              type="button"
              onClick={() => setFilter('cancelled')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                filter === 'cancelled'
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white text-amber-900 border-amber-200 hover:bg-amber-50'
              }`}
            >
              භංග වූ ({counts.cancelled})
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6 text-center bg-white rounded-xl border border-dashed border-stone-300 text-xs sm:text-sm text-stone-600">
          {yogas.length === 0
            ? 'මෙම කේන්දරයේ දැඩි සම්භාව්‍ය නීති සපුරන විශේෂ යෝග/දෝෂ හඳුනා නොගැනිණි. එය සාමාන්‍ය සමබර පිහිටීමක් විය හැක.'
            : 'තෝරාගත් කාණ්ඩයට අදාළ යෝග මෙම කේන්දරයේ හමු නොවීය.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((yoga) => {
            const cardStyle = yoga.is_cancelled
              ? 'bg-amber-50/70 border-amber-300'
              : yoga.is_auspicious
              ? 'bg-white border-emerald-200'
              : 'bg-rose-50/60 border-rose-200';

            const badgeStyle = yoga.is_cancelled
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : yoga.is_auspicious
              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
              : 'bg-rose-100 text-rose-900 border-rose-300';

            return (
              <div key={yoga.id} className={`p-4 rounded-xl border space-y-2.5 ${cardStyle}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {yoga.is_cancelled ? (
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    ) : yoga.is_auspicious ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-bold text-sm text-stone-900">{yoga.name_si}</div>
                      <div className="text-[11px] text-stone-500">
                        {yoga.name_en} • {yoga.category_si}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${badgeStyle}`}>
                    {yoga.strength_si}
                  </span>
                </div>

                <p className="text-xs text-stone-700 leading-relaxed">{yoga.description_si}</p>
                <p className="text-xs font-medium text-amber-950">✦ {yoga.effect_si}</p>

                {yoga.cancellation_reason_si && (
                  <div className="p-2 rounded-lg bg-amber-100/70 border border-amber-300/60 text-[11px] text-amber-950">
                    <strong>භංග වීමට හේතුව:</strong> {yoga.cancellation_reason_si}
                  </div>
                )}

                {yoga.factors && yoga.factors.length > 0 && (
                  <div className="pt-2 border-t border-black/5 flex flex-wrap gap-1.5">
                    {yoga.factors.map((f, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] border border-stone-200"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
