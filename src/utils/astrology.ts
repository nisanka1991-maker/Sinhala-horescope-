/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlanetPosition {
  name: string;
  name_si: string;
  name_en: string;
  short_si: string;
  rashi: number; // 1 - 12
  rashi_name_si: string;
  rashi_name_en: string;
  longitude: number;
  degree_in_rashi: number;
  nakshatra: number; // 1 - 27
  nakshatra_name_si: string;
  nakshatra_name_en: string;
  pada: number; // 1 - 4
  retrograde: boolean;
  navamsa_rashi?: number;
  navamsa_rashi_si?: string;
  is_exalted?: boolean;
  is_debilitated?: boolean;
  is_own_sign?: boolean;
}

export interface LagnaInfo {
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  degree_in_rashi: number;
  longitude: number;
  nakshatra: number;
  nakshatra_name_si: string;
  nakshatra_lord: string;
  pada: number;
  gana?: string;
  yoni?: string;
  nadi?: string;
}

export interface DashaPeriod {
  planet: string;
  planet_si: string;
  lord: string;
  lord_si: string;
  years: number;
  remaining_years?: number;
  start_date: string;
  end_date: string;
  is_current?: boolean;
  progress_percent?: number;
  nature_si?: 'ශුභ' | 'අශුභ' | 'මිශ්‍ර';
  antardashas?: Array<{
    planet: string;
    planet_si: string;
    years: number;
    start_date: string;
    end_date: string;
    is_current?: boolean;
  }>;
}

export const RASHI_NAMES_SI = [
  'මේෂ',
  'වෘෂභ',
  'මිථුන',
  'කටක',
  'සිංහ',
  'කන්‍යා',
  'තුලා',
  'වෘශ්චික',
  'ධනු',
  'මකර',
  'කුම්භ',
  'මීන',
];

export const RASHI_NAMES_EN = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

export const RASHI_LORDS = [
  'Mars',
  'Venus',
  'Mercury',
  'Moon',
  'Sun',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Saturn',
  'Jupiter',
];

export const RASHI_LORDS_SI = [
  'කුජ',
  'සිකුරු',
  'බුධ',
  'චන්ද්‍ර',
  'සූර්ය',
  'බුධ',
  'සිකුරු',
  'කුජ',
  'ගුරු',
  'ශනි',
  'ශනි',
  'ගුරු',
];

export const NAKSHATRA_DATA: Array<{
  id: number;
  name_si: string;
  name_en: string;
  lord: string;
  lord_si: string;
  dasha_years: number;
}> = [
  { id: 1, name_si: 'අස්විද', name_en: 'Ashwini', lord: 'Ketu', lord_si: 'කේතු', dasha_years: 7 },
  { id: 2, name_si: 'බෙරණ', name_en: 'Bharani', lord: 'Venus', lord_si: 'සිකුරු', dasha_years: 20 },
  { id: 3, name_si: 'කැති', name_en: 'Krittika', lord: 'Sun', lord_si: 'සූර්ය', dasha_years: 6 },
  { id: 4, name_si: 'රෙහෙණ', name_en: 'Rohini', lord: 'Moon', lord_si: 'චන්ද්‍ර', dasha_years: 10 },
  { id: 5, name_si: 'මුවසිරස', name_en: 'Mrigashira', lord: 'Mars', lord_si: 'කුජ', dasha_years: 7 },
  { id: 6, name_si: 'අද', name_en: 'Ardra', lord: 'Rahu', lord_si: 'රාහු', dasha_years: 18 },
  { id: 7, name_si: 'පුනාවස', name_en: 'Punarvasu', lord: 'Jupiter', lord_si: 'ගුරු', dasha_years: 16 },
  { id: 8, name_si: 'පුෂ', name_en: 'Pushya', lord: 'Saturn', lord_si: 'ශනි', dasha_years: 19 },
  { id: 9, name_si: 'අස්ලිස', name_en: 'Ashlesha', lord: 'Mercury', lord_si: 'බුධ', dasha_years: 17 },

  { id: 10, name_si: 'මා', name_en: 'Magha', lord: 'Ketu', lord_si: 'කේතු', dasha_years: 7 },
  { id: 11, name_si: 'පුවපල්', name_en: 'Purva Phalguni', lord: 'Venus', lord_si: 'සිකුරු', dasha_years: 20 },
  { id: 12, name_si: 'උත්‍රපල්', name_en: 'Uttara Phalguni', lord: 'Sun', lord_si: 'සූර්ය', dasha_years: 6 },
  { id: 13, name_si: 'හත', name_en: 'Hasta', lord: 'Moon', lord_si: 'චන්ද්‍ර', dasha_years: 10 },
  { id: 14, name_si: 'සිත', name_en: 'Chitra', lord: 'Mars', lord_si: 'කුජ', dasha_years: 7 },
  { id: 15, name_si: 'සා', name_en: 'Swati', lord: 'Rahu', lord_si: 'රාහු', dasha_years: 18 },
  { id: 16, name_si: 'විසා', name_en: 'Vishakha', lord: 'Jupiter', lord_si: 'ගුරු', dasha_years: 16 },
  { id: 17, name_si: 'අනුර', name_en: 'Anuradha', lord: 'Saturn', lord_si: 'ශනි', dasha_years: 19 },
  { id: 18, name_si: 'දෙට', name_en: 'Jyeshtha', lord: 'Mercury', lord_si: 'බුධ', dasha_years: 17 },

  { id: 19, name_si: 'මුල', name_en: 'Mula', lord: 'Ketu', lord_si: 'කේතු', dasha_years: 7 },
  { id: 20, name_si: 'පුවසල', name_en: 'Purva Ashadha', lord: 'Venus', lord_si: 'සිකුරු', dasha_years: 20 },
  { id: 21, name_si: 'උත්‍රසල', name_en: 'Uttara Ashadha', lord: 'Sun', lord_si: 'සූර්ය', dasha_years: 6 },
  { id: 22, name_si: 'සවන', name_en: 'Shravana', lord: 'Moon', lord_si: 'චන්ද්‍ර', dasha_years: 10 },
  { id: 23, name_si: 'දෙනට', name_en: 'Dhanishta', lord: 'Mars', lord_si: 'කුජ', dasha_years: 7 },
  { id: 24, name_si: 'සියාවස', name_en: 'Shatabhisha', lord: 'Rahu', lord_si: 'රාහු', dasha_years: 18 },
  { id: 25, name_si: 'පුවපුටුප', name_en: 'Purva Bhadrapada', lord: 'Jupiter', lord_si: 'ගුරු', dasha_years: 16 },
  { id: 26, name_si: 'උත්‍රපුටුප', name_en: 'Uttara Bhadrapada', lord: 'Saturn', lord_si: 'ශනි', dasha_years: 19 },
  { id: 27, name_si: 'රේවති', name_en: 'Revati', lord: 'Mercury', lord_si: 'බුධ', dasha_years: 17 },
];

export const PLANET_SHORT_SI: Record<string, string> = {
  Sun: 'ර',
  Moon: 'ච',
  Mars: 'කු',
  Mercury: 'බු',
  Jupiter: 'ගු',
  Venus: 'සි',
  Saturn: 'ශ',
  Rahu: 'රා',
  Ketu: 'කේ',
};

export const PLANET_ORDER_VIMSHOTTARI = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
];

export const PLANET_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

export const PLANET_SI_MAP: Record<string, string> = {
  Sun: 'සූර්ය',
  Moon: 'චන්ද්‍ර',
  Mars: 'කුජ',
  Mercury: 'බුධ',
  Jupiter: 'ගුරු',
  Venus: 'සිකුරු',
  Saturn: 'ශනි',
  Rahu: 'රාහු',
  Ketu: 'කේතු',
};

/**
 * Normalizes an angle into [0, 360)
 */
export function normalize360(deg: number): number {
  let val = deg % 360;
  if (val < 0) val += 360;
  return val;
}

/**
 * Calculate Rashi index (1-12) from sidereal longitude (0 - 360)
 */
export function getRashiFromLongitude(longitude: number): {
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  degree_in_rashi: number;
} {
  const norm = normalize360(longitude);
  const rashiIndex = Math.floor(norm / 30); // 0 - 11
  const rashi = rashiIndex + 1; // 1 - 12
  const degree_in_rashi = norm % 30;

  return {
    rashi,
    rashi_name_si: RASHI_NAMES_SI[rashiIndex],
    rashi_name_en: RASHI_NAMES_EN[rashiIndex],
    degree_in_rashi,
  };
}

/**
 * Calculate Nakshatra (1-27) and Pada (1-4) from sidereal longitude
 */
export function getNakshatraFromLongitude(longitude: number) {
  const norm = normalize360(longitude);
  const nakshatraSpan = 360 / 27; // 13.333333° = 13° 20'
  const index = Math.floor(norm / nakshatraSpan); // 0 - 26
  const remainder = norm % nakshatraSpan;
  const padaSpan = nakshatraSpan / 4; // 3.333333° = 3° 20'
  const pada = Math.min(4, Math.floor(remainder / padaSpan) + 1);

  const data = NAKSHATRA_DATA[index];
  return {
    nakshatra: data.id,
    nakshatra_name_si: data.name_si,
    nakshatra_name_en: data.name_en,
    lord: data.lord,
    lord_si: data.lord_si,
    pada,
    progress_in_nakshatra: remainder / nakshatraSpan,
    dasha_years: data.dasha_years,
  };
}

/**
 * Calculate Navamsa sign (1-12) from Rashi and degree in Rashi
 * In Vedic astrology:
 * Fire signs (Aries 1, Leo 5, Sag 9): Navamsa starts at Aries (1)
 * Earth signs (Taurus 2, Virgo 6, Cap 10): Navamsa starts at Capricorn (10)
 * Air signs (Gemini 3, Libra 7, Aqu 11): Navamsa starts at Libra (7)
 * Water signs (Cancer 4, Scorpio 8, Pisces 12): Navamsa starts at Cancer (4)
 */
export function getNavamsaRashi(rashi: number, degreeInRashi: number): {
  navamsa_rashi: number;
  navamsa_name_si: string;
  navamsa_name_en: string;
} {
  const navamsaIndex = Math.floor(degreeInRashi / (30 / 9)); // 0 - 8

  let startRashi = 1;
  const elementGroup = (rashi - 1) % 4; // 0=Fire, 1=Earth, 2=Air, 3=Water
  if (elementGroup === 0) startRashi = 1; // Aries
  else if (elementGroup === 1) startRashi = 10; // Capricorn
  else if (elementGroup === 2) startRashi = 7; // Libra
  else if (elementGroup === 3) startRashi = 4; // Cancer

  const navRashi = ((startRashi - 1 + navamsaIndex) % 12) + 1;
  return {
    navamsa_rashi: navRashi,
    navamsa_name_si: RASHI_NAMES_SI[navRashi - 1],
    navamsa_name_en: RASHI_NAMES_EN[navRashi - 1],
  };
}

/**
 * Calculate Vimshottari Dasha periods starting from birth date and Moon longitude
 */
export function calculateVimshottariDasha(
  birthDateStr: string,
  moonLongitude: number,
  currentDate: Date = new Date()
): DashaPeriod[] {
  const nak = getNakshatraFromLongitude(moonLongitude);
  let birthDate: Date;
  if (birthDateStr && birthDateStr.includes('-')) {
    const [y, m, d] = birthDateStr.split('-').map(Number);
    birthDate = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 0, 0, 0));
  } else {
    birthDate = new Date(birthDateStr);
  }
  if (isNaN(birthDate.getTime())) {
    return [];
  }

  // Balance of dasha at birth: portion of nakshatra remaining to be traversed
  const remainingFraction = 1 - nak.progress_in_nakshatra;
  const initialLord = nak.lord;
  const initialTotalYears = PLANET_YEARS[initialLord];
  const initialRemainingYears = initialTotalYears * remainingFraction;

  const startIndex = PLANET_ORDER_VIMSHOTTARI.indexOf(initialLord);
  const periods: DashaPeriod[] = [];

  let runningDate = new Date(birthDate.getTime());

  for (let i = 0; i < 9; i++) {
    const pIndex = (startIndex + i) % 9;
    const planetName = PLANET_ORDER_VIMSHOTTARI[pIndex];
    const totalYears = PLANET_YEARS[planetName];
    const isFirst = i === 0;
    const durationYears = isFirst ? initialRemainingYears : totalYears;

    const startDate = new Date(runningDate.getTime());
    // Add years as days (365.25 days per year)
    const endMs = startDate.getTime() + durationYears * 365.25 * 24 * 3600 * 1000;
    const endDate = new Date(endMs);

    // Check if current date is inside this period
    const isCurrent = currentDate >= startDate && currentDate < endDate;
    let progressPercent = 0;
    if (isCurrent) {
      const elapsed = currentDate.getTime() - startDate.getTime();
      const total = endDate.getTime() - startDate.getTime();
      progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
    }

    // Determine nature
    const favorablePlanets = ['Jupiter', 'Venus', 'Moon', 'Mercury'];
    const challengingPlanets = ['Saturn', 'Mars', 'Rahu', 'Ketu'];
    let nature_si: 'ශුභ' | 'අශුභ' | 'මිශ්‍ර' = 'මිශ්‍ර';
    if (favorablePlanets.includes(planetName)) nature_si = 'ශුභ';
    else if (challengingPlanets.includes(planetName)) nature_si = 'අශුභ';

    // Sub-periods (Antardashas)
    const antardashas = [];
    const subStartIndex = pIndex;
    let subRunningDate = new Date(startDate.getTime());

    for (let j = 0; j < 9; j++) {
      const subIdx = (subStartIndex + j) % 9;
      const subPlanet = PLANET_ORDER_VIMSHOTTARI[subIdx];
      const subYears = (PLANET_YEARS[subPlanet] / 120) * durationYears;
      const subStart = new Date(subRunningDate.getTime());
      const subEnd = new Date(subStart.getTime() + subYears * 365.25 * 24 * 3600 * 1000);

      const isSubCurrent = currentDate >= subStart && currentDate < subEnd;

      antardashas.push({
        planet: subPlanet,
        planet_si: PLANET_SI_MAP[subPlanet],
        years: parseFloat(subYears.toFixed(2)),
        start_date: subStart.toISOString().split('T')[0],
        end_date: subEnd.toISOString().split('T')[0],
        is_current: isSubCurrent,
      });

      subRunningDate = subEnd;
    }

    periods.push({
      planet: planetName,
      planet_si: PLANET_SI_MAP[planetName],
      lord: planetName,
      lord_si: PLANET_SI_MAP[planetName],
      years: parseFloat(durationYears.toFixed(1)),
      remaining_years: isFirst ? parseFloat(initialRemainingYears.toFixed(1)) : totalYears,
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      is_current: isCurrent,
      progress_percent: progressPercent,
      nature_si,
      antardashas,
    });

    runningDate = endDate;
  }

  return periods;
}

/**
 * Format degrees to degrees and minutes (e.g. 24° 15')
 */
export function formatDMS(degree: number): string {
  const d = Math.floor(degree);
  const m = Math.floor((degree - d) * 60);
  return `${d}° ${m.toString().padStart(2, '0')}'`;
}
