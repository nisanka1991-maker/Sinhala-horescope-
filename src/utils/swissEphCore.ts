/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Authoritative Swiss Ephemeris (v2.10.03 C compiled to WebAssembly) Vedic horoscope engine.
 * Runtime-agnostic: receives an initialized SwissEph instance from either
 *   - Node.js initializer (./swissEphNode.ts)
 *   - Cloudflare Workers initializer (./swissEphWorker.ts)
 *
 * Integrates verified Swiss Ephemeris astronomical longitudes, velocities, ayanamsa,
 * house angles, and sunrise/sunset directly with the existing TypeScript Vedic modules
 * (D1-D60 vargas, Panchanga, Sripati cusps, Shadbala, Ashtakavarga 337 bindus,
 * Bhava Bala, Classical Yogas, and Vimshottari Maha/Antar/Pratyantar Dasha).
 *
 * IMPORTANT LICENSING NOTICE:
 * Swiss Ephemeris is dual-licensed by Astrodienst AG under:
 *   1. GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), OR
 *   2. Swiss Ephemeris Professional License (commercial, closed-source use).
 * See THIRD_PARTY_LICENSES.md for complete compliance details.
 */

import type SwissEph from 'swisseph-wasm';
import {
  normalize360,
  getRashiFromLongitude,
  getNakshatraFromLongitude,
  getNavamsaRashi,
  PLANET_SHORT_SI,
  PLANET_SI_MAP,
  RASHI_LORDS_SI,
  RASHI_LORDS,
} from './astrology';
import { resolveHistoricalBirthUtc, getIanaOffsetMinutesAtUtc } from './timezone';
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
import type { HoroscopeCalculationInput, PlanetaryAstronomicalData } from './ephemeris';
import type {
  FullHoroscope,
  HouseSystem,
  NodeMode,
  PlanetData,
  TransitPlanet,
  TransitSnapshot,
} from '../types/astrology';

// Bounded in-memory cache safe for Cloudflare Workers isolates & Node.js
const SWISS_CALC_CACHE = new Map<string, FullHoroscope>();
const MAX_CACHE_SIZE = 150;

const MS_PER_DAY = 86_400_000;

function validateCoordinates(lat: number, lng: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude (${lat}). Must be between -90 and +90.`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error(`Invalid longitude (${lng}). Must be between -180 and +180.`);
  }
}

/**
 * Converts a UTC Date to Swiss Ephemeris Julian Day (UT).
 */
export function dateToSwissJulianDay(swe: SwissEph, utcDate: Date): number {
  const year = utcDate.getUTCFullYear();
  const month = utcDate.getUTCMonth() + 1;
  const day = utcDate.getUTCDate();
  const hourUtc =
    utcDate.getUTCHours() +
    utcDate.getUTCMinutes() / 60 +
    utcDate.getUTCSeconds() / 3600 +
    utcDate.getUTCMilliseconds() / 3_600_000;
  return swe.julday(year, month, day, hourUtc);
}

/**
 * Converts a Julian Day (UT) back to a JS UTC Date.
 */
export function swissJulianDayToUtcDate(jdUt: number): Date {
  // Unix epoch 1970-01-01T00:00:00Z = JD 2440587.5
  return new Date(Math.round((jdUt - 2440587.5) * MS_PER_DAY));
}

function formatLocalHHMM(utcDate: Date, ianaTimezone: string | undefined, fallbackOffsetHours: number): string {
  const offsetMinutes = ianaTimezone
    ? getIanaOffsetMinutesAtUtc(utcDate.getTime(), ianaTimezone)
    : Math.round(fallbackOffsetHours * 60);
  const localMs = utcDate.getTime() + offsetMinutes * 60_000;
  const localDate = new Date(localMs);
  const hh = String(localDate.getUTCHours()).padStart(2, '0');
  const mm = String(localDate.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Computes exact geocentric sunrise & sunset using Swiss Ephemeris swe_rise_trans
 * for the local civil date of birth at the given geographic coordinates.
 */
export function computeSunriseSunsetSwiss(
  swe: SwissEph,
  birthDate: string,
  lat: number,
  lng: number,
  ianaTimezone: string | undefined,
  tzOffsetHours: number
): {
  sunriseUtc?: string;
  sunsetUtc?: string;
  sunriseLocal?: string;
  sunsetLocal?: string;
  sunriseJdUt?: number;
  sunsetJdUt?: number;
} {
  try {
    // Search starting from local civil midnight converted to UTC
    const midnightResolved = resolveHistoricalBirthUtc({
      birthDate,
      birthTime: '00:00',
      ianaTimezone,
      manualOffsetHours: ianaTimezone ? undefined : tzOffsetHours,
    });
    const jdStart = dateToSwissJulianDay(swe, midnightResolved.utcDate);
    const geopos: [number, number, number] = [lng, lat, 0];
    const rsmiFlagsRise = swe.SE_CALC_RISE | swe.SE_BIT_DISC_CENTER;
    const rsmiFlagsSet = swe.SE_CALC_SET | swe.SE_BIT_DISC_CENTER;

    const riseArr = swe.rise_trans(jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, rsmiFlagsRise, geopos, 1013.25, 25);
    const setArr = swe.rise_trans(jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, rsmiFlagsSet, geopos, 1013.25, 25);

    const out: ReturnType<typeof computeSunriseSunsetSwiss> = {};
    if (riseArr && Number.isFinite(riseArr[0])) {
      const d = swissJulianDayToUtcDate(riseArr[0]);
      out.sunriseJdUt = riseArr[0];
      out.sunriseUtc = d.toISOString();
      out.sunriseLocal = formatLocalHHMM(d, ianaTimezone, tzOffsetHours);
    }
    if (setArr && Number.isFinite(setArr[0])) {
      const d = swissJulianDayToUtcDate(setArr[0]);
      out.sunsetJdUt = setArr[0];
      out.sunsetUtc = d.toISOString();
      out.sunsetLocal = formatLocalHHMM(d, ianaTimezone, tzOffsetHours);
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Computes planetary longitudes, latitudes, distances, speeds, and retrograde flags
 * directly from Swiss Ephemeris C library (SE_SIDM_LAHIRI).
 *
 * Nutation handling:
 *   - Sidereal call uses SEFLG_SWIEPH | SEFLG_SPEED | SEFLG_SIDEREAL so Swiss Ephemeris
 *     internally applies matching nutation & Chitrapaksha ayanamsa ONCE (zero double nutation).
 *   - Tropical call uses SEFLG_SWIEPH | SEFLG_SPEED (apparent tropical longitude of date).
 */
export function computeSwissPlanetaryPositions(
  swe: SwissEph,
  jdUt: number,
  nodeMode: NodeMode = 'mean'
): {
  planets: Record<string, PlanetaryAstronomicalData>;
  moshierFallbackBodies: string[];
  ayanamsaTrue: number;
  ayanamsaMean: number;
  nutationArcsec: number;
} {
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);

  const ayanamsaTrue = swe.get_ayanamsa_ex_ut(jdUt, swe.SEFLG_SWIEPH);
  const ayanamsaMean = swe.get_ayanamsa_ex_ut(jdUt, swe.SEFLG_SWIEPH | swe.SEFLG_NONUT);
  if (ayanamsaTrue === null || ayanamsaMean === null || !Number.isFinite(ayanamsaTrue) || !Number.isFinite(ayanamsaMean)) {
    throw new Error(`Swiss Ephemeris failed to compute Lahiri Ayanamsa at JD ${jdUt}.`);
  }
  const nutationArcsec = (ayanamsaTrue - ayanamsaMean) * 3600.0;

  const baseFlag = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED;
  const siderealFlag = baseFlag | swe.SEFLG_SIDEREAL;

  const bodyMap: Array<{ name: string; id: number }> = [
    { name: 'Sun', id: swe.SE_SUN },
    { name: 'Moon', id: swe.SE_MOON },
    { name: 'Mars', id: swe.SE_MARS },
    { name: 'Mercury', id: swe.SE_MERCURY },
    { name: 'Jupiter', id: swe.SE_JUPITER },
    { name: 'Venus', id: swe.SE_VENUS },
    { name: 'Saturn', id: swe.SE_SATURN },
    { name: 'Rahu', id: nodeMode === 'true' ? swe.SE_TRUE_NODE : swe.SE_MEAN_NODE },
  ];

  const planets: Record<string, PlanetaryAstronomicalData> = {};
  const moshierFallbackBodies: string[] = [];

  for (const body of bodyMap) {
    const sidRes = swe.calc_ut_ex(jdUt, body.id, siderealFlag);
    const tropRes = swe.calc_ut_ex(jdUt, body.id, baseFlag);

    if (sidRes.retflag < 0 || tropRes.retflag < 0) {
      throw new Error(`Swiss Ephemeris calculation failed for ${body.name}: ${sidRes.warning || tropRes.warning || 'unknown error'}`);
    }

    // Explicitly track if Swiss Ephemeris fell back to Moshier (outside 1800-2400 AD .se1 range)
    if ((sidRes.retflag & swe.SEFLG_MOSEPH) !== 0 && body.name !== 'Rahu') {
      moshierFallbackBodies.push(body.name);
    }

    const speed = Number(sidRes.xx[3].toFixed(6));
    planets[body.name] = {
      tropical: normalize360(tropRes.xx[0]),
      sidereal: normalize360(sidRes.xx[0]),
      latitude: Number(sidRes.xx[1].toFixed(5)),
      distance_au: Number(sidRes.xx[2].toFixed(6)),
      retrograde: body.name === 'Sun' || body.name === 'Moon' ? false : speed < 0,
      speed: Number(speed.toFixed(4)),
    };
  }

  // Ketu is strictly 180° opposite Rahu (both tropical and sidereal)
  const rahu = planets.Rahu;
  planets.Ketu = {
    tropical: normalize360(rahu.tropical + 180),
    sidereal: normalize360(rahu.sidereal + 180),
    latitude: 0,
    distance_au: rahu.distance_au,
    retrograde: rahu.retrograde,
    speed: rahu.speed,
  };

  return { planets, moshierFallbackBodies, ayanamsaTrue, ayanamsaMean, nutationArcsec };
}

/**
 * Authoritative full Vedic horoscope calculation powered by Swiss Ephemeris v2.10.03 WASM.
 * Never silently falls back to Astronomy Engine — throws explicit errors on invalid inputs or WASM failure.
 */
export function calculateSwissHoroscope(swe: SwissEph, input: HoroscopeCalculationInput): FullHoroscope {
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

  const todayKey = new Date().toISOString().split('T')[0];
  const cacheKey = JSON.stringify([
    'swe21003',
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
  const cached = SWISS_CALC_CACHE.get(cacheKey);
  if (cached) return cached;

  // Historical IANA timezone resolution (handles Sri Lanka 1996 +6:30, 1996-2006 +6:00, DST worldwide)
  const resolvedTz = resolveHistoricalBirthUtc({
    birthDate,
    birthTime,
    ianaTimezone: inferredIana,
    manualOffsetHours: inferredIana ? undefined : rawOffset,
    isDstOverride: input.is_dst,
    country: input.country,
  });

  const jdUt = dateToSwissJulianDay(swe, resolvedTz.utcDate);
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);

  // Planets + Ayanamsa (exact Swiss Ephemeris C computation)
  const { planets: planetaryData, moshierFallbackBodies, ayanamsaTrue, ayanamsaMean, nutationArcsec } =
    computeSwissPlanetaryPositions(swe, jdUt, nodeMode);

  // Houses & Angles (exact Swiss Ephemeris swe_houses_ex: 'O' = Porphyry/Sripati, 'W' = Whole Sign, 'E' = Equal)
  const sweHsys = houseSystem === 'whole_sign' ? 'W' : houseSystem === 'equal' ? 'E' : 'O';
  const housesSid = swe.houses_ex(jdUt, swe.SEFLG_SWIEPH | swe.SEFLG_SIDEREAL, lat, lng, sweHsys);
  const housesTrop = swe.houses_ex(jdUt, swe.SEFLG_SWIEPH, lat, lng, sweHsys);

  const ascSidereal = normalize360(housesSid.ascmc[0]);
  const mcSidereal = normalize360(housesSid.ascmc[1]);
  const ascTropical = normalize360(housesTrop.ascmc[0]);
  const mcTropical = normalize360(housesTrop.ascmc[1]);

  const lagnaInfo = getRashiFromLongitude(ascSidereal);
  const lagnaNak = getNakshatraFromLongitude(ascSidereal);

  // Build Sripati Bhava Madhyas & Sandhis directly from Swiss Ephemeris ASC & MC
  const cuspResults = computeHouseCusps(ascSidereal, mcSidereal, houseSystem);

  // Exact Sunrise & Sunset for birthplace and local birth date
  const sunEvents = computeSunriseSunsetSwiss(
    swe,
    birthDate,
    lat,
    lng,
    resolvedTz.ianaTimezone || undefined,
    resolvedTz.tzOffsetHours
  );

  const sunSid = planetaryData.Sun.sidereal;
  const moonSid = planetaryData.Moon.sidereal;

  const planetRashis: Record<string, number> = {};
  const planetLongitudes: Record<string, number> = {};
  const planetNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;

  for (const pName of planetNames) {
    planetLongitudes[pName] = planetaryData[pName].sidereal;
    planetRashis[pName] = getRashiFromLongitude(planetaryData[pName].sidereal).rashi;
  }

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
      longitude: Number(pSid.toFixed(6)),
      tropical_longitude: Number(pAstro.tropical.toFixed(6)),
      latitude: pAstro.latitude,
      distance_au: pAstro.distance_au,
      speed: pAstro.speed,
      degree_in_rashi: Number(rInfo.degree_in_rashi.toFixed(6)),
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

    chartPositions[rInfo.rashi.toString()].push({
      planet: pName,
      planet_si: name_si,
      short_si,
    });
  }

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

  // Panchanga (accurate Tithi, Nakshatra, Yoga, 60-half-tithi Karana, Vara with real sunrise note)
  const panchanga = calculateAccuratePanchanga(sunSid, moonSid, birthDate, birthTime);
  if (sunEvents.sunriseJdUt && sunEvents.sunriseLocal) {
    const bornBeforeSunrise = jdUt < sunEvents.sunriseJdUt;
    panchanga.vara.note_si = bornBeforeSunrise
      ? `සූර්යෝදයට (${sunEvents.sunriseLocal}) පෙර උපන් බැවින් වෛදික දින වාරය පෙර දිනය ලෙස සැලකේ (සිවිල් දිනය: ${panchanga.vara.name_si}).`
      : `සූර්යෝදය: ${sunEvents.sunriseLocal}${sunEvents.sunsetLocal ? ` • සූර්යාස්තය: ${sunEvents.sunsetLocal}` : ''} • දින අධිපති ${panchanga.vara.lord_si}.`;
  }

  const [hhStr, mmStr] = birthTime.split(':');
  const localBirthHourDecimal = (parseInt(hhStr || '12', 10) || 0) + (parseInt(mmStr || '0', 10) || 0) / 60;
  const [bY, bM, bD] = birthDate.split('-').map(Number);
  const varaDay = new Date(Date.UTC(bY, bM - 1, bD, 12, 0, 0)).getUTCDay();
  const varaLordsEn = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const varaLordEn = varaLordsEn[varaDay];

  const shadbala = calculateShadbala(planetsOutput, cuspResults, localBirthHourDecimal, varaLordEn);
  const ashtakavarga = calculateAshtakavarga(lagnaInfo.rashi, planetRashis);
  const bhavaBala = calculateBhavaBala(cuspResults, shadbala, planetsOutput);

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

  const yogas = detectClassicalYogas(lagnaInfo.rashi, planetsOutput);
  const chandraRashiInfo = getRashiFromLongitude(moonSid);
  const chandraNakInfo = getNakshatraFromLongitude(moonSid);
  const dasha = calculateFullVimshottariDasha(resolvedTz.utcDate, moonSid, new Date(), VIMSHOTTARI_YEAR_DAYS);

  const houseSystemSi =
    houseSystem === 'whole_sign'
      ? 'සම්පූර්ණ රාශි (Whole Sign) පද්ධතිය'
      : houseSystem === 'equal'
      ? 'සම භාව (Equal) පද්ධතිය'
      : 'ශ්‍රීපති (Sripati / Porphyry) භාව පද්ධතිය';

  const sweVersion = swe.version() || '2.10.03';
  const ephemSource = moshierFallbackBodies.length === 0 ? 'swisseph_se1' : 'moshier_fallback';

  const result: FullHoroscope = {
    kendara_type: input.kendara_mode || 'traditional',
    kendara_type_si: input.kendara_mode === 'modern' ? '🟦 නවීන කේන්දරය' : '🟫 සම්ප්‍රදායික කේන්දරය',
    kendara_type_en: input.kendara_mode === 'modern' ? 'Modern Kendraya' : 'Traditional Kendraya',
    is_sample: Boolean(input.is_sample),
    metadata: {
      calculated_at: new Date().toISOString(),
      birth_utc: resolvedTz.utcIsoString,
      julian_day: Number(jdUt.toFixed(8)),
      ayanamsa_value: Number(ayanamsaTrue.toFixed(6)),
      ayanamsa_mean_value: Number(ayanamsaMean.toFixed(6)),
      nutation_arcsec: Number(nutationArcsec.toFixed(3)),
      mc_longitude: Number(mcSidereal.toFixed(6)),
      asc_tropical: Number(ascTropical.toFixed(6)),
      mc_tropical: Number(mcTropical.toFixed(6)),
      sunrise_utc: sunEvents.sunriseUtc,
      sunset_utc: sunEvents.sunsetUtc,
      sunrise_local: sunEvents.sunriseLocal,
      sunset_local: sunEvents.sunsetLocal,
      engine:
        ephemSource === 'swisseph_se1'
          ? `Swiss Ephemeris v${sweVersion} (WASM • JPL DE431 .se1)`
          : `Swiss Ephemeris v${sweVersion} (WASM • Moshier fallback for out-of-range date)`,
      engine_id: 'swisseph_wasm',
      swiss_ephemeris_version: sweVersion,
      ephemeris_source: ephemSource,
      moshier_fallback_bodies: moshierFallbackBodies.length > 0 ? moshierFallbackBodies : undefined,
      engine_license: 'AGPL-3.0-or-later (Swiss Ephemeris by Astrodienst AG / swisseph-wasm)',
      ayanamsa: 'Lahiri / Chitrapaksha (SE_SIDM_LAHIRI, native nutation handling)',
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
      degree_in_rashi: Number(lagnaInfo.degree_in_rashi.toFixed(6)),
      longitude: Number(ascSidereal.toFixed(6)),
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
      degree_in_rashi: Number(chandraRashiInfo.degree_in_rashi.toFixed(6)),
      longitude: Number(moonSid.toFixed(6)),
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
      'මෙම කේන්දරය නිල Swiss Ephemeris (Lahiri / Chitrapaksha) තාරකා විද්‍යා ගණනයන් සහ සම්ප්‍රදායික වෛදික ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත අනුව ගණනය කර ඇත. අනාවැකි සාම්ප්‍රදායික අර්ථකථන වන අතර විද්‍යාත්මකව තහවුරු කළ කරුණු හෝ වෛද්‍ය/මූල්‍ය උපදෙස් නොවේ.',
    info_tooltip_si: `Swiss Ephemeris v${sweVersion} • ${houseSystemSi} • ${nodeMode === 'true' ? 'සත්‍ය රාහු' : 'මධ්‍යම රාහු'} • IANA: ${resolvedTz.ianaTimezone || 'Manual'}`,
  };

  if (SWISS_CALC_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = SWISS_CALC_CACHE.keys().next().value;
    if (oldestKey) SWISS_CALC_CACHE.delete(oldestKey);
  }
  SWISS_CALC_CACHE.set(cacheKey, result);
  return result;
}

/**
 * Computes real sidereal planetary transits (Gochara) using Swiss Ephemeris v2.10.03 WASM.
 */
export function calculateSwissTransits(
  swe: SwissEph,
  natalLagnaRashi: number,
  natalMoonRashi: number,
  referenceDate: Date = new Date(),
  nodeMode: NodeMode = 'mean'
): TransitSnapshot {
  const jdUt = dateToSwissJulianDay(swe, referenceDate);
  const { planets: raw, ayanamsaTrue } = computeSwissPlanetaryPositions(swe, jdUt, nodeMode);

  const planets: Record<string, TransitPlanet> = {};
  for (const [pName, pData] of Object.entries(raw)) {
    const rInfo = getRashiFromLongitude(pData.sidereal);
    const nInfo = getNakshatraFromLongitude(pData.sidereal);
    planets[pName] = {
      name_en: pName,
      name_si: PLANET_SI_MAP[pName] || pName,
      rashi: rInfo.rashi,
      rashi_name_si: rInfo.rashi_name_si,
      longitude: Number(pData.sidereal.toFixed(6)),
      degree_in_rashi: Number(rInfo.degree_in_rashi.toFixed(6)),
      retrograde: pData.retrograde,
      house_from_lagna: getWholeSignHouse(rInfo.rashi, natalLagnaRashi),
      house_from_moon: getWholeSignHouse(rInfo.rashi, natalMoonRashi),
      nakshatra_name_si: nInfo.nakshatra_name_si,
    };
  }

  return {
    calculated_for_utc: referenceDate.toISOString(),
    ayanamsa_value: Number(ayanamsaTrue.toFixed(6)),
    planets,
  };
}
