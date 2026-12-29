/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { PlanetData, YogaDetection } from '../types/astrology';
import { ShieldCheck, ShieldAlert, Gem, Flame } from 'lucide-react';
import { detectClassicalYogas } from '../utils/vedic/yogas';

interface QuickToolsProps {
  lagnaRashi?: number;
  planets?: Record<string, PlanetData>;
  yogas?: YogaDetection[];
  chartPositions?: Record<string, Array<{ planet: string; planet_si: string }>>;
}

const LAGNA_GEMS: Record<number, { gem_si: string; metal_si: string; finger_si: string }> = {
  1: { gem_si: 'රතු පබළු (Red Coral)', metal_si: 'රන් හෝ තඹ', finger_si: 'වෙදැඟිල්ල' },
  2: { gem_si: 'සුදු මැණික් / දියමන්ති (White Sapphire / Diamond)', metal_si: 'රිදී හෝ සුදු රන්', finger_si: 'සුළැඟිල්ල' },
  3: { gem_si: 'පච්ච (Emerald)', metal_si: 'රන්', finger_si: 'සුළැඟිල්ල' },
  4: { gem_si: 'මුතු (Pearl) / චන්ද්‍රකාන්ති', metal_si: 'රිදී', finger_si: 'සුළැඟිල්ල' },
  5: { gem_si: 'පද්මරාග (Ruby)', metal_si: 'රන් හෝ තඹ', finger_si: 'වෙදැඟිල්ල' },
  6: { gem_si: 'පච්ච (Emerald)', metal_si: 'රන්', finger_si: 'සුළැඟිල්ල' },
  7: { gem_si: 'දියමන්ති / සුදු නිල් (Diamond)', metal_si: 'රිදී', finger_si: 'වෙදැඟිල්ල' },
  8: { gem_si: 'රතු පබළු (Red Coral)', metal_si: 'රන්', finger_si: 'වෙදැඟිල්ල' },
  9: { gem_si: 'පුෂ්පරාග (Yellow Sapphire)', metal_si: 'රන්', finger_si: 'දබරැඟිල්ල' },
  10: { gem_si: 'නිල් මැණික් (Blue Sapphire)', metal_si: 'යකඩ හෝ රිදී', finger_si: 'මැදැඟිල්ල' },
  11: { gem_si: 'නිල් මැණික් (Blue Sapphire)', metal_si: 'රිදී හෝ රන්', finger_si: 'මැදැඟිල්ල' },
  12: { gem_si: 'පුෂ්පරාග (Yellow Sapphire)', metal_si: 'රන්', finger_si: 'දබරැඟිල්ල' },
};

export const QuickAstrologyTools: React.FC<QuickToolsProps> = ({
  lagnaRashi = 4,
  planets,
  yogas,
}) => {
  // Authoritative Kuja Dosha check matching Predictions & Yogas tabs
  const effectiveYogas = yogas && yogas.length >= 0 ? yogas : planets ? detectClassicalYogas(lagnaRashi, planets) : [];
  const kujaYoga = effectiveYogas.find((y) => y.id === 'kuja_dosha');
  const marsHouse = planets?.Mars ? (((planets.Mars.rashi - lagnaRashi) + 12) % 12) + 1 : 0;
  const hasKujaDosha = Boolean(kujaYoga && !kujaYoga.is_cancelled);
  const isCancelled = Boolean(kujaYoga?.is_cancelled);

  const gemInfo = LAGNA_GEMS[lagnaRashi] || {
    gem_si: 'මුතු (Pearl)',
    metal_si: 'රිදී',
    finger_si: 'සුළැඟිල්ල',
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Mangala Dosha (කුජ දෝෂය) Card */}
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-amber-900/10">
          <Flame className="w-5 h-5 text-amber-700" />
          <h4 className="font-bold text-base text-stone-900">
            මංගල දෝෂ (කුජ දෝෂ) පරීක්ෂාව
          </h4>
        </div>

        <div className="flex items-center gap-3 mb-3">
          {isCancelled ? (
            <div className="flex items-center gap-2 text-amber-900 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-xl text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
              <span>කුජ {marsHouse} වැන්නේ — දෝෂ භංග නියමයකින් කුජ දෝෂය සමනය වී ඇත</span>
            </div>
          ) : hasKujaDosha ? (
            <div className="flex items-center gap-2 text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl text-xs font-bold">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span>කුජ {marsHouse} වැන්නේ පිහිටීම නිසා මංගල දෝෂයක් පවතී</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>කුජ {marsHouse} වැන්නේ — ප්‍රබල කුජ දෝෂයක් නොමැත (ශුභයි)</span>
            </div>
          )}
        </div>

        <p className="text-xs text-stone-600 leading-relaxed">
          {kujaYoga
            ? kujaYoga.cancellation_reason_si
              ? `${kujaYoga.description_si} භංග හේතුව: ${kujaYoga.cancellation_reason_si}`
              : kujaYoga.description_si
            : 'ලග්නයෙන් 1, 2, 4, 7, 8, 12 වැන්නන්හි කුජ නොපිහිටන බැවින් සම්භාව්‍ය කුජ දෝෂයක් නොයෙදේ.'}
        </p>
      </div>

      {/* Auspicious Gem (සුභ මැණික් ගල) Card */}
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-amber-900/10">
          <Gem className="w-5 h-5 text-amber-700" />
          <h4 className="font-bold text-base text-stone-900">
            ඔබේ ලග්නයට සුභ මැණික් ගල (Lucky Gemstone)
          </h4>
        </div>

        <div className="bg-amber-100/70 border border-amber-300/80 px-3 py-2 rounded-xl text-amber-950 font-bold text-sm mb-3 flex items-center justify-between">
          <span>{gemInfo.gem_si}</span>
          <span className="text-[11px] font-semibold text-amber-800">ලග්නාධිපති ශක්තිය</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-stone-700">
          <div className="p-2 bg-white rounded-lg border border-stone-200">
            <span className="block text-[10px] text-stone-500">පළඳින ලෝහය:</span>
            <span className="font-semibold">{gemInfo.metal_si}</span>
          </div>
          <div className="p-2 bg-white rounded-lg border border-stone-200">
            <span className="block text-[10px] text-stone-500">පළඳින ඇඟිල්ල:</span>
            <span className="font-semibold">{gemInfo.finger_si}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
