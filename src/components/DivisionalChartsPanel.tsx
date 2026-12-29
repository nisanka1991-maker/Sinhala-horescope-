/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type { DivisionalChartData } from '../types/astrology';
import { ChartTraditional } from './ChartTraditional';
import { ChartModern } from './ChartModern';
import { formatDMS } from '../utils/astrology';
import { Grid3X3 } from 'lucide-react';

interface DivisionalChartsPanelProps {
  vargas?: Record<string, DivisionalChartData>;
  chartStyle: 'traditional' | 'modern';
  onChartStyleChange?: (style: 'traditional' | 'modern') => void;
}

const VARGA_ORDER = [
  'D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12',
  'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60',
];

const PLANET_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

export const DivisionalChartsPanel: React.FC<DivisionalChartsPanelProps> = ({
  vargas,
  chartStyle,
  onChartStyleChange,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('D9');

  if (!vargas || Object.keys(vargas).length === 0) {
    return (
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-6 text-center text-sm text-stone-600">
        වර්ග කේන්දර දත්ත තවම ගණනය කර නොමැත. කරුණාකර උපන් දත්ත නැවත ගණනය කරන්න.
      </div>
    );
  }

  const availableCodes = VARGA_ORDER.filter((code) => vargas[code]);
  const activeCode = vargas[selectedCode] ? selectedCode : availableCodes[0];
  const activeVarga = vargas[activeCode];

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-amber-700" />
            <span>ෂෝඩශවර්ග කේන්දර 16 (16 Shodashavarga Divisional Charts)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            බෘහත් පරාශර හෝරා ශාස්ත්‍ර (BPHS) නියමයන් අනුව D1 සිට D60 දක්වා සියලුම වර්ග කේන්දර
          </p>
        </div>

        {onChartStyleChange && (
          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl self-start sm:self-center">
            <button
              type="button"
              onClick={() => onChartStyleChange('traditional')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                chartStyle === 'traditional'
                  ? 'bg-amber-900 text-white shadow-2xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              සම්ප්‍රදායික
            </button>
            <button
              type="button"
              onClick={() => onChartStyleChange('modern')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                chartStyle === 'modern'
                  ? 'bg-amber-900 text-white shadow-2xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              නවීන
            </button>
          </div>
        )}
      </div>

      {/* 16 Varga Selector Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
        {availableCodes.map((code) => {
          const item = vargas[code];
          const isSelected = code === activeCode;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setSelectedCode(code)}
              aria-pressed={isSelected}
              className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                isSelected
                  ? 'bg-amber-900 text-white border-amber-900 shadow-xs'
                  : 'bg-white text-stone-800 border-stone-200 hover:border-amber-400 hover:bg-amber-50/70'
              }`}
            >
              <div className="text-xs sm:text-sm font-extrabold">{code}</div>
              <div className={`text-[10px] truncate ${isSelected ? 'text-amber-200' : 'text-stone-500'}`}>
                {item.name_si.split(' ')[0]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Varga Description & Chart + Table */}
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sm sm:text-base text-amber-950">
              {activeVarga.code} — {activeVarga.name_si} ({activeVarga.name_en})
            </div>
            <div className="text-xs text-stone-700 mt-0.5">
              භාවිතය: {activeVarga.purpose_si}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-950 shrink-0 self-start sm:self-center">
            ලග්නය: {activeVarga.lagna.rashi_name_si} ({activeVarga.lagna.rashi_name_en})
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Chart */}
          <div className="flex justify-center">
            {chartStyle === 'traditional' ? (
              <ChartTraditional
                title={`${activeVarga.code} — ${activeVarga.name_si}`}
                chartPositions={activeVarga.chart_positions}
                planets={activeVarga.planets}
                lagnaRashi={activeVarga.lagna.rashi}
                centerLabel={activeVarga.lagna.rashi_name_si}
                isNavamsa={activeVarga.code !== 'D1'}
              />
            ) : (
              <ChartModern
                title={`${activeVarga.code} — ${activeVarga.name_si}`}
                chartPositions={activeVarga.chart_positions}
                planets={activeVarga.planets}
                lagnaRashi={activeVarga.lagna.rashi}
                centerLabel={activeVarga.lagna.rashi_name_si}
                isNavamsa={activeVarga.code !== 'D1'}
              />
            )}
          </div>

          {/* Planet Placements Table */}
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
                <tr>
                  <th className="py-2.5 px-3">ග්‍රහයා</th>
                  <th className="py-2.5 px-3">රාශිය ({activeVarga.code})</th>
                  <th className="py-2.5 px-3">භාවය</th>
                  <th className="py-2.5 px-3">වර්ග අංශකය</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/10">
                {PLANET_ORDER.map((pKey) => {
                  const p = activeVarga.planets[pKey];
                  if (!p) return null;
                  const houseNum = (((p.rashi - activeVarga.lagna.rashi) + 12) % 12) + 1;
                  return (
                    <tr key={pKey} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-2 px-3 font-semibold text-stone-900 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-amber-100 text-amber-900 font-bold flex items-center justify-center text-xs">
                          {p.short_si || p.planet_si[0]}
                        </span>
                        <span>{p.planet_si}</span>
                        <span className="text-[11px] text-stone-400 font-normal hidden sm:inline">({p.planet})</span>
                      </td>
                      <td className="py-2 px-3 font-medium text-stone-800">
                        {p.rashi_name_si}
                        <span className="text-[11px] text-stone-400 ml-1">({p.rashi_name_en})</span>
                      </td>
                      <td className="py-2 px-3 font-bold text-amber-900">
                        {houseNum} වැන්න
                      </td>
                      <td className="py-2 px-3 font-mono text-xs text-stone-600">
                        {typeof p.degree_in_rashi === 'number' ? formatDMS(p.degree_in_rashi) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
