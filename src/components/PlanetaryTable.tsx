/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { PlanetData } from '../types/astrology';
import { formatDMS } from '../utils/astrology';

interface PlanetaryTableProps {
  planets?: Record<string, PlanetData>;
  navamsaPlanets?: Record<string, { rashi: number; rashi_name_si: string; name_si?: string; planet_si?: string }>;
}

const PLANET_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

export const PlanetaryTable: React.FC<PlanetaryTableProps> = ({ planets, navamsaPlanets }) => {
  if (!planets) return null;

  return (
    <div className="overflow-x-auto rounded-xl border border-amber-900/15 shadow-xs bg-white">
      <table className="w-full text-left text-xs sm:text-sm">
        <thead className="bg-[#f7efe0] text-amber-950 font-bold border-b border-amber-900/10">
          <tr>
            <th className="py-3 px-3">ග්‍රහයා</th>
            <th className="py-3 px-3">රාශිය</th>
            <th className="py-3 px-2.5">භාවය (ශ්‍රීපති)</th>
            <th className="py-3 px-3">නවාංශය (D9)</th>
            <th className="py-3 px-3">නක්ෂත්‍රය (පාදය)</th>
            <th className="py-3 px-3">අංශකය</th>
            <th className="py-3 px-2.5 text-right hidden md:table-cell">අක්ෂාංශ / වේගය</th>
            <th className="py-3 px-3">බලය / තත්ත්වය</th>
            <th className="py-3 px-3 hidden lg:table-cell">දෘෂ්ටි / සංයෝග</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-amber-900/10">
          {PLANET_ORDER.map((pKey) => {
            const p = planets[pKey];
            if (!p) return null;

            const navData = navamsaPlanets?.[pKey];
            const navRashiName = navData?.rashi_name_si || p.rashi_name_si;

            const dignityBadge = p.is_exalted
              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
              : p.is_debilitated
              ? 'bg-rose-100 text-rose-900 border-rose-300'
              : p.is_moolatrikona
              ? 'bg-sky-100 text-sky-900 border-sky-300'
              : p.is_own_sign
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : 'bg-stone-100 text-stone-700 border-stone-200';

            return (
              <tr key={pKey} className="hover:bg-amber-50/60 transition-colors align-top">
                <td className="py-2.5 px-3 font-semibold text-stone-900 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-amber-100/90 text-amber-900 font-bold flex items-center justify-center text-xs shrink-0">
                      {p.short_si || p.name_si?.[0]}
                    </span>
                    <div>
                      <div>{p.name_si}</div>
                      <div className="text-[10px] text-stone-400 font-normal">
                        {p.name_en}
                        {p.functional_nature_si ? ` • ${p.functional_nature_si}` : ''}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-3 font-medium text-stone-800 whitespace-nowrap">
                  <div>{p.rashi_name_si}</div>
                  <div className="text-[10px] text-stone-400">{p.rashi_name_en}</div>
                </td>
                <td className="py-2.5 px-2.5 whitespace-nowrap">
                  <div className="font-bold text-amber-900">
                    {p.house_sripati ?? p.house_whole_sign ?? '-'} වැන්න
                  </div>
                  {p.house_whole_sign && p.house_sripati && p.house_whole_sign !== p.house_sripati && (
                    <div className="text-[10px] text-stone-500">රාශි: {p.house_whole_sign}</div>
                  )}
                </td>
                <td className="py-2.5 px-3 text-stone-700 whitespace-nowrap">
                  {navRashiName}
                </td>
                <td className="py-2.5 px-3 text-stone-800 whitespace-nowrap">
                  <div>{p.nakshatra_name_si}</div>
                  <div className="text-[10px] text-amber-800 font-semibold">
                    පාදය {p.pada} {p.nakshatra_lord_si ? `• ${p.nakshatra_lord_si}` : ''}
                  </div>
                </td>
                <td className="py-2.5 px-3 font-mono text-xs text-stone-700 whitespace-nowrap">
                  {typeof p.degree_in_rashi === 'number' ? formatDMS(p.degree_in_rashi) : '-'}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono text-[11px] text-stone-600 hidden md:table-cell whitespace-nowrap">
                  <div>{typeof p.latitude === 'number' ? `${p.latitude.toFixed(2)}°` : '0.00°'}</div>
                  <div className={typeof p.speed === 'number' && p.speed < 0 ? 'text-purple-700 font-semibold' : 'text-stone-400'}>
                    {typeof p.speed === 'number' ? `${p.speed.toFixed(3)}°/d` : '-'}
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${dignityBadge}`}>
                      {p.dignity_si || p.status_si || 'සාමාන්‍ය'}
                    </span>
                    {p.retrograde && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                        වක්‍ර
                      </span>
                    )}
                    {p.is_combust && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-orange-100 text-orange-900 border border-orange-300">
                        අස්ත
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 px-3 text-[11px] text-stone-600 hidden lg:table-cell max-w-[220px]">
                  {p.aspects_houses && p.aspects_houses.length > 0 && (
                    <div>
                      <span className="font-semibold text-stone-700">දෘෂ්ටි:</span>{' '}
                      {p.aspects_houses.join(', ')} වැන්න
                    </div>
                  )}
                  {p.conjunct_with && p.conjunct_with.length > 0 && (
                    <div>
                      <span className="font-semibold text-amber-900">සංයෝග:</span>{' '}
                      {p.conjunct_with.join(', ')}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
