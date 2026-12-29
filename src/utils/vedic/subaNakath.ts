/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { NAKSHATRA_DATA, RASHI_NAMES_SI } from '../astrology';
import { calculateCurrentTransits } from '../ephemeris';
import { calculateAccuratePanchanga } from './panchanga';

export interface TaraBalaInfo {
  taraNum: number; // 1..9
  name_si: string;
  name_en: string;
  isAuspicious: boolean;
  quality: 'excellent' | 'good' | 'caution' | 'avoid';
  meaning_si: string;
}

export interface DailyMuhurtaItem {
  dateIso: string;
  displayDate_si: string;
  vara_si: string;
  tithi_si: string;
  nakshatra_si: string;
  nakshatra_num: number;
  moon_rashi_si: string;
  moon_rashi: number;
  taraBala: TaraBalaInfo;
  chandraBalaHouse: number; // 1..12 from natal Moon
  chandraBalaGood: boolean;
  overallRating: 'excellent' | 'good' | 'moderate' | 'avoid';
  overallLabel_si: string;
  score: number; // 0..100
  bestActivities_si: string[];
  avoidNote_si?: string;
}

export const TARA_BALA_TABLE: TaraBalaInfo[] = [
  {
    taraNum: 1,
    name_si: 'ජන්ම තාරාව',
    name_en: 'Janma',
    isAuspicious: false,
    quality: 'caution',
    meaning_si: 'සැලකිලිමත් විය යුතු දිනයකි; සාමාන්‍ය කටයුතු සඳහා සුදුසු වුවද ප්‍රධාන ආරම්භයන්ට මග හැරීම හොඳයි.',
  },
  {
    taraNum: 2,
    name_si: 'සම්පත් තාරාව',
    name_en: 'Sampat',
    isAuspicious: true,
    quality: 'excellent',
    meaning_si: 'ධන සම්පත්, ව්‍යාපාර, ආයෝජන සහ අලුත් වැඩ ආරම්භයට ඉතා සුබදායකයි.',
  },
  {
    taraNum: 3,
    name_si: 'විපත් තාරාව',
    name_en: 'Vipat',
    isAuspicious: false,
    quality: 'avoid',
    meaning_si: 'බාධා සහ අනපේක්ෂිත ගැටලු මතු විය හැකි බැවින් වැදගත් ගමන් හා ගිවිසුම් කල් දමන්න.',
  },
  {
    taraNum: 4,
    name_si: 'ක්ෂේම තාරාව',
    name_en: 'Kshema',
    isAuspicious: true,
    quality: 'excellent',
    meaning_si: 'ආරක්ෂාව, සුවසෙත, නිවාස/දේපළ සහ පවුලේ සුබ කටයුතු සඳහා ඉතා යහපත්.',
  },
  {
    taraNum: 5,
    name_si: 'ප්‍රත්‍යාරි තාරාව',
    name_en: 'Pratyak',
    isAuspicious: false,
    quality: 'avoid',
    meaning_si: 'විරෝධතා හා ප්‍රමාදයන් ඇතිවිය හැකි දිනයකි; විශාල අවදානම් නොගන්න.',
  },
  {
    taraNum: 6,
    name_si: 'සාධක තාරාව',
    name_en: 'Sadhaka',
    isAuspicious: true,
    quality: 'excellent',
    meaning_si: 'අරමුණු ජයගැනීම, විභාග, රැකියා සම්මුඛ පරීක්ෂණ හා ජයග්‍රහණ සඳහා අතිශයින් සුබයි.',
  },
  {
    taraNum: 7,
    name_si: 'වධ (නෛධන) තාරාව',
    name_en: 'Naidhana',
    isAuspicious: false,
    quality: 'avoid',
    meaning_si: 'සාම්ප්‍රදායිකව අසුබ තාරාවක් ලෙස සැලකේ; වැදගත් නැකත් කටයුතු වෙනත් දිනයකට යොදාගන්න.',
  },
  {
    taraNum: 8,
    name_si: 'මිත්‍ර තාරාව',
    name_en: 'Mitra',
    isAuspicious: true,
    quality: 'good',
    meaning_si: 'මිතුරු සබඳතා, සාකච්ඡා, විවාහ කටයුතු සහ හවුල් ව්‍යාපාර සඳහා සුබදායකයි.',
  },
  {
    taraNum: 9,
    name_si: 'පරම මිත්‍ර තාරාව',
    name_en: 'Param Mitra',
    isAuspicious: true,
    quality: 'excellent',
    meaning_si: 'සෑම සුබ කටයුත්තකටම, විශේෂයෙන් ගමන්, ආගමික හා පවුලේ උත්සව වලට ඉතාමත් හිතකරයි.',
  },
];

// Activities traditionally favored by specific nakshatras (1..27)
const TRAVEL_NAKS = new Set([1, 5, 7, 8, 13, 15, 17, 22, 23, 27]);
const BUSINESS_NAKS = new Set([1, 4, 5, 7, 8, 12, 13, 15, 17, 21, 22, 26, 27]);
const EDUCATION_NAKS = new Set([1, 5, 7, 8, 13, 14, 15, 17, 22, 23, 24, 27]);
const MARRIAGE_NAKS = new Set([4, 5, 11, 12, 13, 15, 17, 19, 21, 26, 27]);
const PROPERTY_NAKS = new Set([4, 8, 12, 13, 15, 17, 21, 26, 27]);

const AVOID_TITHIS = new Set([4, 9, 14, 19, 24, 29, 30]); // Rikta (4,9,14) & Amavasya

export function getTaraBala(natalNakNum: number, transitNakNum: number): TaraBalaInfo {
  const n1 = Math.max(1, Math.min(27, Math.round(natalNakNum)));
  const n2 = Math.max(1, Math.min(27, Math.round(transitNakNum)));
  const dist = ((n2 - n1 + 27) % 27) + 1;
  const idx = ((dist - 1) % 9);
  return TARA_BALA_TABLE[idx];
}

/**
 * Generates an authentic daily Suba Nakath (Tara Bala + Chandra Bala) forecast
 * for the next `days` days anchored strictly to the user's natal Moon Nakshatra & Rashi.
 */
export function calculateSubaNakathForecast(
  natalMoonNakshatraNum: number,
  natalMoonRashi: number,
  natalLagnaRashi: number,
  nodeMode: 'mean' | 'true' = 'mean',
  startDate: Date = new Date(),
  days = 14
): DailyMuhurtaItem[] {
  const results: DailyMuhurtaItem[] = [];

  for (let i = 0; i < days; i++) {
    // Evaluate at 09:00 Asia/Colombo (03:30 UTC) as the representative morning Muhurta snapshot
    const d = new Date(Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate() + i,
      3,
      30,
      0
    ));

    const isoDate = d.toISOString().slice(0, 10);
    const transits = calculateCurrentTransits(natalLagnaRashi, natalMoonRashi, d, nodeMode);
    const sunLon = transits.planets.Sun.longitude;
    const moonLon = transits.planets.Moon.longitude;
    const panchanga = calculateAccuratePanchanga(sunLon, moonLon, isoDate, '09:00');

    const transitNakNum = panchanga.nakshatra.nakshatra_num;
    const moonRashi = transits.planets.Moon.rashi;
    const tara = getTaraBala(natalMoonNakshatraNum, transitNakNum);
    const chandraBalaHouse = ((moonRashi - natalMoonRashi + 12) % 12) + 1;
    // Classic Chandra Bala favorable houses: 1, 3, 6, 7, 10, 11 (avoiding Ashtama Chandra = 8)
    const chandraBalaGood = [1, 3, 6, 7, 10, 11].includes(chandraBalaHouse);
    const isAvoidTithi = AVOID_TITHIS.has(panchanga.tithi.tithi_num);

    let score = 50;
    if (tara.quality === 'excellent') score += 30;
    else if (tara.quality === 'good') score += 20;
    else if (tara.quality === 'caution') score -= 10;
    else score -= 30;

    if (chandraBalaGood) score += 20;
    else if (chandraBalaHouse === 8) score -= 25;
    else if (chandraBalaHouse === 12 || chandraBalaHouse === 4) score -= 10;

    if (isAvoidTithi) score -= 12;
    score = Math.max(5, Math.min(100, score));

    let overallRating: DailyMuhurtaItem['overallRating'] = 'moderate';
    let overallLabel_si = 'මධ්‍යමයි';
    if (score >= 80 && tara.isAuspicious && chandraBalaHouse !== 8) {
      overallRating = 'excellent';
      overallLabel_si = 'අති සුබයි';
    } else if (score >= 60 && tara.isAuspicious) {
      overallRating = 'good';
      overallLabel_si = 'සුබයි';
    } else if (score < 40 || chandraBalaHouse === 8) {
      overallRating = 'avoid';
      overallLabel_si = 'මග හැරීම සුදුසුයි';
    }

    const bestActivities_si: string[] = [];
    if (overallRating === 'excellent' || overallRating === 'good') {
      if (BUSINESS_NAKS.has(transitNakNum)) bestActivities_si.push('ව්‍යාපාර / ආයෝජන');
      if (TRAVEL_NAKS.has(transitNakNum)) bestActivities_si.push('ගමන් බිමන්');
      if (EDUCATION_NAKS.has(transitNakNum)) bestActivities_si.push('අධ්‍යාපන / අකුරු කියවීම');
      if (MARRIAGE_NAKS.has(transitNakNum) && !isAvoidTithi) bestActivities_si.push('විවාහ / මංගල කතාබහ');
      if (PROPERTY_NAKS.has(transitNakNum) && !isAvoidTithi) bestActivities_si.push('නිවාස / දේපළ');
      if (bestActivities_si.length === 0) bestActivities_si.push('සාමාන්‍ය සුබ කටයුතු');
    }

    let avoidNote_si: string | undefined;
    if (chandraBalaHouse === 8) {
      avoidNote_si = 'අෂ්ටම චන්ද්‍ර (8 වැන්නේ සඳු) — වැදගත් ආරම්භයන් හා දිගු ගමන් සීමා කරන්න.';
    } else if (!tara.isAuspicious) {
      avoidNote_si = `${tara.name_si}: ${tara.meaning_si}`;
    } else if (isAvoidTithi) {
      avoidNote_si = `${panchanga.tithi.name_si} (රික්ත/අමාවක) — නව සුබ ආරම්භයන්ට මග හැරීම සම්ප්‍රදායයි.`;
    }

    const displayDate_si = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

    results.push({
      dateIso: isoDate,
      displayDate_si,
      vara_si: panchanga.vara.name_si,
      tithi_si: `${panchanga.tithi.paksha_si} ${panchanga.tithi.name_si}`,
      nakshatra_si: NAKSHATRA_DATA[transitNakNum - 1]?.name_si || panchanga.nakshatra.name_si,
      nakshatra_num: transitNakNum,
      moon_rashi_si: RASHI_NAMES_SI[moonRashi - 1],
      moon_rashi: moonRashi,
      taraBala: tara,
      chandraBalaHouse,
      chandraBalaGood,
      overallRating,
      overallLabel_si,
      score,
      bestActivities_si,
      avoidNote_si,
    });
  }

  return results;
}
