/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getNakshatraFromLongitude,
  PLANET_ORDER_VIMSHOTTARI,
  PLANET_YEARS,
  PLANET_SI_MAP,
} from '../astrology';
import type { DashaItem, AntardashaItem, PratyantarDashaItem } from '../../types/astrology';

// Standard Gregorian/solar year length used by Swiss Ephemeris / Jagannatha Hora Vimshottari default
export const VIMSHOTTARI_YEAR_DAYS = 365.2425;
const MS_PER_DAY = 24 * 3600 * 1000;

function formatUtcDate(ms: number): string {
  return new Date(ms).toISOString().split('T')[0];
}

export interface DashaCalculationResult {
  periods: DashaItem[];
  current_mahadasha?: string;
  current_antardasha?: string;
  current_pratyantardasha?: string;
  balance_years_at_birth: number;
  year_basis_days: number;
}

/**
 * Calculates full 120-year Vimshottari Maha Dasha, Antar Dasha, and Pratyantar Dasha
 * using UTC-only arithmetic so server/browser timezones never shift dates.
 *
 * Accepts exact `birthUtcDate` (preferred) or `birthDateStr` (YYYY-MM-DD).
 */
export function calculateFullVimshottariDasha(
  birthUtcOrDate: Date | string,
  moonSiderealLon: number,
  currentDate: Date = new Date(),
  yearBasisDays: number = VIMSHOTTARI_YEAR_DAYS
): DashaCalculationResult {
  const nak = getNakshatraFromLongitude(moonSiderealLon);

  let birthMs: number;
  if (birthUtcOrDate instanceof Date) {
    birthMs = birthUtcOrDate.getTime();
  } else if (birthUtcOrDate && birthUtcOrDate.includes('-')) {
    const [y, m, d] = birthUtcOrDate.split('-').map(Number);
    birthMs = Date.UTC(y || 1990, (m || 1) - 1, d || 1, 0, 0, 0);
  } else {
    birthMs = new Date(birthUtcOrDate).getTime();
  }

  if (!Number.isFinite(birthMs)) {
    return {
      periods: [],
      balance_years_at_birth: 0,
      year_basis_days: yearBasisDays,
    };
  }

  const nowMs = currentDate.getTime();
  const remainingFraction = 1 - nak.progress_in_nakshatra;
  const initialLord = nak.lord;
  const initialTotalYears = PLANET_YEARS[initialLord];
  const initialBalanceYears = initialTotalYears * remainingFraction;
  const startIndex = PLANET_ORDER_VIMSHOTTARI.indexOf(initialLord);

  const periods: DashaItem[] = [];
  let runningMs = birthMs;

  // Favorable/challenging are general natural indicators; individual chart lordship refines them in predictions
  const naturalBenefics = new Set(['Jupiter', 'Venus', 'Moon', 'Mercury']);
  const naturalMalefics = new Set(['Saturn', 'Mars', 'Rahu', 'Ketu']);

  let currentMahadasha: string | undefined;
  let currentAntardasha: string | undefined;
  let currentPratyantardasha: string | undefined;

  for (let i = 0; i < 9; i++) {
    const pIndex = (startIndex + i) % 9;
    const planetName = PLANET_ORDER_VIMSHOTTARI[pIndex];
    const totalYears = PLANET_YEARS[planetName];
    const isFirst = i === 0;
    const durationYears = isFirst ? initialBalanceYears : totalYears;
    const durationMs = durationYears * yearBasisDays * MS_PER_DAY;

    const mahaStartMs = runningMs;
    const mahaEndMs = mahaStartMs + durationMs;
    const isCurrent = nowMs >= mahaStartMs && nowMs < mahaEndMs;

    let progressPercent = 0;
    if (isCurrent && mahaEndMs > mahaStartMs) {
      progressPercent = Math.min(100, Math.max(0, Math.round(((nowMs - mahaStartMs) / (mahaEndMs - mahaStartMs)) * 100)));
      currentMahadasha = PLANET_SI_MAP[planetName];
    }

    let nature_si: 'ශුභ' | 'අශුභ' | 'මිශ්‍ර' = 'මිශ්‍ර';
    if (naturalBenefics.has(planetName)) nature_si = 'ශුභ';
    else if (naturalMalefics.has(planetName)) nature_si = 'අශුභ';

    // Antardasha (Bhukti): 9 sub-periods starting from the Mahadasha lord.
    // Note: For the first (birth-balance) Mahadasha, we compute theoretical full start so
    // the exact active sub-period at birth starts cleanly and aligns with classical software.
    const theoreticalMahaStartMs = isFirst
      ? mahaEndMs - totalYears * yearBasisDays * MS_PER_DAY
      : mahaStartMs;

    const antardashas: AntardashaItem[] = [];
    let subRunningMs = theoreticalMahaStartMs;

    for (let j = 0; j < 9; j++) {
      const subIdx = (pIndex + j) % 9;
      const subPlanet = PLANET_ORDER_VIMSHOTTARI[subIdx];
      const subYearsFull = (totalYears * PLANET_YEARS[subPlanet]) / 120;
      const subDurationMs = subYearsFull * yearBasisDays * MS_PER_DAY;
      const subStartMs = subRunningMs;
      const subEndMs = subStartMs + subDurationMs;
      subRunningMs = subEndMs;

      // Skip Antardashas that ended strictly before birth
      if (subEndMs <= birthMs) continue;

      const clippedSubStartMs = Math.max(subStartMs, birthMs);
      const isSubCurrent = nowMs >= clippedSubStartMs && nowMs < subEndMs;
      if (isCurrent && isSubCurrent) {
        currentAntardasha = PLANET_SI_MAP[subPlanet];
      }

      // Pratyantardashas (9 sub-sub-periods inside each Antardasha)
      const pratyantardashas: PratyantarDashaItem[] = [];
      let pratRunningMs = subStartMs;

      for (let k = 0; k < 9; k++) {
        const pratIdx = (subIdx + k) % 9;
        const pratPlanet = PLANET_ORDER_VIMSHOTTARI[pratIdx];
        const pratYearsFull = (subYearsFull * PLANET_YEARS[pratPlanet]) / 120;
        const pratDurationMs = pratYearsFull * yearBasisDays * MS_PER_DAY;
        const pratStartMs = pratRunningMs;
        const pratEndMs = pratStartMs + pratDurationMs;
        pratRunningMs = pratEndMs;

        if (pratEndMs <= birthMs) continue;

        const clippedPratStartMs = Math.max(pratStartMs, birthMs);
        const clippedDays = Math.max(1, Math.round((pratEndMs - clippedPratStartMs) / MS_PER_DAY));
        const isPratCurrent = nowMs >= clippedPratStartMs && nowMs < pratEndMs;
        if (isCurrent && isSubCurrent && isPratCurrent) {
          currentPratyantardasha = PLANET_SI_MAP[pratPlanet];
        }

        pratyantardashas.push({
          planet: pratPlanet,
          planet_si: PLANET_SI_MAP[pratPlanet],
          days: clippedDays,
          years: Number(((pratEndMs - clippedPratStartMs) / (yearBasisDays * MS_PER_DAY)).toFixed(3)),
          start_date: formatUtcDate(clippedPratStartMs),
          end_date: formatUtcDate(pratEndMs),
          is_current: isPratCurrent,
        });
      }

      antardashas.push({
        planet: subPlanet,
        planet_si: PLANET_SI_MAP[subPlanet],
        years: Number(((subEndMs - clippedSubStartMs) / (yearBasisDays * MS_PER_DAY)).toFixed(2)),
        start_date: formatUtcDate(clippedSubStartMs),
        end_date: formatUtcDate(subEndMs),
        is_current: isSubCurrent,
        pratyantardashas,
      });
    }

    periods.push({
      planet: planetName,
      planet_si: PLANET_SI_MAP[planetName],
      lord: planetName,
      lord_si: PLANET_SI_MAP[planetName],
      years: Number(durationYears.toFixed(2)),
      remaining_years: isFirst ? Number(initialBalanceYears.toFixed(2)) : totalYears,
      start_date: formatUtcDate(mahaStartMs),
      end_date: formatUtcDate(mahaEndMs),
      is_current: isCurrent,
      progress_percent: progressPercent,
      nature_si,
      antardashas,
    });

    runningMs = mahaEndMs;
  }

  return {
    periods,
    current_mahadasha: currentMahadasha,
    current_antardasha: currentAntardasha,
    current_pratyantardasha: currentPratyantardasha,
    balance_years_at_birth: Number(initialBalanceYears.toFixed(4)),
    year_basis_days: yearBasisDays,
  };
}
