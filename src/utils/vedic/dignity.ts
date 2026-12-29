/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RASHI_LORDS, RASHI_LORDS_SI, PLANET_SI_MAP, normalize360 } from '../astrology';

export const SEVEN_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
export type SevenPlanet = (typeof SEVEN_PLANETS)[number];

// Own signs (1=Aries .. 12=Pisces)
export const OWN_SIGNS: Record<string, number[]> = {
  Sun: [5],
  Moon: [4],
  Mars: [1, 8],
  Mercury: [3, 6],
  Jupiter: [9, 12],
  Venus: [2, 7],
  Saturn: [10, 11],
  Rahu: [11], // traditional co-lordship reference only (not counted as strict own-sign for classical dignity)
  Ketu: [8],
};

// Exaltation signs & deep exaltation degree inside that sign
export const EXALTATION: Record<string, { rashi: number; deg: number }> = {
  Sun: { rashi: 1, deg: 10 },
  Moon: { rashi: 2, deg: 3 },
  Mars: { rashi: 10, deg: 28 },
  Mercury: { rashi: 6, deg: 15 },
  Jupiter: { rashi: 4, deg: 5 },
  Venus: { rashi: 12, deg: 27 },
  Saturn: { rashi: 7, deg: 20 },
  Rahu: { rashi: 2, deg: 20 }, // common classical tradition (Taurus / Gemini)
  Ketu: { rashi: 8, deg: 20 },
};

// Debilitation signs & deep debilitation degree
export const DEBILITATION: Record<string, { rashi: number; deg: number }> = {
  Sun: { rashi: 7, deg: 10 },
  Moon: { rashi: 8, deg: 3 },
  Mars: { rashi: 4, deg: 28 },
  Mercury: { rashi: 12, deg: 15 },
  Jupiter: { rashi: 10, deg: 5 },
  Venus: { rashi: 6, deg: 27 },
  Saturn: { rashi: 1, deg: 20 },
  Rahu: { rashi: 8, deg: 20 },
  Ketu: { rashi: 2, deg: 20 },
};

// Moolatrikona sign & degree span [start, end)
export const MOOLATRIKONA: Record<string, { rashi: number; start: number; end: number }> = {
  Sun: { rashi: 5, start: 0, end: 20 },
  Moon: { rashi: 2, start: 3, end: 30 },
  Mars: { rashi: 1, start: 0, end: 12 },
  Mercury: { rashi: 6, start: 15, end: 20 },
  Jupiter: { rashi: 9, start: 0, end: 10 },
  Venus: { rashi: 7, start: 0, end: 15 },
  Saturn: { rashi: 11, start: 0, end: 20 },
};

// Naisargika (Natural) Friendship table (Brihat Parashara Hora Shastra)
const NATURAL_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const NATURAL_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

// Combustion orbs from Sun (degrees), Surya Siddhanta / classical Parashara
const COMBUSTION_ORBS: Record<string, { direct: number; retro?: number }> = {
  Moon: { direct: 12 },
  Mars: { direct: 17 },
  Mercury: { direct: 14, retro: 12 },
  Jupiter: { direct: 11 },
  Venus: { direct: 10, retro: 8 },
  Saturn: { direct: 15 },
};

export function angularDistance(a: number, b: number): number {
  const diff = Math.abs(normalize360(a) - normalize360(b));
  return diff > 180 ? 360 - diff : diff;
}

export function getNaturalRelationship(planet: string, other: string): -1 | 0 | 1 {
  if (planet === other) return 1;
  if (NATURAL_FRIENDS[planet]?.includes(other)) return 1;
  if (NATURAL_ENEMIES[planet]?.includes(other)) return -1;
  return 0;
}

/**
 * Tatkalika (Temporary) Friendship: planets in 2, 3, 4, 10, 11, 12 from planet's sign are friends.
 */
export function getTemporaryRelationship(planetRashi: number, otherRashi: number): -1 | 1 {
  const relHouse = ((otherRashi - planetRashi + 12) % 12) + 1;
  if ([2, 3, 4, 10, 11, 12].includes(relHouse)) return 1;
  return -1;
}

/**
 * Panchadha Maitri (5-fold compound relationship): -2 great enemy .. +2 great friend.
 */
export function getCompoundRelationship(
  planet: string,
  planetRashi: number,
  other: string,
  otherRashi: number
): { score: number; label_en: string; label_si: string } {
  const score = getNaturalRelationship(planet, other) + getTemporaryRelationship(planetRashi, otherRashi);
  if (score >= 2) return { score, label_en: 'Great Friend', label_si: 'අධි මිත්‍ර' };
  if (score === 1) return { score, label_en: 'Friend', label_si: 'මිත්‍ර' };
  if (score === 0) return { score, label_en: 'Neutral', label_si: 'සම' };
  if (score === -1) return { score, label_en: 'Enemy', label_si: 'සතුරු' };
  return { score, label_en: 'Great Enemy', label_si: 'අධි සතුරු' };
}

export function evaluateCombustion(
  planet: string,
  planetLon: number,
  sunLon: number,
  isRetrograde: boolean
): { is_combust: boolean; orb?: number } {
  if (planet === 'Sun' || planet === 'Rahu' || planet === 'Ketu') {
    return { is_combust: false };
  }
  const spec = COMBUSTION_ORBS[planet];
  if (!spec) return { is_combust: false };
  const threshold = isRetrograde && spec.retro !== undefined ? spec.retro : spec.direct;
  const dist = angularDistance(planetLon, sunLon);
  return {
    is_combust: dist <= threshold,
    orb: Number(dist.toFixed(2)),
  };
}

export function evaluateDignity(
  planet: string,
  rashi: number,
  degreeInRashi: number,
  allPlanetRashis: Record<string, number>
): {
  is_exalted: boolean;
  is_debilitated: boolean;
  is_own_sign: boolean;
  is_moolatrikona: boolean;
  dignity_en: 'Exalted' | 'Moolatrikona' | 'Own Sign' | 'Friend' | 'Neutral' | 'Enemy' | 'Debilitated';
  dignity_si: string;
} {
  const isShadow = planet === 'Rahu' || planet === 'Ketu';
  const ex = EXALTATION[planet];
  const deb = DEBILITATION[planet];
  const mt = MOOLATRIKONA[planet];

  if (ex && ex.rashi === rashi) {
    return {
      is_exalted: true,
      is_debilitated: false,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Exalted',
      dignity_si: 'උච්ච',
    };
  }
  if (deb && deb.rashi === rashi) {
    return {
      is_exalted: false,
      is_debilitated: true,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Debilitated',
      dignity_si: 'නීච',
    };
  }
  if (!isShadow && mt && mt.rashi === rashi && degreeInRashi >= mt.start && degreeInRashi < mt.end) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: true,
      is_moolatrikona: true,
      dignity_en: 'Moolatrikona',
      dignity_si: 'මූලත්‍රිකෝණ',
    };
  }
  if (!isShadow && OWN_SIGNS[planet]?.includes(rashi)) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: true,
      is_moolatrikona: false,
      dignity_en: 'Own Sign',
      dignity_si: 'ස්වක්ෂේත්‍ර',
    };
  }

  if (isShadow) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Neutral',
      dignity_si: 'සාමාන්‍ය',
    };
  }

  const signLord = RASHI_LORDS[rashi - 1];
  const lordRashi = allPlanetRashis[signLord];
  if (!lordRashi || signLord === planet) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Neutral',
      dignity_si: 'සම',
    };
  }
  const rel = getCompoundRelationship(planet, rashi, signLord, lordRashi);
  if (rel.score >= 1) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Friend',
      dignity_si: rel.label_si,
    };
  }
  if (rel.score <= -1) {
    return {
      is_exalted: false,
      is_debilitated: false,
      is_own_sign: false,
      is_moolatrikona: false,
      dignity_en: 'Enemy',
      dignity_si: rel.label_si,
    };
  }
  return {
    is_exalted: false,
    is_debilitated: false,
    is_own_sign: false,
    is_moolatrikona: false,
    dignity_en: 'Neutral',
    dignity_si: 'සම',
  };
}

/**
 * Parashari Graha Drishti (whole-sign aspected houses from a planet's house).
 * All planets aspect 7th; Mars +4,8; Jupiter +5,9; Saturn +3,10; Rahu/Ketu +5,9 (common Parashari tradition).
 */
export function getAspectedHouses(planet: string, fromHouse: number): number[] {
  const offsets = [7];
  if (planet === 'Mars') offsets.push(4, 8);
  else if (planet === 'Jupiter' || planet === 'Rahu' || planet === 'Ketu') offsets.push(5, 9);
  else if (planet === 'Saturn') offsets.push(3, 10);

  return offsets.map((off) => ((fromHouse - 1 + off - 1) % 12) + 1).sort((a, b) => a - b);
}

/**
 * Does planet A aspect house/rashi B using Parashari Graha Drishti?
 */
export function doesPlanetAspectRashi(planet: string, fromRashi: number, targetRashi: number): boolean {
  const diff = ((targetRashi - fromRashi + 12) % 12) + 1;
  if (diff === 7) return true;
  if (planet === 'Mars' && (diff === 4 || diff === 8)) return true;
  if ((planet === 'Jupiter' || planet === 'Rahu' || planet === 'Ketu') && (diff === 5 || diff === 9)) return true;
  if (planet === 'Saturn' && (diff === 3 || diff === 10)) return true;
  return false;
}

/**
 * Functional benefic / malefic / yogakaraka classification per Lagna (1..12)
 * based on Brihat Parashara Hora Shastra lordship rules (Kendra/Trikona vs Dusthana 3/6/8/11).
 */
export function getFunctionalNatureForLagna(
  planet: string,
  lagnaRashi: number
): { en: 'Benefic' | 'Malefic' | 'Yogakaraka' | 'Neutral'; si: string } {
  if (planet === 'Rahu' || planet === 'Ketu') {
    return { en: 'Neutral', si: 'මිශ්‍ර (ඡායා ග්‍රහ)' };
  }

  // Houses owned by this planet from Lagna
  const ownedHouses: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const rashi = ((lagnaRashi - 1 + h - 1) % 12) + 1;
    if (RASHI_LORDS[rashi - 1] === planet) {
      ownedHouses.push(h);
    }
  }

  const ownsKendra = ownedHouses.some((h) => [1, 4, 7, 10].includes(h));
  const ownsTrikona = ownedHouses.some((h) => [5, 9].includes(h));
  const ownsLagna = ownedHouses.includes(1);
  const ownsTrishadaya = ownedHouses.some((h) => [3, 6, 11].includes(h));
  const ownsDusthana = ownedHouses.some((h) => [6, 8, 12].includes(h));

  // Classic Yogakaraka: owns both a Kendra (4,7,10) and a Trikona (5,9)
  const isStrictYogakaraka =
    ownedHouses.some((h) => [4, 7, 10].includes(h)) && ownedHouses.some((h) => [5, 9].includes(h));
  if (isStrictYogakaraka) {
    return { en: 'Yogakaraka', si: 'යෝගකාරක (අති ශුභ)' };
  }
  if (ownsLagna && !ownsDusthana) {
    return { en: 'Benefic', si: 'ශුභ (ලග්නාධිපති)' };
  }
  if (ownsTrikona && !ownsTrishadaya && !ownedHouses.includes(8)) {
    return { en: 'Benefic', si: 'ශුභ (ත්‍රිකෝණාධිපති)' };
  }
  if (ownsLagna && ownsDusthana) {
    return { en: 'Neutral', si: 'මිශ්‍ර (ලග්නාධිපති)' };
  }
  if (ownsTrishadaya && !ownsTrikona && !ownsLagna) {
    return { en: 'Malefic', si: 'අශුභ (ත්‍රිෂඩායාධිපති)' };
  }
  if (ownedHouses.includes(8) && !ownsTrikona) {
    return { en: 'Malefic', si: 'අශුභ (අෂ්ටමාධිපති)' };
  }
  if (ownsKendra && ownsTrikona) {
    return { en: 'Benefic', si: 'ශුභ' };
  }
  return { en: 'Neutral', si: 'මිශ්‍ර (සම)' };
}

/**
 * Natural benefic vs malefic (classic Parashara).
 * Note: Mercury is treated as benefic unless afflicted; here baseline natural status.
 */
export const NATURAL_BENEFICS = new Set(['Jupiter', 'Venus', 'Moon', 'Mercury']);
export const NATURAL_MALEFICS = new Set(['Saturn', 'Mars', 'Sun', 'Rahu', 'Ketu']);

export function getPlanetDisplayNameSi(planetEn: string): string {
  return PLANET_SI_MAP[planetEn] || planetEn;
}

export function getSignLordInfo(rashi: number): { en: string; si: string } {
  const idx = ((rashi - 1) % 12 + 12) % 12;
  return { en: RASHI_LORDS[idx], si: RASHI_LORDS_SI[idx] };
}
