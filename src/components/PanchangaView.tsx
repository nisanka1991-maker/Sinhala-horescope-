/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import type { FullHoroscope } from '../types/astrology';
import { calculateCurrentTransits } from '../utils/ephemeris';
import { calculateAccuratePanchanga } from '../utils/vedic/panchanga';
import { PanchangaCard } from './PanchangaCard';
import { Calendar, Sparkles } from 'lucide-react';

interface PanchangaViewProps {
  horoscope: FullHoroscope;
}

export const PanchangaView: React.FC<PanchangaViewProps> = ({ horoscope }) => {
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const dailyPanchanga = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    // Evaluate at 06:30 Asia/Colombo (01:00 UTC) around Sri Lankan sunrise
    const refDate = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 1, 0, 0));
    const transits = calculateCurrentTransits(
      horoscope.lagna.rashi,
      horoscope.chandra_lagna.rashi,
      refDate,
      horoscope.metadata?.node_mode || 'mean'
    );
    const p = calculateAccuratePanchanga(
      transits.planets.Sun.longitude,
      transits.planets.Moon.longitude,
      selectedDate,
      '06:30'
    );
    return { p, ayanamsa: transits.ayanamsa_value };
  }, [selectedDate, horoscope]);

  return (
    <div className="space-y-6">
      <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-amber-700" />
              <span>පඤ්චාංගය (Daily &amp; Birth Panchanga)</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              තෝරාගත් දිනයේ දෛනික පඤ්චාංගය සහ <strong>{horoscope.birth_details?.name || 'ඔබගේ කේන්දරයේ'}</strong> ජන්ම පඤ්චාංගය
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="panchanga-date" className="text-xs font-semibold text-stone-700">
              දිනය:
            </label>
            <input
              id="panchanga-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 bg-white border border-stone-300 rounded-xl text-xs font-medium text-stone-900 focus:ring-2 focus:ring-amber-600 outline-hidden"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-950 bg-amber-50/70 px-3.5 py-2 rounded-xl border border-amber-200/70">
          <Sparkles className="w-4 h-4 text-amber-700" />
          <span>
            <strong>{selectedDate}</strong> දින උදෑසන (06:30 Asia/Colombo) පඤ්චාංගය • ලහිරි අයනාංශය:{' '}
            {dailyPanchanga.ayanamsa.toFixed(4)}°
          </span>
        </div>

        <PanchangaCard
          panchanga={dailyPanchanga.p as FullHoroscope['panchanga']}
          chandraNakshatra={dailyPanchanga.p.nakshatra}
        />
      </div>

      {/* User's Birth Panchanga */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-stone-800 px-1">
          ඔබගේ ජන්ම පඤ්චාංගය ({horoscope.birth_details?.birth_date} • {horoscope.birth_details?.birth_time})
        </h3>
        <PanchangaCard
          panchanga={horoscope.panchanga}
          chandraNakshatra={{
            name_si: horoscope.chandra_lagna.nakshatra_name_si,
            lord_si: horoscope.chandra_lagna.lord_si || 'සූර්ය',
            pada: horoscope.chandra_lagna.pada,
          }}
        />
      </div>
    </div>
  );
};
