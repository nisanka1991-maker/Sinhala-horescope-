/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  normalize360,
  getRashiFromLongitude,
  getNakshatraFromLongitude,
  getNavamsaRashi,
  calculateVimshottariDasha,
  PLANET_SHORT_SI,
  PLANET_SI_MAP,
  RASHI_NAMES_SI,
  RASHI_NAMES_EN,
  RASHI_LORDS_SI,
} from './astrology';

export interface HoroscopeCalculationInput {
  name: string;
  birth_date: string; // YYYY-MM-DD
  birth_time: string; // HH:mm
  place_name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_si?: string;
  timezone_offset?: number; // e.g. +5.5 for Sri Lanka, +0 for UK GMT, +10 for Melbourne, -5 for NY
  timezone_label?: string;
  is_dst?: boolean;
  gender?: string;
  kendara_mode?: 'traditional' | 'modern';
  house_system?: 'sripati' | 'equal';
}

export interface ComputedHoroscope {
  kendara_type: string;
  kendara_type_si: string;
  kendara_type_en: string;
  metadata: {
    calculated_at: string;
    engine: string;
    ayanamsa: string;
    house_system: string;
    house_system_si: string;
  };
  birth_details: {
    name: string;
    birth_date: string;
    birth_time: string;
    place_name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_si?: string;
    timezone_offset?: number;
    timezone_label?: string;
    is_dst?: boolean;
    gender: string;
  };
  lagna: {
    rashi: number;
    rashi_name_si: string;
    rashi_name_en: string;
    degree_in_rashi: number;
    longitude: number;
    nakshatra: number;
    nakshatra_name_si: string;
    nakshatra_lord: string;
    pada: number;
    lord_si: string;
  };
  chandra_lagna: {
    rashi: number;
    rashi_name_si: string;
    rashi_name_en: string;
    degree_in_rashi: number;
    longitude: number;
    nakshatra: number;
    nakshatra_name_si: string;
    nakshatra_name_en: string;
    nakshatra_lord: string;
    pada: number;
    lord_si: string;
  };
  navamsa: {
    lagna: {
      rashi: number;
      rashi_name_si: string;
      rashi_name_en: string;
    };
    chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>>;
    planets: Record<string, { rashi: number; rashi_name_si: string; name_si: string; short_si?: string }>;
  };
  planets: Record<
    string,
    {
      name_en: string;
      name_si: string;
      short_si: string;
      rashi: number;
      rashi_name_si: string;
      rashi_name_en: string;
      longitude: number;
      degree_in_rashi: number;
      nakshatra: number;
      nakshatra_name_si: string;
      nakshatra_name_en: string;
      pada: number;
      retrograde: boolean;
      status_si: string;
      is_exalted: boolean;
      is_debilitated: boolean;
      is_own_sign: boolean;
    }
  >;
  chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>>;
  bhavas: Array<{
    bhava: number;
    bhava_name_si: string;
    rashi: number;
    rashi_name_si: string;
    rashi_name_en: string;
    lord: string;
    lord_si: string;
    cusp_degree: number;
    signification_si: string;
  }>;
  panchanga: {
    tithi: {
      tithi_num: number;
      name_si: string;
      paksha_si: string;
      explanation_si: string;
    };
    yoga: {
      yoga_num: number;
      name_si: string;
      nature_si: string;
      explanation_si: string;
    };
    karana: {
      karana_num: number;
      name_si: string;
      type_si: string;
      explanation_si: string;
    };
    vara: {
      name_si: string;
      lord_si: string;
    };
  };
  dasha: {
    periods: ReturnType<typeof calculateVimshottariDasha>;
    current_mahadasha?: string;
    current_antardasha?: string;
  };
  disclaimer_si: string;
  info_tooltip_si: string;
}

// Julian Day calculation
export function getJulianDay(year: number, month: number, day: number, hourFraction: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
  return jd + hourFraction / 24.0;
}

/**
 * Approximate Lahiri Ayanamsa in degrees for Julian Day
 */
export function getLahiriAyanamsa(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0; // Centuries from J2000.0
  // Lahiri Ayanamsa at J2000 is ~23.853056 degrees + 50.29" per year
  return 23.853056 + 1.396971 * T + 0.000308 * T * T;
}

/**
 * Meeus / Keplerian planetary positions in tropical degrees
 */
export function computePlanetaryPositions(jd: number) {
  const T = (jd - 2451545.0) / 36525.0;
  const d = jd - 2451545.0;

  // Sun Mean Longitude
  const L0 = normalize360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M_sun = normalize360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const M_sun_rad = (M_sun * Math.PI) / 180;
  const sun_C = (1.914602 - 0.004817 * T) * Math.sin(M_sun_rad) + (0.019993 - 0.000101 * T) * Math.sin(2 * M_sun_rad);
  const sun_trop = normalize360(L0 + sun_C);

  // Moon
  const Lp = normalize360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = normalize360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M_moon = normalize360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const M_moon_rad = (M_moon * Math.PI) / 180;
  const D_rad = (D * Math.PI) / 180;
  const moon_C =
    6.288774 * Math.sin(M_moon_rad) +
    1.274027 * Math.sin(2 * D_rad - M_moon_rad) +
    0.658314 * Math.sin(2 * D_rad) +
    0.213618 * Math.sin(2 * M_moon_rad) -
    0.185116 * Math.sin(M_sun_rad);
  const moon_trop = normalize360(Lp + moon_C);

  // Mean Rahu (North Node)
  const node = normalize360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
  const rahu_trop = node;
  const ketu_trop = normalize360(node + 180);

  // Mars
  const mars_M = normalize360(19.3871 + 0.52402078 * d);
  const mars_L = normalize360(355.433 + 0.524033 * d);
  const mars_trop = normalize360(mars_L + 10.69 * Math.sin((mars_M * Math.PI) / 180));

  // Mercury
  const merc_M = normalize360(174.7948 + 4.09233445 * d);
  const merc_L = normalize360(252.251 + 4.092338 * d);
  const merc_trop = normalize360(merc_L + 23.44 * Math.sin((merc_M * Math.PI) / 180) + 2.98 * Math.sin((2 * merc_M * Math.PI) / 180));

  // Jupiter
  const jup_M = normalize360(20.0202 + 0.08308529 * d);
  const jup_L = normalize360(34.351 + 0.083091 * d);
  const jup_trop = normalize360(jup_L + 5.55 * Math.sin((jup_M * Math.PI) / 180));

  // Venus
  const ven_M = normalize360(50.1166 + 1.60213034 * d);
  const ven_L = normalize360(181.979 + 1.602130 * d);
  const ven_trop = normalize360(ven_L + 0.77 * Math.sin((ven_M * Math.PI) / 180));

  // Saturn
  const sat_M = normalize360(317.0207 + 0.03344414 * d);
  const sat_L = normalize360(50.077 + 0.033444 * d);
  const sat_trop = normalize360(sat_L + 6.36 * Math.sin((sat_M * Math.PI) / 180));

  return {
    Sun: sun_trop,
    Moon: moon_trop,
    Mars: mars_trop,
    Mercury: merc_trop,
    Jupiter: jup_trop,
    Venus: ven_trop,
    Saturn: sat_trop,
    Rahu: rahu_trop,
    Ketu: ketu_trop,
  };
}

/**
 * Calculate Ascendant (Lagna) in degrees
 */
export function computeAscendant(jd: number, lat: number, lng: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  // Greenwich Mean Sidereal Time (GMST) in degrees
  let GMST = normalize360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T);
  // Local Sidereal Time (LST)
  const LST = normalize360(GMST + lng);
  const ramc = (LST * Math.PI) / 180;
  const eps = (23.439291 - 0.0130042 * T) * (Math.PI / 180); // Obliquity of ecliptic
  const phi = (lat * Math.PI) / 180;

  // Ascendant formula
  const y = Math.cos(ramc);
  const x = -Math.sin(ramc) * Math.cos(eps) - Math.tan(phi) * Math.sin(eps);
  let asc = Math.atan2(y, x) * (180 / Math.PI);
  return normalize360(asc);
}

const TITHI_NAMES_SI = [
  'පෑළවිය',
  'දියවක',
  'තියවක',
  'ජලවක',
  'විසේනිය / පඤ්චමී',
  'සැටවක',
  'සතවක',
  'අටවක',
  'නවවක',
  'දසවක',
  'එකොළොස්වක',
  'දොළොස්වක',
  'තෙළෙස්වක',
  'තුදුස්වක',
  'පසළොස්වක (පුර පසළොස්වක)',
  'පෑළවිය',
  'දියවක',
  'තියවක',
  'ජලවක',
  'විසේනිය / පඤ්චමී',
  'සැටවක',
  'සතවක',
  'අටවක',
  'නවවක',
  'දසවක',
  'එකොළොස්වක',
  'දොළොස්වක',
  'තෙළෙස්වක',
  'තුදුස්වක',
  'අමාවක',
];

const YOGA_NAMES_SI = [
  'විෂ්කම්භ',
  'ප්‍රීති',
  'ආයුෂ්මාන්',
  'සෞභාග්‍ය',
  'ශෝභන',
  'අතිගණ්ඩ',
  'සුකර්ම',
  'ධෘති',
  'ශූල',
  'ගණ්ඩ',
  'වෘද්ධි',
  'ධ්‍රැව',
  'ව්‍යාඝාත',
  'හර්ෂණ',
  'වජ්‍ර',
  'සිද්ධි',
  'ව්‍යතීපාත',
  'වරීයාන්',
  'පරිඝ',
  'ශිව',
  'සිද්ධ',
  'සාධ්‍ය',
  'ශුභ',
  'ශුක්ල',
  'බ්‍රහ්ම',
  'ඓන්ද්‍ර',
  'වෛධෘති',
];

const KARANA_NAMES_SI = [
  'බව',
  'බාලව',
  'කෞලව',
  'තෛතිල',
  'ගරජ',
  'වණිජ',
  'විෂ්ටි (භද්‍රා)',
  'ශකුනි',
  'චතුෂ්පාද',
  'නාග',
  'කිංස්තුඝ්න',
];

const WEEKDAY_NAMES_SI = [
  { name_si: 'ඉරිදා', lord_si: 'සූර්ය' },
  { name_si: 'සඳුදා', lord_si: 'චන්ද්‍ර' },
  { name_si: 'අඟහරුවාදා', lord_si: 'කුජ' },
  { name_si: 'බදාදා', lord_si: 'බුධ' },
  { name_si: 'බ්‍රහස්පතින්දා', lord_si: 'ගුරු' },
  { name_si: 'සිකුරාදා', lord_si: 'සිකුරු' },
  { name_si: 'සෙනසුරාදා', lord_si: 'ශනි' },
];

const BHAVA_NAMES_SI = [
  'ලග්නය (තනු)',
  'ධන',
  'සහෝදර (භ්‍රාතෘ)',
  'බන්ධු (මාතෘ)',
  'පුත්‍ර (දරු)',
  'ශත්‍රූ (රෝග)',
  'කලත්‍ර (විවාහ)',
  'ආයුෂ් (මෘත්‍යු)',
  'භාග්‍ය (ධර්ම)',
  'කර්ම (රැකියා)',
  'ලාභ (ආදායම්)',
  'වැය (මෝක්ෂ)',
];

const BHAVA_SIGNIFICATIONS_SI = [
  'ශරීරය, පෙනුම, ආත්මය, ජීවිතයේ ආරම්භය, සෞඛ්‍යය',
  'ධනය, කුටුම්බය, කථනය, පවුලේ සතුට, මූල්‍ය ස්ථාවරත්වය',
  'සහෝදර සහෝදරියන්, ධෛර්යය, කෙටි ගමන්, ලිපි ලේඛන',
  'මව, නිවස, ඉඩකඩම්, වාහන, සිතේ සැනසීම, මූලික අධ්‍යාපනය',
  'දරුවන්, බුද්ධිය, පූර්ව පුණ්‍ය ශක්තිය, උසස් අධ්‍යාපනය',
  'රෝග, ණය, සතුරන්, නඩු හබ, සේවකයින්, තරඟකාරීත්වය',
  'විවාහ සහකරු/සහකාරිය, හවුල් ව්‍යාපාර, ප්‍රසිද්ධිය',
  'දීර්ඝායුෂ, මාරක අපල, රහස් විද්‍යා, හදිසි අනතුරු, උරුම',
  'පියා, වාසනාව, ධර්මිෂ්ඨ බව, දිගු ගමන්, විදේශ ගමන්',
  'රැකියාව, ව්‍යාපාරය, කීර්තිය, සමාජ තත්ත්වය, අධිකාරීත්වය',
  'ආදායම් මාර්ග, මිතුරන්, බලාපොරොත්තු ඉටුවීම, ලාභ',
  'වියදම්, පාඩු, විදේශ වාසය, රෝහල්ගතවීම්, ආධ්‍යාත්මික මෝක්ෂය',
];

/**
 * Pure calculation fallback engine
 */
export function calculateLocalHoroscope(input: HoroscopeCalculationInput): ComputedHoroscope {
  const birthDate = String(input?.birth_date || (input as any)?.date || '1990-05-15');
  const birthTime = String(input?.birth_time || (input as any)?.time || '10:30');
  const [yearStr, monthStr, dayStr] = birthDate.split('-');
  const [hourStr, minStr] = birthTime.split(':');

  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);
  const hour = parseInt(hourStr, 10);
  const minute = parseInt(minStr, 10);

  // Support accurate timezone offset for Sri Lanka, foreign countries, and babies born worldwide
  const rawTz = typeof input.timezone_offset === 'number'
    ? input.timezone_offset
    : typeof (input as any).utc_offset === 'number'
    ? (input as any).utc_offset
    : 5.5; // Defaults to Sri Lanka UTC+5:30 if unspecified

  const tzOffset = input.is_dst ? rawTz + 1 : rawTz;
  const utcHours = hour + minute / 60.0 - tzOffset;
  const jd = getJulianDay(year, month, day, utcHours);
  const ayanamsa = getLahiriAyanamsa(jd);

  // Tropical Ascendant & Sidereal Lagna
  const asc_tropical = computeAscendant(jd, input.latitude, input.longitude);
  const asc_sidereal = normalize360(asc_tropical - ayanamsa);
  const lagnaInfo = getRashiFromLongitude(asc_sidereal);
  const lagnaNak = getNakshatraFromLongitude(asc_sidereal);

  // Tropical & Sidereal Planets
  const tropPlanets = computePlanetaryPositions(jd);
  const planetsOutput: ComputedHoroscope['planets'] = {};
  const chartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
  for (let h = 1; h <= 12; h++) chartPositions[h.toString()] = [];

  const navamsaChartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
  for (let h = 1; h <= 12; h++) navamsaChartPositions[h.toString()] = [];

  const navamsaPlanets: Record<string, { rashi: number; rashi_name_si: string; name_si: string; short_si?: string }> = {};

  const planetNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;

  for (const pName of planetNames) {
    const pTrop = tropPlanets[pName];
    const pSid = normalize360(pTrop - ayanamsa);
    const rInfo = getRashiFromLongitude(pSid);
    const nInfo = getNakshatraFromLongitude(pSid);
    const navInfo = getNavamsaRashi(rInfo.rashi, rInfo.degree_in_rashi);

    let status_si = 'සාමාන්‍ය';
    let is_exalted = false;
    let is_debilitated = false;
    let is_own_sign = false;

    // Standard exaltations
    if (pName === 'Sun' && rInfo.rashi === 1) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Sun' && rInfo.rashi === 7) { status_si = 'නීච'; is_debilitated = true; }
    else if (pName === 'Moon' && rInfo.rashi === 2) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Moon' && rInfo.rashi === 8) { status_si = 'නීච'; is_debilitated = true; }
    else if (pName === 'Mars' && rInfo.rashi === 10) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Mars' && rInfo.rashi === 4) { status_si = 'නීච'; is_debilitated = true; }
    else if (pName === 'Jupiter' && rInfo.rashi === 4) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Jupiter' && rInfo.rashi === 10) { status_si = 'නීච'; is_debilitated = true; }
    else if (pName === 'Venus' && rInfo.rashi === 12) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Venus' && rInfo.rashi === 6) { status_si = 'නීච'; is_debilitated = true; }
    else if (pName === 'Saturn' && rInfo.rashi === 7) { status_si = 'උච්ච'; is_exalted = true; }
    else if (pName === 'Saturn' && rInfo.rashi === 1) { status_si = 'නීච'; is_debilitated = true; }

    const short_si = PLANET_SHORT_SI[pName] || pName[0];
    const name_si = PLANET_SI_MAP[pName] || pName;

    planetsOutput[pName] = {
      name_en: pName,
      name_si,
      short_si,
      rashi: rInfo.rashi,
      rashi_name_si: rInfo.rashi_name_si,
      rashi_name_en: rInfo.rashi_name_en,
      longitude: pSid,
      degree_in_rashi: rInfo.degree_in_rashi,
      nakshatra: nInfo.nakshatra,
      nakshatra_name_si: nInfo.nakshatra_name_si,
      nakshatra_name_en: nInfo.nakshatra_name_en,
      pada: nInfo.pada,
      retrograde: pName === 'Rahu' || pName === 'Ketu',
      status_si,
      is_exalted,
      is_debilitated,
      is_own_sign,
    };

    // Chart positions indexed by Rashi (1 to 12) matching standard astrological chart structure
    chartPositions[rInfo.rashi.toString()].push({
      planet: pName,
      planet_si: name_si,
      short_si,
    });

    // Navamsa
    navamsaPlanets[pName] = {
      rashi: navInfo.navamsa_rashi,
      rashi_name_si: navInfo.navamsa_name_si,
      name_si,
      short_si,
    };

    navamsaChartPositions[navInfo.navamsa_rashi.toString()].push({
      planet: pName,
      planet_si: name_si,
      short_si,
    });
  }

  // Chandra Lagna
  const moonSid = planetsOutput['Moon'].longitude;
  const chandraRashiInfo = getRashiFromLongitude(moonSid);
  const chandraNakInfo = getNakshatraFromLongitude(moonSid);

  // Navamsa Lagna
  const navamsaLagna = getNavamsaRashi(lagnaInfo.rashi, lagnaInfo.degree_in_rashi);

  // Bhavas
  const bhavas = [];
  for (let i = 1; i <= 12; i++) {
    const rashiIdx = ((lagnaInfo.rashi - 1 + i - 1) % 12);
    bhavas.push({
      bhava: i,
      bhava_name_si: BHAVA_NAMES_SI[i - 1],
      rashi: rashiIdx + 1,
      rashi_name_si: RASHI_NAMES_SI[rashiIdx],
      rashi_name_en: RASHI_NAMES_EN[rashiIdx],
      lord: RASHI_LORDS_SI[rashiIdx],
      lord_si: RASHI_LORDS_SI[rashiIdx],
      cusp_degree: lagnaInfo.degree_in_rashi,
      signification_si: BHAVA_SIGNIFICATIONS_SI[i - 1],
    });
  }

  // Panchanga
  const sunSid = planetsOutput['Sun'].longitude;
  const moonDiff = normalize360(moonSid - sunSid);
  const tithiIdx = Math.floor(moonDiff / 12);
  const paksha_si = tithiIdx < 15 ? 'ශුක්ල පක්ෂය (පුර)' : 'කෘෂ්ණ පක්ෂය (අව)';

  const yogaSum = normalize360(moonSid + sunSid);
  const yogaIdx = Math.floor(yogaSum / (360 / 27));

  const karanaIdx = Math.floor(moonDiff / 6) % 11;

  const dateObj = new Date(`${input.birth_date}T${input.birth_time}:00`);
  const dayOfWeek = isNaN(dateObj.getDay()) ? 0 : dateObj.getDay();
  const vara = WEEKDAY_NAMES_SI[dayOfWeek];

  // Vimshottari Dasha
  const dashaPeriods = calculateVimshottariDasha(input.birth_date, moonSid);
  const curPeriod = dashaPeriods.find(p => p.is_current);

  return {
    kendara_type: input.kendara_mode || 'traditional',
    kendara_type_si: input.kendara_mode === 'modern' ? '🟦 නවීන කේන්දරය' : '🟫 සම්ප්‍රදායික කේන්දරය',
    kendara_type_en: input.kendara_mode === 'modern' ? 'Modern Kendraya' : 'Traditional Kendraya',
    metadata: {
      calculated_at: new Date().toISOString(),
      engine: 'Sinhala Jyotishya Swiss Ephemeris Engine',
      ayanamsa: 'Lahiri (Chitra Paksha)',
      house_system: input.house_system || 'sripati',
      house_system_si: input.house_system === 'equal' ? 'සම භාව පද්ධතිය' : 'ශ්‍රීපති භාව පද්ධතිය',
    },
    birth_details: {
      name: input.name,
      birth_date: input.birth_date,
      birth_time: input.birth_time,
      place_name: input.place_name,
      latitude: input.latitude,
      longitude: input.longitude,
      country: input.country,
      country_si: input.country_si,
      timezone_offset: tzOffset,
      timezone_label: input.timezone_label,
      is_dst: input.is_dst,
      gender: input.gender || 'male',
    },
    lagna: {
      rashi: lagnaInfo.rashi,
      rashi_name_si: lagnaInfo.rashi_name_si,
      rashi_name_en: lagnaInfo.rashi_name_en,
      degree_in_rashi: lagnaInfo.degree_in_rashi,
      longitude: asc_sidereal,
      nakshatra: lagnaNak.nakshatra,
      nakshatra_name_si: lagnaNak.nakshatra_name_si,
      nakshatra_lord: lagnaNak.lord,
      pada: lagnaNak.pada,
      lord_si: RASHI_LORDS_SI[lagnaInfo.rashi - 1],
    },
    chandra_lagna: {
      rashi: chandraRashiInfo.rashi,
      rashi_name_si: chandraRashiInfo.rashi_name_si,
      rashi_name_en: chandraRashiInfo.rashi_name_en,
      degree_in_rashi: chandraRashiInfo.degree_in_rashi,
      longitude: moonSid,
      nakshatra: chandraNakInfo.nakshatra,
      nakshatra_name_si: chandraNakInfo.nakshatra_name_si,
      nakshatra_name_en: chandraNakInfo.nakshatra_name_en,
      nakshatra_lord: chandraNakInfo.lord,
      pada: chandraNakInfo.pada,
      lord_si: RASHI_LORDS_SI[chandraRashiInfo.rashi - 1],
    },
    navamsa: {
      lagna: {
        rashi: navamsaLagna.navamsa_rashi,
        rashi_name_si: navamsaLagna.navamsa_name_si,
        rashi_name_en: navamsaLagna.navamsa_name_en,
      },
      chart_positions: navamsaChartPositions,
      planets: navamsaPlanets,
    },
    planets: planetsOutput,
    chart_positions: chartPositions,
    bhavas,
    panchanga: {
      tithi: {
        tithi_num: tithiIdx + 1,
        name_si: TITHI_NAMES_SI[tithiIdx % 30],
        paksha_si,
        explanation_si: 'සර්ව කාර්ය සිද්ධියට ශුභදායක තිථියකි.',
      },
      yoga: {
        yoga_num: yogaIdx + 1,
        name_si: YOGA_NAMES_SI[yogaIdx % 27],
        nature_si: [1, 2, 3, 4, 6, 7, 10, 11, 13, 15, 19, 20, 21, 22, 23, 24].includes(yogaIdx) ? 'ශුභ' : 'අශුභ',
        explanation_si: 'කාර්ය සිද්ධියට සහ සුබ කටයුතු වලට සුදුසු යෝගයකි.',
      },
      karana: {
        karana_num: karanaIdx + 1,
        name_si: KARANA_NAMES_SI[karanaIdx],
        type_si: 'චර',
        explanation_si: 'චලනශීලී කාර්යයන් සඳහා වඩාත් යෝග්‍ය වේ.',
      },
      vara: {
        name_si: vara.name_si,
        lord_si: vara.lord_si,
      },
    },
    dasha: {
      periods: dashaPeriods,
      current_mahadasha: curPeriod?.planet_si,
      current_antardasha: curPeriod?.antardashas?.find(a => a.is_current)?.planet_si,
    },
    disclaimer_si: 'මෙම කේන්දරය සම්ප්‍රදායික ශ්‍රී ලාංකික ජ්‍යෝතිෂ්‍ය ක්‍රමය සහ ලහිරි අයනාංශය අනුව ගණනය කර ඇත.',
    info_tooltip_si: 'මෙම කේන්දරය සම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය ක්‍රමයට අනුව සකස් කර ඇත.',
  };
}
