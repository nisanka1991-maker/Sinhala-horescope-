/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { BhavaData } from '../types/astrology';
import { formatDMS } from '../utils/astrology';

interface BhavasAnalysisProps {
  bhavas?: BhavaData[];
  houseSystem?: string;
}

export const BhavasAnalysis: React.FC<BhavasAnalysisProps> = ({
  bhavas = [],
  houseSystem = 'ශ්‍රීපති භාව පද්ධතිය (Sripati / Porphyry)',
}) => {
  if (!bhavas || bhavas.length === 0) return null;

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <span>🏛️</span>
            <span>භාව 12 විග්‍රහය — මධ්‍ය, සන්ධි හා භාව බල (12 Bhavas Analysis)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            භාව මධ්‍ය අංශක (Cusp), සන්ධි සීමා (Sandhi), භාවාධිපති පිහිටීම, සිටින ග්‍රහයින් හා භාව බලය
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 self-start sm:self-center">
          {houseSystem}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
            <tr>
              <th className="py-2.5 px-3">භාවය</th>
              <th className="py-2.5 px-3">රාශිය</th>
              <th className="py-2.5 px-3">අධිපති (පිහිටීම)</th>
              <th className="py-2.5 px-3">මධ්‍ය අංශකය (Cusp)</th>
              <th className="py-2.5 px-3 hidden md:table-cell">සන්ධි පරාසය (Sandhi)</th>
              <th className="py-2.5 px-3">සිටින ග්‍රහයින්</th>
              <th className="py-2.5 px-3 hidden lg:table-cell">භාව බලය</th>
              <th className="py-2.5 px-3 hidden xl:table-cell">ප්‍රධාන කාරකත්ව</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-900/10">
            {bhavas.map((b) => (
              <tr key={b.bhava} className="hover:bg-amber-50/50 transition-colors">
                <td className="py-2.5 px-3 font-bold text-stone-900 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-900 flex items-center justify-center text-[10px]">
                      {b.bhava}
                    </span>
                    <span>{b.bhava_name_si}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 font-medium text-stone-800 whitespace-nowrap">
                  {b.rashi_name_si}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="font-semibold text-amber-900">{b.lord_si || b.lord}</div>
                  {b.lord_placed_house && (
                    <div className="text-[10px] text-stone-500">
                      {b.lord_placed_house} වැන්නේ ({b.lord_placed_rashi_si || ''})
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-3 font-mono text-xs text-stone-700 whitespace-nowrap">
                  <div>{typeof b.cusp_degree === 'number' ? formatDMS(b.cusp_degree) : '-'}</div>
                  {typeof b.cusp_longitude === 'number' && (
                    <div className="text-[10px] text-stone-400">abs {b.cusp_longitude.toFixed(2)}°</div>
                  )}
                </td>
                <td className="py-2.5 px-3 font-mono text-[11px] text-stone-600 hidden md:table-cell whitespace-nowrap">
                  {typeof b.sandhi_start === 'number' && typeof b.sandhi_end === 'number'
                    ? `${b.sandhi_start.toFixed(1)}° – ${b.sandhi_end.toFixed(1)}°`
                    : '-'}
                </td>
                <td className="py-2.5 px-3 text-xs text-stone-800">
                  {b.occupants_si && b.occupants_si.length > 0 ? b.occupants_si.join(', ') : '—'}
                </td>
                <td className="py-2.5 px-3 hidden lg:table-cell whitespace-nowrap">
                  {typeof b.strength_rupas === 'number' ? (
                    <div>
                      <span className="font-mono text-xs font-bold text-stone-900">
                        {b.strength_rupas.toFixed(2)} R
                      </span>
                      <div className="text-[10px] text-amber-900 font-semibold">
                        {b.strength_label_si || ''}
                      </div>
                    </div>
                  ) : (
                    '-'
                  )}
                </td>
                <td className="py-2.5 px-3 text-stone-600 text-xs hidden xl:table-cell">
                  {b.signification_si}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
