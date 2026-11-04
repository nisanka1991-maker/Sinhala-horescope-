/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { PlanetData } from '../types/astrology';
import { formatDMS } from '../utils/astrology';

interface PlanetaryTableProps {
  planets?: Record<string, PlanetData>;
  navamsaPlanets?: Record<string, { rashi: number; rashi_name_si: string; name_si: string }>;
}

const PLANET_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

export const PlanetaryTable: React.FC<PlanetaryTableProps> = ({ planets, navamsaPlanets }) => {
  if (!planets) return null;

  return (
    <div className="overflow-x-auto rounded-xl border border-amber-900/15 shadow-xs bg-white">
      <table className="w-full text-left text-xs sm:text-sm">
        <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
          <tr>
            <th className="py-3 px-3 sm:px-4">ග්‍රහයා (Planet)</th>
            <th className="py-3 px-3 sm:px-4">රාශිය (Rashi)</th>
            <th className="py-3 px-3 sm:px-4">නවාංශය (Navamsa)</th>
            <th className="py-3 px-3 sm:px-4">නක්ෂත්‍රය (Nakshatra)</th>
            <th className="py-3 px-2 sm:px-3 text-center">පාදය (Pada)</th>
            <th className="py-3 px-3 sm:px-4">අංශක (Deg)</th>
            <th className="py-3 px-3 sm:px-4 text-center">තත්ත්වය (Status)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-amber-900/10">
          {PLANET_ORDER.map((pKey) => {
            const p = planets[pKey];
            if (!p) return null;

            const navData = navamsaPlanets?.[pKey];
            const navRashiName = navData?.rashi_name_si || p.rashi_name_si;

            return (
              <tr key={pKey} className="hover:bg-amber-50/60 transition-colors">
                <td className="py-2.5 px-3 sm:px-4 font-semibold text-stone-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-amber-100/90 text-amber-900 font-bold flex items-center justify-center text-xs">
                    {p.short_si || p.name_si?.[0]}
                  </span>
                  <span>{p.name_si}</span>
                  <span className="text-[11px] text-stone-400 font-normal">({p.name_en})</span>
                </td>
                <td className="py-2.5 px-3 sm:px-4 font-medium text-stone-800">
                  {p.rashi_name_si}
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-stone-700">
                  {navRashiName}
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-stone-800">
                  {p.nakshatra_name_si}
                </td>
                <td className="py-2.5 px-2 sm:px-3 text-center font-bold text-amber-900">
                  {p.pada}
                </td>
                <td className="py-2.5 px-3 sm:px-4 font-mono text-xs text-stone-600">
                  {typeof p.degree_in_rashi === 'number' ? formatDMS(p.degree_in_rashi) : '-'}
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {p.retrograde && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        වක්‍ර
                      </span>
                    )}
                    {p.is_exalted ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        උච්ච (Exalted)
                      </span>
                    ) : p.is_debilitated ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                        නීච (Debilitated)
                      </span>
                    ) : p.is_own_sign ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        ස්වක්ෂේත්‍ර
                      </span>
                    ) : (
                      <span className="text-xs text-stone-500">
                        {p.status_si || 'සාමාන්‍ය'}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
