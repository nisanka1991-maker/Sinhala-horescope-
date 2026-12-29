/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { normalize360, PLANET_SI_MAP, RASHI_LORDS } from '../astrology';
import {
  SEVEN_PLANETS,
  EXALTATION,
  DEBILITATION,
  OWN_SIGNS,
  MOOLATRIKONA,
  NATURAL_BENEFICS,
  angularDistance,
  getCompoundRelationship,
} from './dignity';
import type { HouseCuspResult } from './houses';
import type { ShadbalaItem, AshtakavargaData, BhavaBalaItem, PlanetData } from '../../types/astrology';

// Standard BPHS Naisargika Bala (Virupas) — invariant natural luminosity strengths
const NAISARGIKA_BALA: Record<string, number> = {
  Sun: 60.0,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
};

// Required minimum Shadbala in Rupas (60 Virupas = 1 Rupa), BPHS standard
const REQUIRED_SHADBALA_RUPAS: Record<string, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
};

// Zero-point (weakest) house cusp index for Dig Bala (directional strength)
// Sun/Mars peak at 10th (zero at 4th); Moon/Venus peak at 4th (zero at 10th);
// Mercury/Jupiter peak at 1st (zero at 7th); Saturn peaks at 7th (zero at 1st).
const DIG_BALA_ZERO_HOUSE: Record<string, number> = {
  Sun: 4,
  Mars: 4,
  Moon: 10,
  Venus: 10,
  Mercury: 7,
  Jupiter: 7,
  Saturn: 1,
};

/**
 * Exact BPHS Bhinnashtakavarga benefic house matrices (1-indexed houses from each contributor).
 * Row totals verified strictly: Sun=48, Moon=49, Mars=39, Mercury=54, Jupiter=56, Venus=52, Saturn=39 -> Sum=337.
 */
const BAV_TABLES: Record<string, Record<string, number[]>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],       // 8
    Moon: [3, 6, 10, 11],                  // 4
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],      // 8
    Mercury: [3, 5, 6, 9, 10, 11, 12],     // 7
    Jupiter: [5, 6, 9, 11],                // 4
    Venus: [6, 7, 12],                     // 3
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],    // 8
    Lagna: [3, 4, 6, 10, 11, 12],          // 6  -> Total 48
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],             // 6
    Moon: [1, 3, 6, 7, 10, 11],            // 6
    Mars: [2, 3, 5, 6, 9, 10, 11],         // 7
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],   // 8
    Jupiter: [1, 4, 7, 8, 10, 11, 12],     // 7
    Venus: [3, 4, 5, 7, 9, 10, 11],        // 7
    Saturn: [3, 5, 6, 11],                 // 4
    Lagna: [3, 6, 10, 11],                 // 4  -> Total 49
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],                // 5
    Moon: [3, 6, 11],                      // 3
    Mars: [1, 2, 4, 7, 8, 10, 11],         // 7
    Mercury: [3, 5, 6, 11],                // 4
    Jupiter: [6, 10, 11, 12],              // 4
    Venus: [6, 8, 11, 12],                 // 4
    Saturn: [1, 4, 7, 8, 9, 10, 11],       // 7
    Lagna: [1, 3, 6, 10, 11],              // 5  -> Total 39
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],                // 5
    Moon: [2, 4, 6, 8, 10, 11],            // 6
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],      // 8
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],  // 8
    Jupiter: [6, 8, 11, 12],               // 4
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],      // 8
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],    // 8
    Lagna: [1, 2, 4, 6, 8, 10, 11],        // 7  -> Total 54
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],    // 9
    Moon: [2, 5, 7, 9, 11],                // 5
    Mars: [1, 2, 4, 7, 8, 10, 11],         // 7
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],   // 8
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],   // 8
    Venus: [2, 5, 6, 9, 10, 11],           // 6
    Saturn: [3, 5, 6, 12],                 // 4
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],  // 9  -> Total 56
  },
  Venus: {
    Sun: [8, 11, 12],                      // 3
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],   // 9
    Mars: [3, 5, 6, 9, 11, 12],            // 6
    Mercury: [3, 5, 6, 9, 11],             // 5
    Jupiter: [5, 8, 9, 10, 11],            // 5
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],  // 9
    Saturn: [3, 4, 5, 8, 9, 10, 11],       // 7
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],      // 8  -> Total 52
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],          // 7
    Moon: [3, 6, 11],                      // 3
    Mars: [3, 5, 6, 10, 11, 12],           // 6
    Mercury: [6, 8, 9, 10, 11, 12],        // 6
    Jupiter: [5, 6, 11, 12],               // 4
    Venus: [6, 11, 12],                    // 3
    Saturn: [3, 5, 6, 11],                 // 4
    Lagna: [1, 3, 4, 6, 10, 11],           // 6  -> Total 39
  },
};

/**
 * Computes classical Parashari Ashtakavarga (7 Bhinnashtakavargas + Sarvashtakavarga = 337 bindus).
 */
export function calculateAshtakavarga(
  lagnaRashi: number,
  planetRashis: Record<string, number>
): AshtakavargaData {
  const contributors: Record<string, number> = {
    Sun: planetRashis.Sun,
    Moon: planetRashis.Moon,
    Mars: planetRashis.Mars,
    Mercury: planetRashis.Mercury,
    Jupiter: planetRashis.Jupiter,
    Venus: planetRashis.Venus,
    Saturn: planetRashis.Saturn,
    Lagna: lagnaRashi,
  };

  const bav: Record<string, number[]> = {};
  const sav = new Array<number>(12).fill(0);

  for (const targetPlanet of SEVEN_PLANETS) {
    const scores = new Array<number>(12).fill(0);
    const rules = BAV_TABLES[targetPlanet];

    for (const [contribName, houses] of Object.entries(rules)) {
      const refRashi = contributors[contribName];
      if (!refRashi) continue;
      for (const h of houses) {
        const targetSignIdx = (refRashi - 1 + (h - 1)) % 12;
        scores[targetSignIdx] += 1;
        sav[targetSignIdx] += 1;
      }
    }

    bav[targetPlanet] = scores;
  }

  const total_bindus = sav.reduce((sum, v) => sum + v, 0);
  return { bav, sav, total_bindus };
}

/**
 * Computes BPHS-modeled Shadbala (6-fold planetary strength in Virupas and Rupas).
 * Note: Sthana, Dig, Kala, Cheshta, Naisargika, and Drik Bala are evaluated from real longitudes,
 * velocities, house cusps, and aspects.
 */
export function calculateShadbala(
  planets: Record<string, PlanetData>,
  bhavas: HouseCuspResult[],
  localBirthHourDecimal: number,
  varaLordEn: string
): ShadbalaItem[] {
  const allRashis: Record<string, number> = {};
  for (const [k, v] of Object.entries(planets)) allRashis[k] = v.rashi;

  const sunLon = planets.Sun?.longitude ?? 0;
  const moonLon = planets.Moon?.longitude ?? 0;
  const isDayBirth = localBirthHourDecimal >= 6 && localBirthHourDecimal < 18;
  const moonElongation = normalize360(moonLon - sunLon);
  const pakshaArc = moonElongation <= 180 ? moonElongation : 360 - moonElongation; // 0 (Amavasya) .. 180 (Purnima)

  // Compute baseline Parashari aspect strength (0..60 Virupas)
  const drishtiValue = (fromLon: number, toLon: number, planet: string): number => {
    const arc = normalize360(toLon - fromLon); // 0..360
    if (arc < 30 || arc > 300) return 0;
    let base = 0;
    if (arc >= 30 && arc < 60) base = (arc - 30) * 0.5;
    else if (arc >= 60 && arc < 90) base = 15 + (arc - 60);
    else if (arc >= 90 && arc < 120) base = 45 - (arc - 90) * 0.5;
    else if (arc >= 120 && arc < 150) base = 30 + (arc - 120);
    else if (arc >= 150 && arc < 180) base = 60 - (arc - 150) * 0;
    else if (arc >= 180 && arc <= 300) base = 60 - (arc - 180) * 0.5;

    // Special full aspects (Vishesha Drishti)
    if (planet === 'Mars' && ((arc >= 90 && arc <= 120) || (arc >= 210 && arc <= 240))) base = 60;
    if (planet === 'Jupiter' && ((arc >= 120 && arc <= 150) || (arc >= 240 && arc <= 270))) base = 60;
    if (planet === 'Saturn' && ((arc >= 60 && arc <= 90) || (arc >= 270 && arc <= 300))) base = 60;
    return base;
  };

  const results: ShadbalaItem[] = [];

  for (const pName of SEVEN_PLANETS) {
    const p = planets[pName];
    if (!p) continue;

    // 1. Sthana Bala (Positional): Uchcha + Saptavargaja approximation + Ojhayugma + Kendradi + Drekkana
    const deb = DEBILITATION[pName];
    const ex = EXALTATION[pName];
    const debLon = deb ? (deb.rashi - 1) * 30 + deb.deg : 0;
    const distFromDeb = angularDistance(p.longitude, debLon);
    const uchchaBala = distFromDeb / 3; // 0 (deep debilitation) .. 60 (deep exaltation)

    // Dignity / Saptavargaja component (D1 primary weight + own/MT/friend/enemy)
    let dignityScore = 15;
    if (ex && ex.rashi === p.rashi) dignityScore = 45;
    else if (MOOLATRIKONA[pName]?.rashi === p.rashi) dignityScore = 40;
    else if (OWN_SIGNS[pName]?.includes(p.rashi)) dignityScore = 35;
    else if (deb && deb.rashi === p.rashi) dignityScore = 5;
    else {
      const signLord = RASHI_LORDS[p.rashi - 1];
      const rel = allRashis[signLord]
        ? getCompoundRelationship(pName, p.rashi, signLord, allRashis[signLord]).score
        : 0;
      dignityScore = 20 + rel * 7.5;
    }

    // Kendradi Bala: Kendra=60, Panapara(2,5,8,11)=30, Apoklima(3,6,9,12)=15
    const h = p.house_sripati || p.house_whole_sign || 1;
    const kendradiBala = [1, 4, 7, 10].includes(h) ? 60 : [2, 5, 8, 11].includes(h) ? 30 : 15;

    // Ojhayugmarashi Bala (15 for odd/even preference)
    const isOddSign = p.rashi % 2 === 1;
    const ojhaBala =
      ((pName === 'Moon' || pName === 'Venus') && !isOddSign) ||
      (pName !== 'Moon' && pName !== 'Venus' && isOddSign)
        ? 15
        : 0;

    // Drekkana Bala (15 if male in 1st, neutral in 2nd, female in 3rd)
    const dekIdx = Math.floor(p.degree_in_rashi / 10);
    const drekkanaBala =
      (['Sun', 'Mars', 'Jupiter'].includes(pName) && dekIdx === 0) ||
      (['Mercury', 'Saturn'].includes(pName) && dekIdx === 1) ||
      (['Moon', 'Venus'].includes(pName) && dekIdx === 2)
        ? 15
        : 0;

    const sthanaBala = uchchaBala + dignityScore + kendradiBala + ojhaBala + drekkanaBala;

    // 2. Dig Bala (Directional Strength): 0..60 Virupas from distance to zero-strength cusp
    const zeroHouse = DIG_BALA_ZERO_HOUSE[pName];
    const zeroCuspLon = bhavas[zeroHouse - 1]?.cusp_longitude ?? 0;
    const digBala = angularDistance(p.longitude, zeroCuspLon) / 3;

    // 3. Kala Bala (Temporal Strength): Nathonnatha + Paksha + Tribhaga + Vara
    const distFromNoon = Math.abs(localBirthHourDecimal - 12);
    const dayFactor = Math.max(0, 60 - distFromNoon * 5); // 60 at noon, 0 at midnight
    const nathonnatha =
      pName === 'Mercury'
        ? 60
        : ['Sun', 'Jupiter', 'Venus'].includes(pName)
        ? dayFactor
        : 60 - dayFactor;

    const isBeneficForPaksha = pName === 'Jupiter' || pName === 'Venus' || pName === 'Moon' || pName === 'Mercury';
    const pakshaBala = isBeneficForPaksha ? pakshaArc / 3 : (180 - pakshaArc) / 3;

    const varaBala = varaLordEn === pName ? 45 : 0;
    const tribhagaBala =
      (isDayBirth &&
        ((localBirthHourDecimal < 10 && pName === 'Mercury') ||
          (localBirthHourDecimal >= 10 && localBirthHourDecimal < 14 && pName === 'Sun') ||
          (localBirthHourDecimal >= 14 && pName === 'Saturn'))) ||
      (!isDayBirth &&
        (((localBirthHourDecimal >= 18 && localBirthHourDecimal < 22) && pName === 'Moon') ||
          (((localBirthHourDecimal >= 22 || localBirthHourDecimal < 2) && pName === 'Venus')) ||
          (localBirthHourDecimal >= 2 && localBirthHourDecimal < 6 && pName === 'Mars'))) ||
      pName === 'Jupiter'
        ? 60
        : 0;

    const kalaBala = nathonnatha + pakshaBala + varaBala + tribhagaBala;

    // 4. Cheshta Bala (Motional Strength)
    let cheshtaBala = 30;
    if (pName === 'Sun') {
      // Sun's Ayana-linked seasonal variation (0..60)
      cheshtaBala = 30 + 30 * Math.sin(((p.tropical_longitude ?? p.longitude) * Math.PI) / 180);
    } else if (pName === 'Moon') {
      cheshtaBala = pakshaArc / 3;
    } else if (p.retrograde) {
      cheshtaBala = 60; // Vakra (full motional strength)
    } else {
      // Distance from Sun approximates slow/fast elongation phases
      const elong = angularDistance(p.longitude, sunLon);
      cheshtaBala = Math.min(60, Math.max(10, elong / 3));
    }

    // 5. Naisargika Bala (fixed natural luminosity)
    const naisargikaBala = NAISARGIKA_BALA[pName] || 15;

    // 6. Drik Bala (net aspectual strength: +1/4 benefic aspects, -1/4 malefic aspects)
    let drikSum = 0;
    for (const otherName of SEVEN_PLANETS) {
      if (otherName === pName) continue;
      const other = planets[otherName];
      if (!other) continue;
      const val = drishtiValue(other.longitude, p.longitude, otherName);
      if (NATURAL_BENEFICS.has(otherName)) drikSum += val * 0.25;
      else drikSum -= val * 0.25;
    }

    const totalVirupas = sthanaBala + digBala + kalaBala + cheshtaBala + naisargikaBala + drikSum;
    const totalRupas = totalVirupas / 60;
    const required = REQUIRED_SHADBALA_RUPAS[pName] || 5.0;
    const ratio = totalRupas / required;

    let strength_si: ShadbalaItem['strength_si'] = 'මධ්‍යම';
    if (ratio >= 1.25) strength_si = 'අති ප්‍රබල';
    else if (ratio >= 1.0) strength_si = 'ප්‍රබල';
    else if (ratio < 0.8) strength_si = 'දුර්වල';

    results.push({
      planet: pName,
      planet_si: PLANET_SI_MAP[pName] || pName,
      sthana_bala: Number(sthanaBala.toFixed(1)),
      dig_bala: Number(digBala.toFixed(1)),
      kala_bala: Number(kalaBala.toFixed(1)),
      cheshta_bala: Number(cheshtaBala.toFixed(1)),
      naisargika_bala: Number(naisargikaBala.toFixed(1)),
      drik_bala: Number(drikSum.toFixed(1)),
      total_virupas: Number(totalVirupas.toFixed(1)),
      total_rupas: Number(totalRupas.toFixed(2)),
      required_rupas: required,
      ratio: Number(ratio.toFixed(2)),
      strength_si,
    });
  }

  return results;
}

/**
 * Computes classical Bhava Bala (Bhavadhipati + Bhava Dig + Bhava Drishti Bala) for all 12 houses.
 */
export function calculateBhavaBala(
  bhavas: HouseCuspResult[],
  shadbala: ShadbalaItem[],
  planets: Record<string, PlanetData>
): BhavaBalaItem[] {
  const shadMap = new Map<string, number>();
  for (const s of shadbala) shadMap.set(s.planet, s.total_virupas);

  return bhavas.map((b) => {
    const bhavadhipatiBala = shadMap.get(b.lord_en) ?? 300;

    // Bhava Dig Bala (human/water/quadruped/insect sign placement approximation 0..60)
    const humanSigns = [3, 6, 7, 11];
    const quadSigns = [1, 2, 5, 9, 10];
    const waterSigns = [4, 12];
    const zeroHouseForSign = humanSigns.includes(b.rashi)
      ? 7
      : quadSigns.includes(b.rashi)
      ? 4
      : waterSigns.includes(b.rashi)
      ? 10
      : 1;
    const houseDiff = Math.abs(b.bhava - zeroHouseForSign);
    const circularDiff = Math.min(houseDiff, 12 - houseDiff);
    const bhavaDigBala = circularDiff * 10; // 0..60

    // Bhava Drishti Bala (benefic aspects add, malefic aspects subtract)
    let drishti = 0;
    for (const pName of SEVEN_PLANETS) {
      const p = planets[pName];
      if (!p) continue;
      const dist = angularDistance(p.longitude, b.cusp_longitude);
      if (Math.abs(dist - 180) <= 20) {
        drishti += NATURAL_BENEFICS.has(pName) ? 20 : -15;
      } else if (p.house_sripati === b.bhava || p.rashi === b.rashi) {
        drishti += NATURAL_BENEFICS.has(pName) ? 25 : -10;
      }
    }

    const totalVirupas = bhavadhipatiBala + bhavaDigBala + drishti;
    const totalRupas = totalVirupas / 60;
    let strength_si: BhavaBalaItem['strength_si'] = 'මධ්‍යම';
    if (totalRupas >= 7.5) strength_si = 'ප්‍රබල';
    else if (totalRupas < 5.8) strength_si = 'දුර්වල';

    return {
      bhava: b.bhava,
      bhava_name_si: b.bhava_name_si,
      lord_si: b.lord_si,
      bhavadhipati_bala: Number(bhavadhipatiBala.toFixed(1)),
      bhava_dig_bala: Number(bhavaDigBala.toFixed(1)),
      bhava_drishti_bala: Number(drishti.toFixed(1)),
      total_virupas: Number(totalVirupas.toFixed(1)),
      total_rupas: Number(totalRupas.toFixed(2)),
      strength_si,
    };
  });
}
