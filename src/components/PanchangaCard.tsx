/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Moon, Sun, Compass, Sparkles, Clock } from 'lucide-react';

interface PanchangaCardProps {
  panchanga?: {
    tithi: {
      tithi_num: number;
      name_si: string;
      paksha_si?: string;
      explanation_si?: string;
    };
    yoga: {
      yoga_num: number;
      name_si: string;
      nature_si?: string;
      explanation_si?: string;
    };
    karana: {
      karana_num: number;
      name_si: string;
      type_si?: string;
      explanation_si?: string;
    };
    vara: {
      name_si: string;
      lord_si: string;
    };
  };
  chandraNakshatra?: {
    name_si: string;
    lord_si: string;
    pada: number;
  };
}

export const PanchangaCard: React.FC<PanchangaCardProps> = ({ panchanga, chandraNakshatra }) => {
  if (!panchanga) return null;

  const items = [
    {
      title: 'තිථිය (Tithi)',
      value: panchanga.tithi.name_si,
      sub: panchanga.tithi.paksha_si || '',
      note: panchanga.tithi.explanation_si || '',
      icon: Moon,
      color: 'bg-amber-50 border-amber-200 text-amber-900',
    },
    {
      title: 'නක්ෂත්‍රය (Nakshatra)',
      value: chandraNakshatra?.name_si || 'උත්‍රසල',
      sub: `පාදය: ${chandraNakshatra?.pada || 1} • අධිපති: ${chandraNakshatra?.lord_si || 'සූර්ය'}`,
      note: 'ජන්ම නැකත හා දශා ආරම්භක සාධකය',
      icon: Sparkles,
      color: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    },
    {
      title: 'යෝගය (Yoga)',
      value: panchanga.yoga.name_si,
      sub: `ස්වභාවය: ${panchanga.yoga.nature_si || 'ශුභ'}`,
      note: panchanga.yoga.explanation_si || '',
      icon: Compass,
      color: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    },
    {
      title: 'කරණය (Karana)',
      value: panchanga.karana.name_si,
      sub: `වර්ගය: ${panchanga.karana.type_si || 'චර'}`,
      note: panchanga.karana.explanation_si || '',
      icon: Clock,
      color: 'bg-amber-50 border-amber-200 text-amber-900',
    },
    {
      title: 'වාරය (Vara)',
      value: panchanga.vara.name_si,
      sub: `දින අධිපති: ${panchanga.vara.lord_si} ග්‍රහයා`,
      note: 'උපන් දිනය හා හෝරා ශක්තිය',
      icon: Sun,
      color: 'bg-rose-50 border-rose-200 text-rose-900',
    },
  ];

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 shadow-xs">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-amber-900/10">
        <span className="text-xl">📅</span>
        <h3 className="text-base sm:text-lg font-bold text-stone-900">
          ජන්ම පඤ්චාංගය (Birth Panchanga)
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex flex-col justify-between ${item.color}`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold opacity-75 mb-1.5">
                  <span>{item.title}</span>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="font-bold text-base sm:text-lg leading-tight mb-1">
                  {item.value}
                </div>
                {item.sub && (
                  <div className="text-xs font-medium opacity-90 mb-2">
                    {item.sub}
                  </div>
                )}
              </div>
              {item.note && (
                <div className="text-[11px] opacity-75 pt-1.5 border-t border-black/10">
                  {item.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
