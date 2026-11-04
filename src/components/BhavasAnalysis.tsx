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
  houseSystem = 'ශ්‍රීපති භාව පද්ධතිය',
}) => {
  if (!bhavas || bhavas.length === 0) return null;

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-amber-900/10">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
            <span>🏛️</span>
            <span>භාව 12 විග්‍රහය සහ කාරකත්ව (12 Bhavas Analysis)</span>
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            භාව ආරම්භක අංශක, අධිපති ග්‍රහයින් හා ජන්ම කාරකත්ව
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
              <th className="py-2.5 px-3">භාවය (Bhava)</th>
              <th className="py-2.5 px-3">රාශිය (Rashi)</th>
              <th className="py-2.5 px-3">භාවාධිපති (Lord)</th>
              <th className="py-2.5 px-3">අංශකය (Cusp)</th>
              <th className="py-2.5 px-3">ප්‍රධාන කාරකත්ව (Significations)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-900/10">
            {bhavas.map((b) => (
              <tr key={b.bhava} className="hover:bg-amber-50/50 transition-colors">
                <td className="py-2.5 px-3 font-bold text-stone-900 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-900 flex items-center justify-center text-[10px]">
                    {b.bhava}
                  </span>
                  <span>{b.bhava_name_si}</span>
                </td>
                <td className="py-2.5 px-3 font-medium text-stone-800">
                  {b.rashi_name_si}
                </td>
                <td className="py-2.5 px-3 font-semibold text-amber-900">
                  {b.lord_si || b.lord}
                </td>
                <td className="py-2.5 px-3 font-mono text-xs text-stone-600">
                  {typeof b.cusp_degree === 'number' ? formatDMS(b.cusp_degree) : '-'}
                </td>
                <td className="py-2.5 px-3 text-stone-600 text-xs">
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
