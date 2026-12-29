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
  PLANET_SHORT_SI,
  PLANET_SI_MAP,
  RASHI_NAMES_SI,
  RASHI_LORDS_SI,
  RASHI_LORDS,
} from './astrology';
import { resolveHistoricalBirthUtc } from './timezone';
import { getIanaTimezoneForLocation } from './worldLocations';
import {
  evaluateCombustion,
  evaluateDignity,
  getAspectedHouses,
  doesPlanetAspectRashi,
  getFunctionalNatureForLagna,
} from './vedic/dignity';
import { computeHouseCusps, findPlanetBhava, getWholeSignHouse } from './vedic/houses';
import { calculateAllShodashavargas } from './vedic/vargas';
import { calculateAccuratePanchanga } from './vedic/panchanga';
import { calculateFullVimshottariDasha, VIMSHOTTARI_YEAR_DAYS } from './vedic/dasha';
import { calculateAshtakavarga, calculateShadbala, calculateBhavaBala } from './vedic/strength';
import { detectClassicalYogas } from './vedic/yogas';
import type {
  FullHoroscope,
  HouseSystem,
  NodeMode,
  PlanetData,
  TransitSnapshot,
  TransitPlanet,
} from '../types/astrology';

export interface HoroscopeCalculationInput {
  name: string;
  birth_date: string; // YYYY-MM-DD
  birth_time: string; // HH:mm
  place_name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_si?: string;
  timezone_iana?: string;
  timezone_offset?: number;
  timezone_label?: string;
  is_dst?: boolean;
  gender?: string;
  kendara_mode?: 'traditional' | 'modern';
  house_system?: HouseSystem;
  node_mode?: NodeMode;
  is_sample?: boolean;
}

export type ComputedHoroscope = FullHoroscope;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Julian Day from calendar UTC components.
 */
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
 * Leading IAU 1980 / Meeus Ch. 22 nutation in longitude (deltaPsi, arcsec)
 * and nutation in obliquity (deltaEps, arcsec). Accurate to ~0.5 arcseconds.
 */
export function computeNutation(jd: number): { deltaPsiArcsec: number; deltaEpsArcsec: number; meanObliquityDeg: number } {
  const T = (jd - 2451545.0) / 36525.0;
  const omega = (125.04452 - 1934.136261 * T) * DEG_TO_RAD;
  const L = (280.4665 + 36000.7698 * T) * DEG_TO_RAD;
  const Lp = (218.3165 + 481267.8813 * T) * DEG_TO_RAD;
  const D = (297.85036 + 445267.11148 * T) * DEG_TO_RAD;
  const M = (357.52772 + 35999.05034 * T) * DEG_TO_RAD;

  const deltaPsiArcsec =
    -17.20 * Math.sin(omega) -
    1.32 * Math.sin(2 * L) -
    0.23 * Math.sin(2 * Lp) +
    0.21 * Math.sin(2 * omega) +
    0.14 * Math.sin(M) -
    0.23 * Math.sin(2 * D);

  const deltaEpsArcsec =
    9.20 * Math.cos(omega) +
    0.57 * Math.cos(2 * L) +
    0.10 * Math.cos(2 * Lp) -
    0.09 * Math.cos(2 * omega);

  const meanObliquityDeg =
    23.43929111 -
    0.013004167 * T -
    0.000000164 * T * T +
    0.000000504 * T * T * T;

  return { deltaPsiArcsec, deltaEpsArcsec, meanObliquityDeg };
}

/**
 * High-precision Chitrapaksha Lahiri Ayanamsa aligned with the Indian Astronomical Ephemeris
 * and Swiss Ephemeris SE_SIDM_LAHIRI (within ~1-2 arcseconds across 1900-2100).
 *
 * Returns apparent Lahiri Ayanamsa = mean Ayanamsa + nutation in longitude (when includeNutation=true).
 */
export function getLahiriAyanamsa(jd: number, includeNutation = true): number {
  const T = (jd - 2451545.0) / 36525.0;
  // IAE / Swiss Ephemeris J2000.0 epoch: 23° 51' 25.5324" = 23.8570923°
  // Lieske IAU 1976 general precession in longitude: 5029.0966"/cy + 1.11161"/cy^2
  const meanLahiri = 23.8570923 + 1.39697128 * T + 0.00030878 * T * T - 0.00000003 * T * T * T;
  if (!includeNutation) return meanLahiri;
  const { deltaPsiArcsec } = computeNutation(jd);
  return meanLahiri + deltaPsiArcsec / 3600.0;
}

/**
 * Lunar North Node (Rahu) tropical longitude: supports Mean Rahu and True Rahu (Meeus Ch. 47).
 */
export function computeRahuTropicalLongitude(jd: number, mode: NodeMode = 'mean'): number {
  const T = (jd - 2451545.0) / 36525.0;
  const meanNode = normalize360(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T * T +
      (T * T * T) / 467441 -
      (T * T * T * T) / 60616000
  );

  if (mode === 'mean') return meanNode;

  // Meeus Ch. 47 / ELP-2000-82B leading periodic perturbations for True Lunar Ascending Node
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG_TO_RAD;
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG_TO_RAD;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG_TO_RAD;
  const F = (93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * DEG_TO_RAD;

  const correction =
    -1.4979 * Math.sin(2 * (D - F)) -
    0.1500 * Math.sin(M) -
    0.1226 * Math.sin(2 * D) +
    0.1176 * Math.sin(2 * F) -
    0.0801 * Math.sin(2 * (Mp - F));

  return normalize360(meanNode + correction);
}

export interface PlanetaryAstronomicalData {
  tropical: number;
  sidereal: number;
  latitude: number;
  distance_au: number;
  retrograde: boolean;
  speed: number;
}

/**
 * Computes geocentric ecliptic planetary longitudes, latitudes, distances, and apparent velocities
 * using Astronomy Engine (VSOP87 + ELP2000-82B, MIT license).
 */
export function computePlanetaryPositions(
  time: Astronomy.AstroTime,
  ayanamsa: number,
  nodeMode: NodeMode = 'mean'
): Record<string, PlanetaryAstronomicalData> {
  const jd = time.ut + 2451545.0;
  const dtMinutes = 10;
  const timeNext = Astronomy.MakeTime(new Date(time.date.getTime() + dtMinutes * 60 * 1000));
  const jdNext = timeNext.ut + 2451545.0;

  const deltaAngle = (nextLon: number, currLon: number) => {
    let diff = (nextLon - currLon + 360) % 360;
    if (diff > 180) diff -= 360;
    return diff;
  };

  function getBodyData(body: Astronomy.Body): PlanetaryAstronomicalData {
    const gv1 = Astronomy.GeoVector(body, time, true);
    const pos1 = Astronomy.Ecliptic(gv1);
    const gv2 = Astronomy.GeoVector(body, timeNext, true);
    const pos2 = Astronomy.Ecliptic(gv2);
    const diff = deltaAngle(pos2.elon, pos1.elon);

    return {
      tropical: normalize360(pos1.elon),
      sidereal: normalize360(pos1.elon - ayanamsa),
      latitude: Number(pos1.elat.toFixed(4)),
      distance_au: Number(gv1.Length().toFixed(5)),
      retrograde: diff < 0,
      speed: Number(((diff / dtMinutes) * 1440).toFixed(4)),
    };
  }

  // Sun
  const sunVec = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
  const sunPos1 = Astronomy.SunPosition(time);
  const sunPos2 = Astronomy.SunPosition(timeNext);
  const sunDiff = deltaAngle(sunPos2.elon, sunPos1.elon);
  const sunData: PlanetaryAstronomicalData = {
    tropical: normalize360(sunPos1.elon),
    sidereal: normalize360(sunPos1.elon - ayanamsa),
    latitude: Number(sunPos1.elat.toFixed(4)),
    distance_au: Number(sunVec.Length().toFixed(5)),
    retrograde: false,
    speed: Number(((sunDiff / dtMinutes) * 1440).toFixed(4)),
  };

  // Moon (ELP2000-82B via EclipticGeoMoon)
  const moonVec = Astronomy.GeoVector(Astronomy.Body.Moon, time, true);
  const moonPos1 = Astronomy.EclipticGeoMoon(time);
  const moonPos2 = Astronomy.EclipticGeoMoon(timeNext);
  const moonDiff = deltaAngle(moonPos2.lon, moonPos1.lon);
  const moonData: PlanetaryAstronomicalData = {
    tropical: normalize360(moonPos1.lon),
    sidereal: normalize360(moonPos1.lon - ayanamsa),
    latitude: Number(moonPos1.lat.toFixed(4)),
    distance_au: Number(moonVec.Length().toFixed(6)),
    retrograde: false,
    speed: Number(((moonDiff / dtMinutes) * 1440).toFixed(4)),
  };

  const mercuryData = getBodyData(Astronomy.Body.Mercury);
  const venusData = getBodyData(Astronomy.Body.Venus);
  const marsData = getBodyData(Astronomy.Body.Mars);
  const jupiterData = getBodyData(Astronomy.Body.Jupiter);
  const saturnData = getBodyData(Astronomy.Body.Saturn);

  // Rahu & Ketu (Mean or True node)
  const rahuTrop1 = computeRahuTropicalLongitude(jd, nodeMode);
  const rahuTrop2 = computeRahuTropicalLongitude(jdNext, nodeMode);
  const rahuDiff = deltaAngle(rahuTrop2, rahuTrop1);
  const rahuSpeed = (rahuDiff / dtMinutes) * 1440;
  const rahuSid = normalize360(rahuTrop1 - ayanamsa);
  const ketuTrop = normalize360(rahuTrop1 + 180);
  const ketuSid = normalize360(rahuSid + 180);

  const rahuData: PlanetaryAstronomicalData = {
    tropical: rahuTrop1,
    sidereal: rahuSid,
    latitude: 0,
    distance_au: moonVec.Length(),
    retrograde: rahuSpeed < 0,
    speed: Number(rahuSpeed.toFixed(4)),
  };

  const ketuData: PlanetaryAstronomicalData = {
    tropical: ketuTrop,
    sidereal: ketuSid,
    latitude: 0,
    distance_au: moonVec.Length(),
    retrograde: rahuSpeed < 0,
    speed: Number(rahuSpeed.toFixed(4)),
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
 * Computes tropical Ascendant (Lagna) and Midheaven (MC) using true obliquity and
 * Greenwich Apparent Sidereal Time (GMST + equation of the equinoxes).
 */
export function computeAscendantAndMc(
  time: Astronomy.AstroTime,
  lat: number,
  lng: number
): { ascTropical: number; mcTropical: number; ramcDeg: number; trueObliquityDeg: number } {
  const jd = time.ut + 2451545.0;
  const { deltaPsiArcsec, deltaEpsArcsec, meanObliquityDeg } = computeNutation(jd);
  const trueObliquityDeg = meanObliquityDeg + deltaEpsArcsec / 3600.0;
  const eps = trueObliquityDeg * DEG_TO_RAD;

  // GMST in hours -> GAST (add equation of equinoxes: deltaPsi * cos(eps))
  const gmstDeg = (Astronomy.SiderealTime(time) * 15) % 360;
  const eqEquinoxesDeg = (deltaPsiArcsec / 3600.0) * Math.cos(eps);
  const ramcDeg = normalize360(gmstDeg + eqEquinoxesDeg + lng);
  const ramc = ramcDeg * DEG_TO_RAD;

  // Clamp latitude away from exact celestial poles (±89.9°) for numerical stability
  const safeLat = Math.max(-89.9, Math.min(89.9, lat));
  const phi = safeLat * DEG_TO_RAD;

  // Ascendant
  const ascY = Math.cos(ramc);
  const ascX = -Math.sin(ramc) * Math.cos(eps) - Math.tan(phi) * Math.sin(eps);
  const ascTropical = normalize360(Math.atan2(ascY, ascX) * RAD_TO_DEG);

  // Midheaven (MC)
  const mcY = Math.sin(ramc);
  const mcX = Math.cos(ramc) * Math.cos(eps);
  const mcTropical = normalize360(Math.atan2(mcY, mcX) * RAD_TO_DEG);

  return { ascTropical, mcTropical, ramcDeg, trueObliquityDeg };
}

/**
 * Backward-compatible Ascendant helper.
 */
export function computeAscendant(time: Astronomy.AstroTime, lat: number, lng: number): number {
  return computeAscendantAndMc(time, lat, lng).ascTropical;
}

/**
 * Backward-compatible UTC resolver delegating to historical IANA resolver.
 */
export function resolveBirthUtc(
  birthDate: string,
  birthTime: string,
  rawOffset?: number,
  ianaTz?: string,
  isDst?: boolean
): { utcDate: Date; tzOffset: number; time: Astronomy.AstroTime; jd: number } {
  const resolved = resolveHistoricalBirthUtc({
    birthDate,
    birthTime,
    ianaTimezone: ianaTz,
    manualOffsetHours: ianaTz ? undefined : rawOffset,
    isDstOverride: isDst,
  });
  const time = Astronomy.MakeTime(resolved.utcDate);
  const jd = time.ut + 2451545.0;
  return {
    utcDate: resolved.utcDate,
    tzOffset: resolved.tzOffsetHours,
    time,
    jd,
  };
}

// Bounded calculation cache for fast repeated lookups (max 150 entries)
const CALC_CACHE = new Map<string, ComputedHoroscope>();
const MAX_CACHE_SIZE = 150;

function validateCoordinates(lat: number, lng: number) {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude (${lat}). Must be between -90 and +90.`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error(`Invalid longitude (${lng}). Must be between -180 and +180.`);
  }
}

/**
 * Single authoritative Vedic horoscope calculation engine shared across
 * Browser, Express (server.ts), and Netlify Functions.
 */
export function calculateLocalHoroscope(input: HoroscopeCalculationInput): ComputedHoroscope {
  const birthDate = String(input?.birth_date || (input as unknown as Record<string, string>)?.date || '').trim();
  const birthTime = String(input?.birth_time || (input as unknown as Record<string, string>)?.time || '').trim();
  if (!birthDate || !birthTime) {
    throw new Error('Birth date (YYYY-MM-DD) and birth time (HH:mm) are required.');
  }

  const lat = Number(input.latitude ?? 6.9271);
  const lng = Number(input.longitude ?? 79.8612);
  validateCoordinates(lat, lng);

  const nodeMode: NodeMode = input.node_mode === 'true' ? 'true' : 'mean';
  const houseSystem: HouseSystem =
    input.house_system === 'whole_sign' || input.house_system === 'equal' ? input.house_system : 'sripati';

  // Resolve IANA timezone (auto-detected from country/city when omitted)
  const inferredIana =
    input.timezone_iana ||
    getIanaTimezoneForLocation(input.country, input.place_name) ||
    (!input.country || input.country === 'Sri Lanka' ? 'Asia/Colombo' : undefined);

  const rawOffset =
    typeof input.timezone_offset === 'number' && Number.isFinite(input.timezone_offset)
      ? input.timezone_offset
      : typeof (input as unknown as Record<string, number>).utc_offset === 'number'
      ? (input as unknown as Record<string, number>).utc_offset
      : undefined;

  // Check cache (exclude currentDate-sensitive dasha current-flag only by keying per UTC day)
  const todayKey = new Date().toISOString().split('T')[0];
  const cacheKey = JSON.stringify([
    birthDate,
    birthTime,
    lat.toFixed(4),
    lng.toFixed(4),
    inferredIana || '',
    inferredIana ? '' : rawOffset ?? '',
    input.is_dst ?? '',
    houseSystem,
    nodeMode,
    input.kendara_mode || 'traditional',
    input.name || '',
    input.gender || 'male',
    todayKey,
  ]);
  const cached = CALC_CACHE.get(cacheKey);
  if (cached) return cached;

  const resolvedTz = resolveHistoricalBirthUtc({
    birthDate,
    birthTime,
    ianaTimezone: inferredIana,
    manualOffsetHours: inferredIana ? undefined : rawOffset,
    isDstOverride: input.is_dst,
    country: input.country,
  });

  const time = Astronomy.MakeTime(resolvedTz.utcDate);
  const jd = time.ut + 2451545.0;
  const { deltaPsiArcsec } = computeNutation(jd);
  const ayanamsa = getLahiriAyanamsa(jd, true);

  // Ascendant & Midheaven (MC)
  const { ascTropical, mcTropical } = computeAscendantAndMc(time, lat, lng);
  const ascSidereal = normalize360(ascTropical - ayanamsa);
  const mcSidereal = normalize360(mcTropical - ayanamsa);

  const lagnaInfo = getRashiFromLongitude(ascSidereal);
  const lagnaNak = getNakshatraFromLongitude(ascSidereal);

  // House cusps (true Sripati Porphyry by default, plus Whole Sign / Equal)
  const cuspResults = computeHouseCusps(ascSidereal, mcSidereal, houseSystem);

  // Geocentric planetary positions
  const planetaryData = computePlanetaryPositions(time, ayanamsa, nodeMode);
  const sunSid = planetaryData.Sun.sidereal;
  const moonSid = planetaryData.Moon.sidereal;

  // Build rashi lookup for Panchadha Maitri dignity evaluation
  const planetRashis: Record<string, number> = {};
  const planetLongitudes: Record<string, number> = {};
  const planetNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;

  for (const pName of planetNames) {
    planetLongitudes[pName] = planetaryData[pName].sidereal;
    planetRashis[pName] = getRashiFromLongitude(planetaryData[pName].sidereal).rashi;
  }

  // Enrich planets with dignity, combustion, functional nature, Sripati/whole-sign house, aspects, conjunctions
  const planetsOutput: Record<string, PlanetData> = {};
  const chartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
  for (let r = 1; r <= 12; r++) chartPositions[r.toString()] = [];

  for (const pName of planetNames) {
    const pAstro = planetaryData[pName];
    const pSid = pAstro.sidereal;
    const rInfo = getRashiFromLongitude(pSid);
    const nInfo = getNakshatraFromLongitude(pSid);
    const dignity = evaluateDignity(pName, rInfo.rashi, rInfo.degree_in_rashi, planetRashis);
    const combustion = evaluateCombustion(pName, pSid, sunSid, pAstro.retrograde);
    const funcNature = getFunctionalNatureForLagna(pName, lagnaInfo.rashi);
    const houseSripati = findPlanetBhava(pSid, cuspResults);
    const houseWholeSign = getWholeSignHouse(rInfo.rashi, lagnaInfo.rashi);
    const aspectsHouses = getAspectedHouses(pName, houseWholeSign);

    const short_si = PLANET_SHORT_SI[pName] || pName[0];
    const name_si = PLANET_SI_MAP[pName] || pName;

    const statusParts: string[] = [dignity.dignity_si];
    if (pAstro.retrograde && pName !== 'Rahu' && pName !== 'Ketu') statusParts.push('වක්‍ර');
    if (combustion.is_combust) statusParts.push('අස්ත');

    planetsOutput[pName] = {
      name_en: pName,
      name_si,
      short_si,
      rashi: rInfo.rashi,
      rashi_name_si: rInfo.rashi_name_si,
      rashi_name_en: rInfo.rashi_name_en,
      longitude: Number(pSid.toFixed(4)),
      tropical_longitude: Number(pAstro.tropical.toFixed(4)),
      latitude: pAstro.latitude,
      distance_au: pAstro.distance_au,
      speed: pAstro.speed,
      degree_in_rashi: Number(rInfo.degree_in_rashi.toFixed(4)),
      nakshatra: nInfo.nakshatra,
      nakshatra_name_si: nInfo.nakshatra_name_si,
      nakshatra_name_en: nInfo.nakshatra_name_en,
      nakshatra_lord: nInfo.lord,
      nakshatra_lord_si: nInfo.lord_si,
      pada: nInfo.pada,
      retrograde: pAstro.retrograde,
      is_combust: combustion.is_combust,
      combustion_orb: combustion.orb,
      status_si: statusParts.join(' • '),
      dignity_en: dignity.dignity_en,
      dignity_si: dignity.dignity_si,
      is_exalted: dignity.is_exalted,
      is_debilitated: dignity.is_debilitated,
      is_own_sign: dignity.is_own_sign,
      is_moolatrikona: dignity.is_moolatrikona,
      house_sripati: houseSripati,
      house_whole_sign: houseWholeSign,
      functional_nature_en: funcNature.en,
      functional_nature_si: funcNature.si,
      aspects_houses: aspectsHouses,
      aspected_by: [],
      conjunct_with: [],
    };

    // Chart positions strictly indexed by Rashi (1..12)
    chartPositions[rInfo.rashi.toString()].push({
      planet: pName,
      planet_si: name_si,
      short_si,
    });
  }

  // Populate conjunctions and incoming aspects
  for (const pName of planetNames) {
    const p = planetsOutput[pName];
    for (const otherName of planetNames) {
      if (otherName === pName) continue;
      const other = planetsOutput[otherName];
      if (other.rashi === p.rashi) {
        p.conjunct_with!.push(other.name_si);
      }
      if (doesPlanetAspectRashi(otherName, other.rashi, p.rashi)) {
        p.aspected_by!.push(other.name_si);
      }
    }
  }

  // All 16 Shodashavarga Divisional Charts (D1..D60)
  const vargas = calculateAllShodashavargas(ascSidereal, planetLongitudes);
  const d9 = vargas.D9;
  const navamsaLagna = getNavamsaRashi(lagnaInfo.rashi, lagnaInfo.degree_in_rashi);

  // Panchanga (accurate Tithi, Nakshatra, Yoga, 60-half-tithi Karana, Vara)
  const panchanga = calculateAccuratePanchanga(sunSid, moonSid, birthDate, birthTime);

  // Local birth hour decimal for Shadbala Kala Bala
  const [hhStr, mmStr] = birthTime.split(':');
  const localBirthHourDecimal = (parseInt(hhStr || '12', 10) || 0) + (parseInt(mmStr || '0', 10) || 0) / 60;

  // Vara lord in English for Shadbala Kala Bala
  const [bY, bM, bD] = birthDate.split('-').map(Number);
  const varaDay = new Date(Date.UTC(bY, bM - 1, bD, 12, 0, 0)).getUTCDay();
  const varaLordsEn = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const varaLordEn = varaLordsEn[varaDay];

  // Strength systems: Shadbala, Ashtakavarga (337 bindus), Bhava Bala
  const shadbala = calculateShadbala(planetsOutput, cuspResults, localBirthHourDecimal, varaLordEn);
  const ashtakavarga = calculateAshtakavarga(lagnaInfo.rashi, planetRashis);
  const bhavaBala = calculateBhavaBala(cuspResults, shadbala, planetsOutput);

  // Enrich Bhavas with occupants, lord placement, and Bhava Bala
  const bhavas = cuspResults.map((c, idx) => {
    const occupants = planetNames.filter((pn) => planetsOutput[pn].house_sripati === c.bhava);
    const lordPlanet = planetsOutput[c.lord_en];
    const bBala = bhavaBala[idx];
    return {
      bhava: c.bhava,
      bhava_name_si: c.bhava_name_si,
      rashi: c.rashi,
      rashi_name_si: c.rashi_name_si,
      rashi_name_en: c.rashi_name_en,
      lord: c.lord_si,
      lord_en: c.lord_en,
      lord_si: c.lord_si,
      cusp_degree: c.cusp_degree,
      cusp_longitude: c.cusp_longitude,
      sandhi_start: c.sandhi_start,
      sandhi_end: c.sandhi_end,
      occupants,
      occupants_si: occupants.map((pn) => planetsOutput[pn].name_si),
      lord_placed_house: lordPlanet?.house_sripati,
      lord_placed_rashi_si: lordPlanet?.rashi_name_si,
      strength_virupas: bBala?.total_virupas,
      strength_rupas: bBala?.total_rupas,
      strength_label_si: bBala?.strength_si,
      signification_si: c.signification_si,
    };
  });

  // Strict classical Yogas
  const yogas = detectClassicalYogas(lagnaInfo.rashi, planetsOutput);

  // Chandra Lagna
  const chandraRashiInfo = getRashiFromLongitude(moonSid);
  const chandraNakInfo = getNakshatraFromLongitude(moonSid);

  // Vimshottari Maha, Antar, and Pratyantar Dasha
  const dasha = calculateFullVimshottariDasha(resolvedTz.utcDate, moonSid, new Date(), VIMSHOTTARI_YEAR_DAYS);

  const houseSystemSi =
    houseSystem === 'whole_sign'
      ? 'සම්පූර්ණ රාශි (Whole Sign) පද්ධතිය'
      : houseSystem === 'equal'
      ? 'සම භාව (Equal) පද්ධතිය'
      : 'ශ්‍රීපති (Sripati / Porphyry) භාව පද්ධතිය';

  const result: ComputedHoroscope = {
    kendara_type: input.kendara_mode || 'traditional',
    kendara_type_si: input.kendara_mode === 'modern' ? '🟦 නවීන කේන්දරය' : '🟫 සම්ප්‍රදායික කේන්දරය',
    kendara_type_en: input.kendara_mode === 'modern' ? 'Modern Kendraya' : 'Traditional Kendraya',
    is_sample: Boolean(input.is_sample),
    metadata: {
      calculated_at: new Date().toISOString(),
      birth_utc: resolvedTz.utcIsoString,
      julian_day: Number(jd.toFixed(6)),
      ayanamsa_value: Number(ayanamsa.toFixed(6)),
      nutation_arcsec: Number(deltaPsiArcsec.toFixed(2)),
      mc_longitude: Number(mcSidereal.toFixed(4)),
      asc_tropical: Number(ascTropical.toFixed(4)),
      engine: 'Astronomy Engine (VSOP87 + ELP2000-82B) Sidereal Engine',
      engine_license: 'MIT (Zero native binary dependency; browser/Express/Netlify identical)',
      ayanamsa: 'Lahiri (Chitrapaksha, IAU nutation-adjusted)',
      house_system: houseSystem,
      house_system_si: houseSystemSi,
      node_mode: nodeMode,
      node_mode_si: nodeMode === 'true' ? 'සත්‍ය රාහු (True Node)' : 'මධ්‍යම රාහු (Mean Node)',
      timezone_iana: resolvedTz.ianaTimezone || undefined,
      timezone_historical_note: resolvedTz.historicalNote,
      dasha_year_days: VIMSHOTTARI_YEAR_DAYS,
    },
    birth_details: {
      name: input.name || 'ජන්මියා',
      birth_date: birthDate,
      birth_time: birthTime,
      place_name: input.place_name || 'කොළඹ',
      latitude: lat,
      longitude: lng,
      country: input.country || 'Sri Lanka',
      country_si: input.country_si || 'ශ්‍රී ලංකාව',
      timezone_iana: resolvedTz.ianaTimezone || undefined,
      timezone_offset: resolvedTz.tzOffsetHours,
      timezone_label: input.timezone_label || resolvedTz.timezoneLabel,
      is_dst: resolvedTz.isDstActive,
      gender: input.gender || 'male',
    },
    lagna: {
      rashi: lagnaInfo.rashi,
      rashi_name_si: lagnaInfo.rashi_name_si,
      rashi_name_en: lagnaInfo.rashi_name_en,
      degree_in_rashi: Number(lagnaInfo.degree_in_rashi.toFixed(4)),
      longitude: Number(ascSidereal.toFixed(4)),
      nakshatra: lagnaNak.nakshatra,
      nakshatra_name_si: lagnaNak.nakshatra_name_si,
      nakshatra_name_en: lagnaNak.nakshatra_name_en,
      nakshatra_lord: lagnaNak.lord,
      pada: lagnaNak.pada,
      lord_si: RASHI_LORDS_SI[lagnaInfo.rashi - 1],
      lord_en: RASHI_LORDS[lagnaInfo.rashi - 1],
    },
    chandra_lagna: {
      rashi: chandraRashiInfo.rashi,
      rashi_name_si: chandraRashiInfo.rashi_name_si,
      rashi_name_en: chandraRashiInfo.rashi_name_en,
      degree_in_rashi: Number(chandraRashiInfo.degree_in_rashi.toFixed(4)),
      longitude: Number(moonSid.toFixed(4)),
      nakshatra: chandraNakInfo.nakshatra,
      nakshatra_name_si: chandraNakInfo.nakshatra_name_si,
      nakshatra_name_en: chandraNakInfo.nakshatra_name_en,
      nakshatra_lord: chandraNakInfo.lord,
      pada: chandraNakInfo.pada,
      lord_si: RASHI_LORDS_SI[chandraRashiInfo.rashi - 1],
      lord_en: RASHI_LORDS[chandraRashiInfo.rashi - 1],
    },
    navamsa: {
      lagna: {
        rashi: navamsaLagna.navamsa_rashi,
        rashi_name_si: navamsaLagna.navamsa_name_si,
        rashi_name_en: navamsaLagna.navamsa_name_en,
      },
      chart_positions: d9.chart_positions,
      planets: Object.fromEntries(
        Object.entries(d9.planets).map(([k, v]) => [
          k,
          { rashi: v.rashi, rashi_name_si: v.rashi_name_si, name_si: v.planet_si, short_si: v.short_si },
        ])
      ),
    },
    vargas,
    planets: planetsOutput,
    chart_positions: chartPositions,
    bhavas,
    shadbala,
    ashtakavarga,
    bhava_bala: bhavaBala,
    yogas,
    panchanga,
    dasha,
    disclaimer_si:
      'මෙම කේන්දරය නිරයන ලහිරි (Chitrapaksha) අයනාංශය සහ සම්ප්‍රදායික වෛද්‍ය/ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත අනුව ගණනය කර ඇත. අනාවැකි සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය අර්ථකථන වන අතර විද්‍යාත්මකව තහවුරු කළ කරුණු හෝ වෛද්‍ය/මූල්‍ය උපදෙස් නොවේ.',
    info_tooltip_si: `${houseSystemSi} • ${nodeMode === 'true' ? 'සත්‍ය රාහු' : 'මධ්‍යම රාහු'} • IANA: ${resolvedTz.ianaTimezone || 'Manual'}`,
  };

  if (CALC_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = CALC_CACHE.keys().next().value;
    if (oldestKey) CALC_CACHE.delete(oldestKey);
  }
  CALC_CACHE.set(cacheKey, result);
  return result;
}

/**
 * Computes real current sidereal planetary transits (Gochara) relative to a natal chart.
 */
export function calculateCurrentTransits(
  natalLagnaRashi: number,
  natalMoonRashi: number,
  referenceDate: Date = new Date(),
  nodeMode: NodeMode = 'mean'
): TransitSnapshot {
  const time = Astronomy.MakeTime(referenceDate);
  const jd = time.ut + 2451545.0;
  const ayanamsa = getLahiriAyanamsa(jd, true);
  const raw = computePlanetaryPositions(time, ayanamsa, nodeMode);

  const planets: Record<string, TransitPlanet> = {};
  for (const [pName, pData] of Object.entries(raw)) {
    const rInfo = getRashiFromLongitude(pData.sidereal);
    const nInfo = getNakshatraFromLongitude(pData.sidereal);
    planets[pName] = {
      name_en: pName,
      name_si: PLANET_SI_MAP[pName] || pName,
      rashi: rInfo.rashi,
      rashi_name_si: rInfo.rashi_name_si,
      longitude: Number(pData.sidereal.toFixed(4)),
      degree_in_rashi: Number(rInfo.degree_in_rashi.toFixed(4)),
      retrograde: pData.retrograde,
      house_from_lagna: getWholeSignHouse(rInfo.rashi, natalLagnaRashi),
      house_from_moon: getWholeSignHouse(rInfo.rashi, natalMoonRashi),
      nakshatra_name_si: nInfo.nakshatra_name_si,
    };
  }

  return {
    calculated_for_utc: referenceDate.toISOString(),
    ayanamsa_value: Number(ayanamsa.toFixed(6)),
    planets,
  };
}
