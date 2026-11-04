/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Astronomy from 'astronomy-engine';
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
    birth_utc?: string;
    julian_day?: number;
    ayanamsa_value?: number;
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
 * Official Indian Astronomical Ephemeris Chitrapaksha Lahiri Ayanamsa.
 * Epoch J2000.0 (JD 2451545.0) = 23° 51' 25.53" = 23.857092°
 * Precession = 50.290966" / year = 1.396971° / century
 */
export function getLahiriAyanamsa(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0; // Centuries from J2000.0
  return 23.857092 + 1.396971 * T + 0.000308 * T * T;
}

export interface PlanetaryAstronomicalData {
  tropical: number;
  sidereal: number;
  retrograde: boolean;
  speed: number;
}

/**
 * Compute geocentric planetary positions using VSOP87 and ELP2000-82B via Astronomy Engine.
 * Incorporates aberration, light travel time, and exact apparent velocities.
 */
export function computePlanetaryPositions(
  time: Astronomy.AstroTime,
  ayanamsa: number
): Record<string, PlanetaryAstronomicalData> {
  const jd = time.ut + 2451545.0;
  const T = (jd - 2451545.0) / 36525.0;

  // Evaluation at t + 10 mins to determine exact velocity and true retrograde motion
  const nextDate = new Date(time.date.getTime() + 10 * 60 * 1000);
  const timeNext = Astronomy.MakeTime(nextDate);

  function getBodyData(body: Astronomy.Body): PlanetaryAstronomicalData {
    const gv1 = Astronomy.GeoVector(body, time, true);
    const pos1 = Astronomy.Ecliptic(gv1);
    const gv2 = Astronomy.GeoVector(body, timeNext, true);
    const pos2 = Astronomy.Ecliptic(gv2);

    let diff = (pos2.elon - pos1.elon + 360) % 360;
    if (diff > 180) diff -= 360;

    return {
      tropical: pos1.elon,
      sidereal: normalize360(pos1.elon - ayanamsa),
      retrograde: diff < 0,
      speed: (diff / 10) * 1440,
    };
  }

  // Sun
  const sunP1 = Astronomy.SunPosition(time).elon;
  const sunP2 = Astronomy.SunPosition(timeNext).elon;
  let sunDiff = (sunP2 - sunP1 + 360) % 360;
  if (sunDiff > 180) sunDiff -= 360;
  const sunData: PlanetaryAstronomicalData = {
    tropical: sunP1,
    sidereal: normalize360(sunP1 - ayanamsa),
    retrograde: false,
    speed: (sunDiff / 10) * 1440,
  };

  // Moon
  const moonP1 = Astronomy.EclipticGeoMoon(time).lon;
  const moonP2 = Astronomy.EclipticGeoMoon(timeNext).lon;
  let moonDiff = (moonP2 - moonP1 + 360) % 360;
  if (moonDiff > 180) moonDiff -= 360;
  const moonData: PlanetaryAstronomicalData = {
    tropical: moonP1,
    sidereal: normalize360(moonP1 - ayanamsa),
    retrograde: false,
    speed: (moonDiff / 10) * 1440,
  };

  // Mercury, Venus, Mars, Jupiter, Saturn
  const mercuryData = getBodyData(Astronomy.Body.Mercury);
  const venusData = getBodyData(Astronomy.Body.Venus);
  const marsData = getBodyData(Astronomy.Body.Mars);
  const jupiterData = getBodyData(Astronomy.Body.Jupiter);
  const saturnData = getBodyData(Astronomy.Body.Saturn);

  // Mean Rahu (North Node) and Ketu (South Node) in Vedic Lahiri tradition
  const rahuTrop = normalize360(125.044522 - 1934.136261 * T + 0.0020708 * T * T + 0.0000022 * T * T * T);
  const rahuSid = normalize360(rahuTrop - ayanamsa);
  const ketuSid = normalize360(rahuSid + 180.0);
  const ketuTrop = normalize360(rahuTrop + 180.0);

  const rahuData: PlanetaryAstronomicalData = {
    tropical: rahuTrop,
    sidereal: rahuSid,
    retrograde: true,
    speed: -0.05295,
  };

  const ketuData: PlanetaryAstronomicalData = {
    tropical: ketuTrop,
    sidereal: ketuSid,
    retrograde: true,
    speed: -0.05295,
  };

  return {
    Sun: sunData,
    Moon: moonData,
    Mars: marsData,
    Mercury: mercuryData,
    Jupiter: jupiterData,
    Venus: venusData,
    Saturn: saturnData,
    Rahu: rahuData,
    Ketu: ketuData,
  };
}

/**
 * Calculate Ascendant (Lagna) in degrees with precise Sidereal Time and Obliquity
 */
export function computeAscendant(time: Astronomy.AstroTime, lat: number, lng: number): number {
  const jd = time.ut + 2451545.0;
  const T = (jd - 2451545.0) / 36525.0;

  // Greenwich Sidereal Time in hours (with precession and IAU nutation)
  const gmst = Astronomy.SiderealTime(time);
  const gmstDeg = (gmst * 15) % 360;
  const LST = normalize360(gmstDeg + lng);
  const ramc = (LST * Math.PI) / 180;
  const eps = (23.439291 - 0.0130042 * T) * (Math.PI / 180); // True obliquity of ecliptic
  const phi = (lat * Math.PI) / 180;

  // Ascendant formula
  const y = Math.cos(ramc);
  const x = -Math.sin(ramc) * Math.cos(eps) - Math.tan(phi) * Math.sin(eps);
  let asc = (Math.atan2(y, x) * 180) / Math.PI;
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
 * Resolves exact UTC Date and AstroTime from birth parameters.
 * Eliminates browser/server local timezone drift by converting exactly once.
 */
export function resolveBirthUtc(
  birthDate: string,
  birthTime: string,
  rawOffset?: number,
  ianaTz?: string,
  isDst?: boolean
): { utcDate: Date; tzOffset: number; time: Astronomy.AstroTime; jd: number } {
  const [yearStr, monthStr, dayStr] = (birthDate || '1990-05-15').split('-');
  const [hourStr, minStr] = (birthTime || '10:30').split(':');

  const year = parseInt(yearStr, 10) || 1990;
  const month = parseInt(monthStr, 10) || 5;
  const day = parseInt(dayStr, 10) || 15;
  const hour = parseInt(hourStr, 10) || 0;
  const minute = parseInt(minStr, 10) || 0;

  let tzOffset = 5.5; // Sri Lanka default (Asia/Colombo)
  if (typeof rawOffset === 'number' && !isNaN(rawOffset)) {
    tzOffset = isDst ? rawOffset + 1 : rawOffset;
  } else if (ianaTz) {
    try {
      const testDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: ianaTz,
        timeZoneName: 'shortOffset',
      });
      const parts = formatter.formatToParts(testDate);
      const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
      if (tzPart) {
        const match = tzPart.match(/GMT([+-])(\d+)(?::(\d+))?/);
        if (match) {
          const sign = match[1] === '-' ? -1 : 1;
          const h = parseInt(match[2], 10);
          const m = match[3] ? parseInt(match[3], 10) : 0;
          tzOffset = sign * (h + m / 60);
        }
      }
    } catch {
      tzOffset = 5.5;
    }
  }

  // Exactly one UTC conversion
  const totalLocalMinutes = hour * 60 + minute;
  const offsetMinutes = Math.round(tzOffset * 60);
  const utcTotalMinutes = totalLocalMinutes - offsetMinutes;

  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, utcTotalMinutes, 0, 0));
  const time = Astronomy.MakeTime(utcDate);
  const jd = time.ut + 2451545.0;

  return { utcDate, tzOffset, time, jd };
}

/**
 * Pure calculation astronomical engine
 */
export function calculateLocalHoroscope(input: HoroscopeCalculationInput): ComputedHoroscope {
  const birthDate = String(input?.birth_date || (input as any)?.date || '1990-05-15');
  const birthTime = String(input?.birth_time || (input as any)?.time || '10:30');

  // Support accurate timezone offset for Sri Lanka, foreign countries, and babies born worldwide
  const rawTz = typeof input.timezone_offset === 'number'
    ? input.timezone_offset
    : typeof (input as any).utc_offset === 'number'
    ? (input as any).utc_offset
    : undefined;

  const ianaTimezone = input.country === 'Sri Lanka' || !input.country ? 'Asia/Colombo' : (input as any).timezone_iana;

  const { utcDate, tzOffset, time, jd } = resolveBirthUtc(
    birthDate,
    birthTime,
    rawTz,
    ianaTimezone,
    input.is_dst
  );

  const ayanamsa = getLahiriAyanamsa(jd);

  // Tropical Ascendant & Sidereal Lagna
  const asc_tropical = computeAscendant(time, input.latitude, input.longitude);
  const asc_sidereal = normalize360(asc_tropical - ayanamsa);
  const lagnaInfo = getRashiFromLongitude(asc_sidereal);
  const lagnaNak = getNakshatraFromLongitude(asc_sidereal);

  // High-precision geocentric planets
  const planetaryData = computePlanetaryPositions(time, ayanamsa);
  const planetsOutput: ComputedHoroscope['planets'] = {};
  const chartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
  for (let h = 1; h <= 12; h++) chartPositions[h.toString()] = [];

  const navamsaChartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
  for (let h = 1; h <= 12; h++) navamsaChartPositions[h.toString()] = [];

  const navamsaPlanets: Record<string, { rashi: number; rashi_name_si: string; name_si: string; short_si?: string }> = {};

  const planetNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;

  for (const pName of planetNames) {
    const pData = planetaryData[pName];
    const pSid = pData.sidereal;
    const rInfo = getRashiFromLongitude(pSid);
    const nInfo = getNakshatraFromLongitude(pSid);
    const navInfo = getNavamsaRashi(rInfo.rashi, rInfo.degree_in_rashi);

    let status_si = 'සාමාන්‍ය';
    let is_exalted = false;
    let is_debilitated = false;
    let is_own_sign = false;

    // Standard exaltations / debilitations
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
      retrograde: pData.retrograde,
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

  // Local calendar date for Vara (Day of Week) - never shift by server timezone
  const [bYear, bMonth, bDay] = birthDate.split('-').map(Number);
  const localDateForVara = new Date(Date.UTC(bYear || 1990, (bMonth || 5) - 1, bDay || 15, 12, 0, 0));
  const dayOfWeek = localDateForVara.getUTCDay();
  const vara = WEEKDAY_NAMES_SI[dayOfWeek];

  // Vimshottari Dasha
  const dashaPeriods = calculateVimshottariDasha(birthDate, moonSid);
  const curPeriod = dashaPeriods.find(p => p.is_current);

  return {
    kendara_type: input.kendara_mode || 'traditional',
    kendara_type_si: input.kendara_mode === 'modern' ? '🟦 නවීන කේන්දරය' : '🟫 සම්ප්‍රදායික කේන්දරය',
    kendara_type_en: input.kendara_mode === 'modern' ? 'Modern Kendraya' : 'Traditional Kendraya',
    metadata: {
      calculated_at: new Date().toISOString(),
      birth_utc: utcDate.toISOString(),
      julian_day: jd,
      ayanamsa_value: ayanamsa,
      engine: 'Astronomical VSOP87 Sidereal Engine',
      ayanamsa: 'Lahiri (Chitrapaksha)',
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
