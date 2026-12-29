/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ResolvedBirthUtc {
  utcDate: Date;
  tzOffsetHours: number;
  tzOffsetMinutes: number;
  ianaTimezone: string | null;
  isDstActive: boolean;
  wasAmbiguous: boolean;
  wasNonExistentGap: boolean;
  localIsoString: string;
  utcIsoString: string;
  timezoneLabel: string;
  historicalNote?: string;
}

const VALID_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const VALID_TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Validates calendar date including leap years.
 */
export function parseStrictDate(dateStr: string): { year: number; month: number; day: number } {
  const match = String(dateStr || '').trim().match(VALID_DATE_RE);
  if (!match) {
    throw new Error(`Invalid birth date format "${dateStr}". Expected YYYY-MM-DD.`);
  }
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (year < 1800 || year > 2200) {
    throw new Error(`Birth year ${year} is out of supported range (1800–2200).`);
  }
  if (month < 1 || month > 12) {
    throw new Error(`Invalid birth month ${month}.`);
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${dateStr}".`);
  }
  return { year, month, day };
}

/**
 * Validates 24-hour local birth time (HH:mm or HH:mm:ss).
 */
export function parseStrictTime(timeStr: string): { hour: number; minute: number; second: number } {
  const match = String(timeStr || '').trim().match(VALID_TIME_RE);
  if (!match) {
    throw new Error(`Invalid birth time format "${timeStr}". Expected HH:mm.`);
  }
  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const second = match[3] ? parseInt(match[3], 10) : 0;

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    throw new Error(`Invalid birth time value "${timeStr}".`);
  }
  return { hour, minute, second };
}

/**
 * Formats an offset in minutes (e.g. +330 -> "UTC+05:30").
 */
export function formatOffsetMinutes(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(Math.round(offsetMinutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Checks whether an IANA timezone string is supported by the current JS Intl runtime.
 */
export function isValidIanaTimezone(tz?: string): boolean {
  if (!tz || typeof tz !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts wall-clock date/time parts for a UTC instant in a given IANA timezone.
 */
function getZonedWallParts(
  utcMs: number,
  timeZone: string
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = dtf.formatToParts(new Date(utcMs));
  const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
  let hour = get('hour');
  if (hour === 24) hour = 0;
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour,
    minute: get('minute'),
    second: get('second'),
  };
}

/**
 * Returns the IANA timezone UTC offset in minutes at a specific UTC instant.
 * Positive east of Greenwich (e.g., Asia/Colombo -> +330).
 */
export function getIanaOffsetMinutesAtUtc(utcMs: number, timeZone: string): number {
  const wall = getZonedWallParts(utcMs, timeZone);
  const asIfUtcMs = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  // Truncate input ms to whole seconds to avoid sub-second rounding errors
  const roundedUtcMs = Math.floor(utcMs / 1000) * 1000;
  return Math.round((asIfUtcMs - roundedUtcMs) / 60000);
}

/**
 * Historical Sri Lanka timezone note (Asia/Colombo changed clocks in 1996 and 2006).
 */
function getSriLankaHistoricalNote(utcMs: number, ianaTz: string, offsetMinutes: number): string | undefined {
  if (ianaTz !== 'Asia/Colombo') return undefined;
  if (offsetMinutes === 390) {
    return 'ශ්‍රී ලංකා ඓතිහාසික වේලා වෙනස (1996 මැයි–ඔක්තෝබර්): UTC+06:30 ස්වයංක්‍රීයව යොදන ලදී.';
  }
  if (offsetMinutes === 360) {
    return 'ශ්‍රී ලංකා ඓතිහාසික වේලා වෙනස (1996–2006): UTC+06:00 ස්වයංක්‍රීයව යොදන ලදී.';
  }
  const year = new Date(utcMs).getUTCFullYear();
  if (year < 1906) {
    return `ශ්‍රී ලංකා ඓතිහාසික දේශීය වේලාව: ${formatOffsetMinutes(offsetMinutes)}.`;
  }
  return undefined;
}

/**
 * Converts a local birth wall-clock date/time in an IANA timezone to exact UTC,
 * accurately resolving historical timezone changes (e.g. Asia/Colombo 1996–2006),
 * DST spring-forward gaps, and DST fall-back ambiguities.
 *
 * Performs strictly ONE UTC conversion and never uses the host/server local timezone.
 */
export function resolveHistoricalBirthUtc(params: {
  birthDate: string;
  birthTime: string;
  ianaTimezone?: string;
  manualOffsetHours?: number;
  isDstOverride?: boolean;
  country?: string;
}): ResolvedBirthUtc {
  const { year, month, day } = parseStrictDate(params.birthDate);
  const { hour, minute, second } = parseStrictTime(params.birthTime);

  const localIsoString = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  const wallAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, 0);

  // Determine preferred IANA timezone
  const inferredIana =
    params.ianaTimezone && isValidIanaTimezone(params.ianaTimezone)
      ? params.ianaTimezone
      : (!params.country || params.country === 'Sri Lanka') && params.manualOffsetHours === undefined
      ? 'Asia/Colombo'
      : undefined;

  // Path 1: Authoritative IANA timezone resolution (only skipped when user explicitly overrides with manual offset + no IANA zone)
  if (inferredIana) {
    // Iterative fixed-point resolution handles transitions accurately
    const offsetGuessBefore = getIanaOffsetMinutesAtUtc(wallAsUtcMs - 14 * 3600 * 1000, inferredIana);
    const offsetGuessAfter = getIanaOffsetMinutesAtUtc(wallAsUtcMs + 14 * 3600 * 1000, inferredIana);

    const candidateBeforeUtc = wallAsUtcMs - offsetGuessBefore * 60000;
    const candidateAfterUtc = wallAsUtcMs - offsetGuessAfter * 60000;

    const validBefore = getIanaOffsetMinutesAtUtc(candidateBeforeUtc, inferredIana) === offsetGuessBefore;
    const validAfter = getIanaOffsetMinutesAtUtc(candidateAfterUtc, inferredIana) === offsetGuessAfter;

    let finalUtcMs: number;
    let finalOffsetMinutes: number;
    let wasAmbiguous = false;
    let wasNonExistentGap = false;

    if (validBefore && validAfter && candidateBeforeUtc !== candidateAfterUtc) {
      // Fall-back ambiguity (e.g., 01:30 AM happens twice): prefer earlier (DST) occurrence by convention,
      // unless caller explicitly passed isDstOverride === false
      wasAmbiguous = true;
      if (params.isDstOverride === false) {
        finalUtcMs = Math.max(candidateBeforeUtc, candidateAfterUtc);
        finalOffsetMinutes = Math.round((wallAsUtcMs - finalUtcMs) / 60000);
      } else {
        finalUtcMs = Math.min(candidateBeforeUtc, candidateAfterUtc);
        finalOffsetMinutes = Math.round((wallAsUtcMs - finalUtcMs) / 60000);
      }
    } else if (validBefore) {
      finalUtcMs = candidateBeforeUtc;
      finalOffsetMinutes = offsetGuessBefore;
    } else if (validAfter) {
      finalUtcMs = candidateAfterUtc;
      finalOffsetMinutes = offsetGuessAfter;
    } else {
      // Spring-forward nonexistent gap (e.g. 02:30 AM skipped): use the earlier offset before the jump
      wasNonExistentGap = true;
      finalOffsetMinutes = offsetGuessBefore;
      finalUtcMs = wallAsUtcMs - finalOffsetMinutes * 60000;
    }

    // Detect if DST is active relative to January/July standard baseline
    const janOffset = getIanaOffsetMinutesAtUtc(Date.UTC(year, 0, 15, 12, 0, 0), inferredIana);
    const julOffset = getIanaOffsetMinutesAtUtc(Date.UTC(year, 6, 15, 12, 0, 0), inferredIana);
    const stdOffset = Math.min(janOffset, julOffset);
    const isDstActive = janOffset !== julOffset && finalOffsetMinutes > stdOffset;

    const utcDate = new Date(finalUtcMs);
    const historicalNote = getSriLankaHistoricalNote(finalUtcMs, inferredIana, finalOffsetMinutes);
    const tzShort = formatOffsetMinutes(finalOffsetMinutes);
    const timezoneLabel = `${tzShort} (${inferredIana}${isDstActive ? ' - DST' : ''})`;

    return {
      utcDate,
      tzOffsetHours: finalOffsetMinutes / 60,
      tzOffsetMinutes: finalOffsetMinutes,
      ianaTimezone: inferredIana,
      isDstActive,
      wasAmbiguous,
      wasNonExistentGap,
      localIsoString,
      utcIsoString: utcDate.toISOString(),
      timezoneLabel,
      historicalNote,
    };
  }

  // Path 2: Manual fixed UTC offset fallback (used only for Custom Location without IANA timezone)
  const rawOffsetHours =
    typeof params.manualOffsetHours === 'number' && Number.isFinite(params.manualOffsetHours)
      ? Math.max(-14, Math.min(14, params.manualOffsetHours))
      : 5.5;
  const effectiveOffsetMinutes = Math.round(rawOffsetHours * 60);
  const utcDate = new Date(wallAsUtcMs - effectiveOffsetMinutes * 60000);

  return {
    utcDate,
    tzOffsetHours: effectiveOffsetMinutes / 60,
    tzOffsetMinutes: effectiveOffsetMinutes,
    ianaTimezone: null,
    isDstActive: Boolean(params.isDstOverride),
    wasAmbiguous: false,
    wasNonExistentGap: false,
    localIsoString,
    utcIsoString: utcDate.toISOString(),
    timezoneLabel: `${formatOffsetMinutes(effectiveOffsetMinutes)} (Manual Offset)`,
  };
}
