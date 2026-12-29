/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  normalize360,
  RASHI_NAMES_SI,
  RASHI_NAMES_EN,
  RASHI_LORDS,
  RASHI_LORDS_SI,
} from '../astrology';
import type { HouseSystem } from '../../types/astrology';

export const BHAVA_NAMES_SI = [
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

export const BHAVA_SIGNIFICATIONS_SI = [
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

export interface HouseCuspResult {
  bhava: number;
  bhava_name_si: string;
  cusp_longitude: number; // Sidereal Bhava Madhya (0..360)
  sandhi_start: number; // Sidereal start of house (Bhava Sandhi)
  sandhi_end: number; // Sidereal end of house (Bhava Sandhi)
  rashi: number; // Rashi containing cusp (1..12)
  rashi_name_si: string;
  rashi_name_en: string;
  cusp_degree: number; // Degree inside rashi (0..30)
  lord: string;
  lord_en: string;
  lord_si: string;
  signification_si: string;
}

/**
 * Forward zodiacal arc from angle `from` to angle `to` in [0, 360).
 */
export function forwardArc(from: number, to: number): number {
  return normalize360(to - from);
}

/**
 * Midpoint going forward along the zodiac from `a` to `b`.
 */
function zodiacMidpoint(a: number, b: number): number {
  return normalize360(a + forwardArc(a, b) / 2);
}

/**
 * Checks whether longitude `lon` falls in the forward zodiacal arc [start, end).
 */
export function isLongitudeInArc(lon: number, start: number, end: number): boolean {
  const span = forwardArc(start, end);
  const pos = forwardArc(start, lon);
  return pos >= 0 && pos < span;
}

/**
 * Computes true Sripati (Porphyry) Bhava Madhyas (cusps 1..12) and Bhava Sandhis.
 *
 * Sripati definition:
 *   - Bhava Madhya 1 = Ascendant (sidereal)
 *   - Bhava Madhya 10 = Midheaven / MC (sidereal)
 *   - Bhava Madhya 7 = DSC (ASC + 180°)
 *   - Bhava Madhya 4 = IC (MC + 180°)
 *   - The 4 quadrants (10→1, 1→4, 4→7, 7→10) are each trisected to obtain the 8 intermediate cusps.
 *   - Bhava Sandhi between consecutive houses H_i and H_{i+1} is the exact midpoint of their Bhava Madhyas.
 *   - House H_i spans from Sandhi(H_{i-1}, H_i) to Sandhi(H_i, H_{i+1}).
 */
export function computeHouseCusps(
  ascSidereal: number,
  mcSidereal: number,
  houseSystem: HouseSystem = 'sripati'
): HouseCuspResult[] {
  const asc = normalize360(ascSidereal);
  const mc = normalize360(mcSidereal);
  const dsc = normalize360(asc + 180);
  const ic = normalize360(mc + 180);

  let madhyas: number[]; // index 0 -> house 1 .. index 11 -> house 12
  let sandhisStart: number[];

  if (houseSystem === 'whole_sign') {
    const lagnaRashiStart = Math.floor(asc / 30) * 30;
    madhyas = [];
    sandhisStart = [];
    for (let i = 0; i < 12; i++) {
      const start = normalize360(lagnaRashiStart + i * 30);
      sandhisStart.push(start);
      madhyas.push(normalize360(start + 15));
    }
  } else if (houseSystem === 'equal') {
    madhyas = [];
    sandhisStart = [];
    for (let i = 0; i < 12; i++) {
      const cusp = normalize360(asc + i * 30);
      madhyas.push(cusp);
      sandhisStart.push(normalize360(cusp - 15));
    }
  } else {
    // True Sripati (Porphyry) trisection
    // Arc going forward along zodiac:
    // Quadrant 1 (below eastern horizon): ASC -> IC (houses 1, 2, 3, 4)
    const arcAscToIc = forwardArc(asc, ic);
    // Quadrant 2 (below western horizon): IC -> DSC (houses 4, 5, 6, 7)
    const arcIcToDsc = forwardArc(ic, dsc);
    // Quadrant 3 (above western horizon): DSC -> MC (houses 7, 8, 9, 10)
    const arcDscToMc = forwardArc(dsc, mc);
    // Quadrant 4 (above eastern horizon): MC -> ASC (houses 10, 11, 12, 1)
    const arcMcToAsc = forwardArc(mc, asc);

    const h1 = asc;
    const h2 = normalize360(asc + arcAscToIc / 3);
    const h3 = normalize360(asc + (2 * arcAscToIc) / 3);
    const h4 = ic;
    const h5 = normalize360(ic + arcIcToDsc / 3);
    const h6 = normalize360(ic + (2 * arcIcToDsc) / 3);
    const h7 = dsc;
    const h8 = normalize360(dsc + arcDscToMc / 3);
    const h9 = normalize360(dsc + (2 * arcDscToMc) / 3);
    const h10 = mc;
    const h11 = normalize360(mc + arcMcToAsc / 3);
    const h12 = normalize360(mc + (2 * arcMcToAsc) / 3);

    madhyas = [h1, h2, h3, h4, h5, h6, h7, h8, h9, h10, h11, h12];
    sandhisStart = madhyas.map((m, idx) => {
      const prev = madhyas[(idx + 11) % 12];
      return zodiacMidpoint(prev, m);
    });
  }

  return madhyas.map((cuspLon, idx) => {
    const bhava = idx + 1;
    const sandhiStart = sandhisStart[idx];
    const sandhiEnd = sandhisStart[(idx + 1) % 12];

    // For whole-sign, rashi is exact sign; for Sripati/equal, rashi containing the Bhava Madhya
    const rashiIdx = Math.floor(cuspLon / 30);
    const rashi = rashiIdx + 1;
    const cuspDeg = cuspLon % 30;

    return {
      bhava,
      bhava_name_si: BHAVA_NAMES_SI[idx],
      cusp_longitude: Number(cuspLon.toFixed(4)),
      sandhi_start: Number(sandhiStart.toFixed(4)),
      sandhi_end: Number(sandhiEnd.toFixed(4)),
      rashi,
      rashi_name_si: RASHI_NAMES_SI[rashiIdx],
      rashi_name_en: RASHI_NAMES_EN[rashiIdx],
      cusp_degree: Number(cuspDeg.toFixed(4)),
      lord: RASHI_LORDS_SI[rashiIdx],
      lord_en: RASHI_LORDS[rashiIdx],
      lord_si: RASHI_LORDS_SI[rashiIdx],
      signification_si: BHAVA_SIGNIFICATIONS_SI[idx],
    };
  });
}

/**
 * Finds which Bhava (1..12) contains a given sidereal planet longitude using exact Bhava Sandhis.
 */
export function findPlanetBhava(planetLon: number, bhavas: HouseCuspResult[]): number {
  const lon = normalize360(planetLon);
  for (const b of bhavas) {
    if (isLongitudeInArc(lon, b.sandhi_start, b.sandhi_end)) {
      return b.bhava;
    }
  }
  return 1;
}

/**
 * Whole-sign house distance from a reference rashi (1..12).
 */
export function getWholeSignHouse(rashi: number, referenceRashi: number): number {
  return ((rashi - referenceRashi + 12) % 12) + 1;
}
