/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  normalize360,
  RASHI_NAMES_SI,
  RASHI_NAMES_EN,
  PLANET_SHORT_SI,
  PLANET_SI_MAP,
} from '../astrology';
import type { DivisionalChartData, DivisionalPlanetEntry } from '../../types/astrology';

export interface VargaMeta {
  code: string;
  division: number;
  name_en: string;
  name_si: string;
  purpose_si: string;
}

/**
 * Complete classical Parashara Shodashavarga (16 Divisional Charts).
 */
export const SHODASHAVARGA_META: VargaMeta[] = [
  { code: 'D1', division: 1, name_en: 'Rasi', name_si: 'රාශි (D1)', purpose_si: 'ශරීරය, සමස්ත ජීවිතය හා මූලික ග්‍රහ බල' },
  { code: 'D2', division: 2, name_en: 'Hora', name_si: 'හෝරා (D2)', purpose_si: 'ධනය, ආදායම් හා සම්පත්' },
  { code: 'D3', division: 3, name_en: 'Drekkana', name_si: 'ද්‍රේක්කාණ (D3)', purpose_si: 'සහෝදරයින්, ධෛර්යය හා උත්සාහය' },
  { code: 'D4', division: 4, name_en: 'Chaturthamsa', name_si: 'චතුර්ථාංශ (D4)', purpose_si: 'වාසනාව, ඉඩකඩම්, නිවාස හා සතුට' },
  { code: 'D7', division: 7, name_en: 'Saptamsa', name_si: 'සප්තාංශ (D7)', purpose_si: 'දරුවන් හා පරම්පරා වෘද්ධිය' },
  { code: 'D9', division: 9, name_en: 'Navamsa', name_si: 'නවාංශක (D9)', purpose_si: 'විවාහය, ධර්මය හා ග්‍රහ සූක්ෂ්ම බලය' },
  { code: 'D10', division: 10, name_en: 'Dasamsa', name_si: 'දශාංශ (D10)', purpose_si: 'රැකියාව, වෘත්තිය, කීර්තිය හා බලය' },
  { code: 'D12', division: 12, name_en: 'Dwadasamsa', name_si: 'ද්වාදශාංශ (D12)', purpose_si: 'මව්පියන් හා පූර්වජ කර්ම' },
  { code: 'D16', division: 16, name_en: 'Shodasamsa', name_si: 'ෂෝඩශාංශ (D16)', purpose_si: 'වාහන, සුඛෝපභෝගී දෑ හා මානසික සුවය' },
  { code: 'D20', division: 20, name_en: 'Vimsamsa', name_si: 'විංශාංශ (D20)', purpose_si: 'ආධ්‍යාත්මික දියුණුව හා උපාසනා' },
  { code: 'D24', division: 24, name_en: 'Chaturvimsamsa', name_si: 'චතුර්විංශාංශ (D24)', purpose_si: 'අධ්‍යාපනය, විද්‍යාව හා ඥානය' },
  { code: 'D27', division: 27, name_en: 'Saptavimsamsa (Bhamsa)', name_si: 'සප්තවිංශාංශ (D27)', purpose_si: 'ශාරීරික ශක්තිය හා දුර්වලතා' },
  { code: 'D30', division: 30, name_en: 'Trimsamsa', name_si: 'ත්‍රිංශාංශ (D30)', purpose_si: 'අපල, බාධා හා අභියෝග' },
  { code: 'D40', division: 40, name_en: 'Khavedamsa', name_si: 'ඛවේදාංශ (D40)', purpose_si: 'මව් පාර්ශ්වයේ ශුභාශුභ ඵල' },
  { code: 'D45', division: 45, name_en: 'Akshavedamsa', name_si: 'අක්ෂවේදාංශ (D45)', purpose_si: 'පිය පාර්ශ්වයේ ශුභාශුභ හා චරිතය' },
  { code: 'D60', division: 60, name_en: 'Shashtiamsa', name_si: 'ෂෂ්ට්‍යාංශ (D60)', purpose_si: 'පූර්ව කර්ම හා සියුම්ම විග්‍රහය' },
];

/**
 * Returns resulting Varga sign (1..12) and degree inside that sign (0..30)
 * using classical Brihat Parashara Hora Shastra (BPHS) rules.
 */
export function calculateVargaPosition(
  longitude: number,
  division: number
): { rashi: number; degree_in_rashi: number } {
  const lon = normalize360(longitude);
  const signIdx = Math.floor(lon / 30); // 0..11
  const sign = signIdx + 1; // 1..12
  const deg = lon % 30;
  const isOdd = sign % 2 === 1;
  const isMovable = [1, 4, 7, 10].includes(sign);
  const isFixed = [2, 5, 8, 11].includes(sign);

  const partSpan = 30 / division;
  const part = Math.min(division - 1, Math.floor(deg / partSpan)); // 0..division-1
  const fracDeg = ((deg % partSpan) / partSpan) * 30;

  let targetSignIdx = signIdx; // 0..11

  switch (division) {
    case 1: // D1 Rasi
      targetSignIdx = signIdx;
      break;

    case 2: // D2 Hora (Parashari: Sun=Leo(5), Moon=Cancer(4))
      if (isOdd) {
        targetSignIdx = deg < 15 ? 4 : 3; // 0-15 -> Leo(4), 15-30 -> Cancer(3)
      } else {
        targetSignIdx = deg < 15 ? 3 : 4; // 0-15 -> Cancer(3), 15-30 -> Leo(4)
      }
      break;

    case 3: // D3 Drekkana (1st, 5th, 9th from sign)
      targetSignIdx = (signIdx + part * 4) % 12;
      break;

    case 4: // D4 Chaturthamsa (1st, 4th, 7th, 10th from sign)
      targetSignIdx = (signIdx + part * 3) % 12;
      break;

    case 7: // D7 Saptamsa (odd: from same sign; even: from 7th sign)
      targetSignIdx = ((isOdd ? signIdx : signIdx + 6) + part) % 12;
      break;

    case 9: {
      // D9 Navamsa (Fire: Aries, Earth: Cap, Air: Libra, Water: Cancer)
      const element = signIdx % 4;
      const starts = [0, 9, 6, 3];
      targetSignIdx = (starts[element] + part) % 12;
      break;
    }

    case 10: // D10 Dasamsa (odd: from same sign; even: from 9th sign)
      targetSignIdx = ((isOdd ? signIdx : signIdx + 8) + part) % 12;
      break;

    case 12: // D12 Dwadasamsa (from same sign sequentially)
      targetSignIdx = (signIdx + part) % 12;
      break;

    case 16: // D16 Shodasamsa (Movable: Aries, Fixed: Leo, Dual: Sagittarius)
      targetSignIdx = ((isMovable ? 0 : isFixed ? 4 : 8) + part) % 12;
      break;

    case 20: // D20 Vimsamsa (Movable: Aries, Fixed: Sagittarius, Dual: Leo)
      targetSignIdx = ((isMovable ? 0 : isFixed ? 8 : 4) + part) % 12;
      break;

    case 24: // D24 Chaturvimsamsa (odd: Leo(4), even: Cancer(3))
      targetSignIdx = ((isOdd ? 4 : 3) + part) % 12;
      break;

    case 27: {
      // D27 Saptavimsamsa / Bhamsa (Fire: Aries, Earth: Cancer, Air: Libra, Water: Capricorn)
      const element = signIdx % 4;
      const starts = [0, 3, 6, 9];
      targetSignIdx = (starts[element] + part) % 12;
      break;
    }

    case 30: {
      // D30 Trimsamsa (Parashari unequal sectors)
      if (isOdd) {
        if (deg < 5) targetSignIdx = 0;       // Aries (Mars 5°)
        else if (deg < 10) targetSignIdx = 10; // Aquarius (Saturn 5°)
        else if (deg < 18) targetSignIdx = 8;  // Sagittarius (Jupiter 8°)
        else if (deg < 25) targetSignIdx = 2;  // Gemini (Mercury 7°)
        else targetSignIdx = 6;                // Libra (Venus 5°)
      } else {
        if (deg < 5) targetSignIdx = 1;        // Taurus (Venus 5°)
        else if (deg < 12) targetSignIdx = 5;  // Virgo (Mercury 7°)
        else if (deg < 20) targetSignIdx = 11; // Pisces (Jupiter 8°)
        else if (deg < 25) targetSignIdx = 9;  // Capricorn (Saturn 5°)
        else targetSignIdx = 7;                // Scorpio (Mars 5°)
      }
      break;
    }

    case 40: // D40 Khavedamsa (odd: Aries(0), even: Libra(6))
      targetSignIdx = ((isOdd ? 0 : 6) + part) % 12;
      break;

    case 45: // D45 Akshavedamsa (Movable: Aries(0), Fixed: Leo(4), Dual: Sagittarius(8))
      targetSignIdx = ((isMovable ? 0 : isFixed ? 4 : 8) + part) % 12;
      break;

    case 60: // D60 Shashtiamsa (from sign itself + part)
      targetSignIdx = (signIdx + part) % 12;
      break;

    default:
      targetSignIdx = (signIdx + part) % 12;
      break;
  }

  return {
    rashi: targetSignIdx + 1,
    degree_in_rashi: Number(fracDeg.toFixed(4)),
  };
}

/**
 * Generates all 16 Shodashavarga divisional charts from sidereal Lagna and planetary longitudes.
 */
export function calculateAllShodashavargas(
  lagnaLon: number,
  planetLongitudes: Record<string, number>
): Record<string, DivisionalChartData> {
  const result: Record<string, DivisionalChartData> = {};

  for (const meta of SHODASHAVARGA_META) {
    const lagnaPos = calculateVargaPosition(lagnaLon, meta.division);
    const chartPositions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>> = {};
    for (let r = 1; r <= 12; r++) chartPositions[r.toString()] = [];

    const planetsMap: Record<string, DivisionalPlanetEntry> = {};

    for (const [pName, pLon] of Object.entries(planetLongitudes)) {
      const pos = calculateVargaPosition(pLon, meta.division);
      const rIdx = pos.rashi - 1;
      const planetSi = PLANET_SI_MAP[pName] || pName;
      const shortSi = PLANET_SHORT_SI[pName] || pName[0];

      planetsMap[pName] = {
        planet: pName,
        planet_si: planetSi,
        short_si: shortSi,
        rashi: pos.rashi,
        rashi_name_si: RASHI_NAMES_SI[rIdx],
        rashi_name_en: RASHI_NAMES_EN[rIdx],
        degree_in_rashi: pos.degree_in_rashi,
      };

      chartPositions[pos.rashi.toString()].push({
        planet: pName,
        planet_si: planetSi,
        short_si: shortSi,
      });
    }

    result[meta.code] = {
      code: meta.code,
      division: meta.division,
      name_en: meta.name_en,
      name_si: meta.name_si,
      purpose_si: meta.purpose_si,
      lagna: {
        rashi: lagnaPos.rashi,
        rashi_name_si: RASHI_NAMES_SI[lagnaPos.rashi - 1],
        rashi_name_en: RASHI_NAMES_EN[lagnaPos.rashi - 1],
      },
      chart_positions: chartPositions,
      planets: planetsMap,
    };
  }

  return result;
}
