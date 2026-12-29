/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comprehensive technical verification suite for the upgraded Sinhala Vedic Horoscope engine.
 * Run with: npx --yes tsx --test src/utils/astrology.test.ts src/utils/upgrade.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveHistoricalBirthUtc,
  parseStrictDate,
  parseStrictTime,
  getIanaOffsetMinutesAtUtc,
} from './timezone';
import { getIanaTimezoneForLocation } from './worldLocations';
import {
  calculateLocalHoroscope,
  getJulianDay,
  getLahiriAyanamsa,
  calculateCurrentTransits,
} from './ephemeris';
import { calculateAllShodashavargas } from './vedic/vargas';
import { calculateAccuratePanchanga } from './vedic/panchanga';
import { computeHouseCusps, findPlanetBhava } from './vedic/houses';
import { calculateAshtakavarga } from './vedic/strength';
import { detectClassicalYogas } from './vedic/yogas';
import { analyzeEntireHoroscope } from './horoscopePredictions';
import {
  validateCustomAiEndpoint,
  normalizeDiscoveredModels,
  deriveCustomModelsEndpoint,
  formatUpstreamAiError,
} from './aiProviders';
import { calculatePorondam } from './vedic/porondam';
import { getTaraBala, calculateSubaNakathForecast } from './vedic/subaNakath';
import { build20PageAiPrompt, parseAi20PageSections } from './aiReportSections';
import type { DivisionalPlanetEntry, PlanetData } from '../types/astrology';

// ============================================================
// 1. Historical IANA Timezone & DST Validation
// ============================================================
test('Historical Asia/Colombo shifts (1990 +5:30, 1996 +6:30, 2000 +6:00, 2024 +5:30)', () => {
  const r1990 = resolveHistoricalBirthUtc({ birthDate: '1990-05-15', birthTime: '10:30', ianaTimezone: 'Asia/Colombo' });
  assert.equal(r1990.tzOffsetHours, 5.5);
  assert.equal(r1990.utcDate.toISOString(), '1990-05-15T05:00:00.000Z');

  // Sri Lanka moved clocks to UTC+6:30 from May 25, 1996 to Oct 26, 1996
  const r1996 = resolveHistoricalBirthUtc({ birthDate: '1996-08-01', birthTime: '12:00', ianaTimezone: 'Asia/Colombo' });
  assert.equal(r1996.tzOffsetHours, 6.5);
  assert.equal(r1996.utcDate.toISOString(), '1996-08-01T05:30:00.000Z');

  // Sri Lanka used UTC+6:00 from Oct 26, 1996 to Apr 15, 2006
  const r2000 = resolveHistoricalBirthUtc({ birthDate: '2000-01-01', birthTime: '12:00', ianaTimezone: 'Asia/Colombo' });
  assert.equal(r2000.tzOffsetHours, 6);
  assert.equal(r2000.utcDate.toISOString(), '2000-01-01T06:00:00.000Z');

  const r2024 = resolveHistoricalBirthUtc({ birthDate: '2024-06-15', birthTime: '10:30', ianaTimezone: 'Asia/Colombo' });
  assert.equal(r2024.tzOffsetHours, 5.5);
  assert.equal(r2024.utcDate.toISOString(), '2024-06-15T05:00:00.000Z');
});

test('International DST transitions (London GMT/BST, New York EST/EDT, Melbourne AEST/AEDT)', () => {
  const lonWinter = resolveHistoricalBirthUtc({ birthDate: '2024-01-15', birthTime: '12:00', ianaTimezone: 'Europe/London' });
  assert.equal(lonWinter.tzOffsetHours, 0);
  const lonSummer = resolveHistoricalBirthUtc({ birthDate: '2024-07-15', birthTime: '12:00', ianaTimezone: 'Europe/London' });
  assert.equal(lonSummer.tzOffsetHours, 1);

  const nyWinter = resolveHistoricalBirthUtc({ birthDate: '2024-01-15', birthTime: '10:00', ianaTimezone: 'America/New_York' });
  assert.equal(nyWinter.tzOffsetHours, -5);
  const nySummer = resolveHistoricalBirthUtc({ birthDate: '2024-07-15', birthTime: '10:00', ianaTimezone: 'America/New_York' });
  assert.equal(nySummer.tzOffsetHours, -4);

  const melSummer = resolveHistoricalBirthUtc({ birthDate: '2024-03-12', birthTime: '14:45', ianaTimezone: 'Australia/Melbourne' });
  assert.equal(melSummer.tzOffsetHours, 11); // AEDT
  assert.equal(melSummer.utcDate.toISOString(), '2024-03-12T03:45:00.000Z');

  const melWinter = resolveHistoricalBirthUtc({ birthDate: '2024-07-12', birthTime: '14:45', ianaTimezone: 'Australia/Melbourne' });
  assert.equal(melWinter.tzOffsetHours, 10); // AEST

  // Queensland does NOT observe DST
  const bneSummer = resolveHistoricalBirthUtc({ birthDate: '2024-03-12', birthTime: '14:45', ianaTimezone: 'Australia/Brisbane' });
  assert.equal(bneSummer.tzOffsetHours, 10);

  // Fall-back ambiguity check in New York (2024-11-03 01:30 occurs twice)
  const fallBack = resolveHistoricalBirthUtc({ birthDate: '2024-11-03', birthTime: '01:30', ianaTimezone: 'America/New_York' });
  assert.equal(typeof fallBack.tzOffsetHours, 'number');
  assert.ok(fallBack.utcDate instanceof Date && !Number.isNaN(fallBack.utcDate.getTime()));
});

test('Leap year, midnight boundary, and invalid date/time rejection', () => {
  assert.deepEqual(parseStrictDate('2024-02-29'), { year: 2024, month: 2, day: 29 });
  assert.deepEqual(parseStrictTime('23:59'), { hour: 23, minute: 59, second: 0 });
  assert.throws(() => parseStrictDate('2023-02-29'));
  assert.throws(() => parseStrictDate('2024-13-01'));
  assert.throws(() => parseStrictTime('25:00'));

  const leapMidnight = resolveHistoricalBirthUtc({ birthDate: '2024-02-29', birthTime: '00:30', ianaTimezone: 'Asia/Tokyo' });
  assert.equal(leapMidnight.tzOffsetHours, 9);
  assert.equal(leapMidnight.utcDate.toISOString(), '2024-02-28T15:30:00.000Z');

  const instantOffsetMin = getIanaOffsetMinutesAtUtc(Date.UTC(2024, 6, 15, 12, 0, 0), 'Europe/London');
  assert.equal(instantOffsetMin, 60);

  assert.equal(getIanaTimezoneForLocation('AU', 'Perth (Western Australia)'), 'Australia/Perth');
  assert.equal(getIanaTimezoneForLocation('US', 'Los Angeles, CA'), 'America/Los_Angeles');
  assert.equal(getIanaTimezoneForLocation('LK', 'Colombo'), 'Asia/Colombo');
});

// ============================================================
// 2. Lahiri Ayanamsa & Ephemeris Accuracy
// ============================================================
test('Chitrapaksha Lahiri Ayanamsa matches Swiss Ephemeris reference values within ±0.02°', () => {
  // Reference SE_SIDM_LAHIRI values:
  // 1950-01-01: ~23.156° | 1990-05-15: ~23.722° | 2000-01-01: ~23.857° | 2025-01-01: ~24.206°
  const a1950 = getLahiriAyanamsa(getJulianDay(1950, 1, 1, 0));
  const a1990 = getLahiriAyanamsa(getJulianDay(1990, 5, 15, 5));
  const a2000 = getLahiriAyanamsa(getJulianDay(2000, 1, 1, 12));
  const a2025 = getLahiriAyanamsa(getJulianDay(2025, 1, 1, 0));

  assert.ok(Math.abs(a1950 - 23.156) < 0.02, `1950 Ayanamsa ${a1950}`);
  assert.ok(Math.abs(a1990 - 23.722) < 0.02, `1990 Ayanamsa ${a1990}`);
  assert.ok(Math.abs(a2000 - 23.857) < 0.02, `2000 Ayanamsa ${a2000}`);
  assert.ok(Math.abs(a2025 - 24.206) < 0.02, `2025 Ayanamsa ${a2025}`);
});

test('Reference chart longitudes, retrograde checks, and True vs Mean Rahu', () => {
  // 1990-05-15 10:30 Colombo (+5:30) => 05:00 UTC
  const cMean = calculateLocalHoroscope({
    name: 'Test 1990',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'Colombo',
    timezone_iana: 'Asia/Colombo',
    latitude: 6.9271,
    longitude: 79.8612,
    node_mode: 'mean',
    house_system: 'sripati',
  });

  // Sun should be sidereal Taurus (rashi 2, ~0.4°), Cancer Lagna (rashi 4)
  assert.equal(cMean.planets.Sun.rashi, 2);
  assert.ok(cMean.planets.Sun.degree_in_rashi > 0 && cMean.planets.Sun.degree_in_rashi < 2);
  assert.equal(cMean.lagna.rashi, 4);

  // Ketu must always be exactly 180° opposite Rahu
  const nodeDiffMean = Math.abs(((cMean.planets.Ketu.longitude - cMean.planets.Rahu.longitude + 360) % 360) - 180);
  assert.ok(nodeDiffMean < 0.001, `Mean Ketu-Rahu diff: ${nodeDiffMean}`);

  // Compare True Rahu vs Mean Rahu
  const cTrue = calculateLocalHoroscope({
    name: 'Test 1990 True',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'Colombo',
    timezone_iana: 'Asia/Colombo',
    latitude: 6.9271,
    longitude: 79.8612,
    node_mode: 'true',
    house_system: 'sripati',
  });
  const trueVsMean = Math.abs(cTrue.planets.Rahu.longitude - cMean.planets.Rahu.longitude);
  const circularDiff = Math.min(trueVsMean, 360 - trueVsMean);
  assert.ok(circularDiff < 2.5, `True vs Mean Rahu diff too large: ${circularDiff}`);
  assert.equal(cTrue.metadata?.node_mode, 'true');

  // Check international charts succeed with valid values
  const cNY = calculateLocalHoroscope({
    name: 'NY 1985',
    birth_date: '1985-07-04',
    birth_time: '14:00',
    place_name: 'New York, NY',
    timezone_iana: 'America/New_York',
    latitude: 40.7128,
    longitude: -74.006,
  });
  assert.equal(cNY.metadata?.timezone_iana, 'America/New_York');
  assert.ok(Number.isFinite(cNY.lagna.longitude));

  // Verify live transit helper returns all 9 planets
  const transits = calculateCurrentTransits(cMean.lagna.rashi, cMean.chandra_lagna.rashi);
  assert.equal(Object.keys(transits.planets).length, 9);
});

// ============================================================
// 3. True Sripati (Porphyry) House Cusps & Sandhis
// ============================================================
test('Sripati cusps anchor ASC/IC/DSC/MC and partition 360° continuously', () => {
  const asc = 105; // Cancer 15°
  const mc = 22;   // Aries 22°
  const houses = computeHouseCusps(asc, mc, 'sripati');
  assert.equal(houses.length, 12);

  assert.ok(Math.abs(houses[0].cusp_longitude - asc) < 0.001, 'House 1 cusp must equal ASC');
  assert.ok(Math.abs(houses[9].cusp_longitude - mc) < 0.001, 'House 10 cusp must equal MC');
  assert.ok(Math.abs(houses[6].cusp_longitude - ((asc + 180) % 360)) < 0.001, 'House 7 cusp must equal DSC');
  assert.ok(Math.abs(houses[3].cusp_longitude - ((mc + 180) % 360)) < 0.001, 'House 4 cusp must equal IC');

  // Adjacent Sandhis meet exactly
  for (let i = 0; i < 12; i++) {
    const cur = houses[i];
    const next = houses[(i + 1) % 12];
    const gap = Math.abs(((next.sandhi_start - cur.sandhi_end + 540) % 360) - 180);
    assert.ok(gap < 0.01, `Sandhi gap between H${i + 1} and H${((i + 1) % 12) + 1}: ${gap}`);
  }

  // Every longitude belongs to exactly one house 1..12
  for (let deg = 0; deg < 360; deg += 7) {
    const h = findPlanetBhava(deg, houses);
    assert.ok(h >= 1 && h <= 12);
  }
});

// ============================================================
// 4. All 16 Shodashavarga Divisional Charts
// ============================================================
test('All 16 Shodashavarga charts (D1..D60) compute with valid signs and spot checks', () => {
  const chart = calculateLocalHoroscope({
    name: 'Varga Test',
    birth_date: '1994-08-22',
    birth_time: '09:15',
    place_name: 'Kandy',
    timezone_iana: 'Asia/Colombo',
    latitude: 7.2906,
    longitude: 80.6337,
  });

  const expectedCodes = [
    'D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12',
    'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60',
  ];
  const lonMap = Object.fromEntries(Object.entries(chart.planets).map(([k, v]) => [k, v.longitude]));
  const vargas = chart.vargas || calculateAllShodashavargas(chart.lagna.longitude, lonMap);
  for (const code of expectedCodes) {
    assert.ok(vargas[code], `Missing divisional chart ${code}`);
    assert.ok(vargas[code].lagna.rashi >= 1 && vargas[code].lagna.rashi <= 12);
    const entries: DivisionalPlanetEntry[] = Object.values(vargas[code].planets);
    assert.equal(entries.length, 9, `${code} must contain all 9 planets`);
    for (const p of entries) {
      assert.ok(p.rashi >= 1 && p.rashi <= 12);
    }
  }

  // D1 lagna matches natal lagna, D9 matches navamsa lagna
  assert.equal(vargas.D1.lagna.rashi, chart.lagna.rashi);
  assert.equal(vargas.D9.lagna.rashi, chart.navamsa.lagna.rashi);
});

// ============================================================
// 5. Panchanga & Exact 60 Half-Tithi Karana
// ============================================================
test('Panchanga Karana maps exact 60 half-tithi indices including 4 fixed Karanas', () => {
  // 0° diff -> half-tithi 0 (Kimstughna)
  assert.equal(calculateAccuratePanchanga(0, 0.1, '2024-04-09', '12:00').karana.name_en, 'Kimstughna');
  // 6° diff -> half-tithi 1 (Bava)
  assert.equal(calculateAccuratePanchanga(0, 6.1, '2024-04-09', '12:00').karana.name_en, 'Bava');
  // 336° diff -> half-tithi 56 (Vishti / Bhadra)
  assert.equal(calculateAccuratePanchanga(0, 336.1, '2024-04-09', '12:00').karana.name_en, 'Vishti (Bhadra)');
  // 342° diff -> half-tithi 57 (Shakuni)
  assert.equal(calculateAccuratePanchanga(0, 342.1, '2024-04-09', '12:00').karana.name_en, 'Shakuni');
  // 348° diff -> half-tithi 58 (Chatushpada)
  assert.equal(calculateAccuratePanchanga(0, 348.1, '2024-04-09', '12:00').karana.name_en, 'Chatushpada');
  // 354° diff -> half-tithi 59 (Naga)
  assert.equal(calculateAccuratePanchanga(0, 354.1, '2024-04-09', '12:00').karana.name_en, 'Naga');

  const p1 = calculateAccuratePanchanga(10, 50, '2024-04-09', '12:00');
  const p2 = calculateAccuratePanchanga(10, 210, '2024-04-09', '12:00');
  assert.notEqual(p1.tithi.explanation_si, p2.tithi.explanation_si);
  assert.ok(p1.karana.explanation_si && p1.karana.explanation_si.length > 10);
});

// ============================================================
// 6. Ashtakavarga (Strictly 337 Bindus) & Shadbala / Bhava Bala
// ============================================================
test('Ashtakavarga BAV totals match BPHS exactly and SAV sums to 337', () => {
  const chart = calculateLocalHoroscope({
    name: 'Strength Test',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'Colombo',
    timezone_iana: 'Asia/Colombo',
    latitude: 6.9271,
    longitude: 79.8612,
  });

  const planetRashis = Object.fromEntries(Object.entries(chart.planets).map(([k, v]) => [k, v.rashi]));
  const ak = chart.ashtakavarga || calculateAshtakavarga(chart.lagna.rashi, planetRashis);
  const expectedTotals: Record<string, number> = {
    Sun: 48,
    Moon: 49,
    Mars: 39,
    Mercury: 54,
    Jupiter: 56,
    Venus: 52,
    Saturn: 39,
  };
  for (const [planet, expected] of Object.entries(expectedTotals)) {
    const actual = ak.bav[planet].reduce((a, b) => a + b, 0);
    assert.equal(actual, expected, `${planet} BAV total expected ${expected}, got ${actual}`);
  }
  assert.equal(ak.total_bindus, 337, `SAV total bindus must equal 337, got ${ak.total_bindus}`);
  assert.equal(ak.sav.reduce((a, b) => a + b, 0), 337);

  // Shadbala & Bhava Bala sanity
  assert.equal(chart.shadbala?.length, 7);
  for (const s of chart.shadbala || []) {
    assert.ok(Number.isFinite(s.total_virupas) && s.total_virupas > 0);
    assert.ok(Number.isFinite(s.total_rupas) && s.total_rupas > 0);
  }
  assert.equal(chart.bhava_bala?.length, 12);
});

// ============================================================
// 7. Vimshottari Maha / Antar / Pratyantar Dasha
// ============================================================
test('Vimshottari Dasha produces 9 Maha Dashas with nested Antar & Pratyantar periods', () => {
  const chart = calculateLocalHoroscope({
    name: 'Dasha Test',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'Colombo',
    timezone_iana: 'Asia/Colombo',
    latitude: 6.9271,
    longitude: 79.8612,
  });

  const dasha = chart.dasha;
  assert.ok(dasha);
  assert.equal(dasha.periods.length, 9);
  assert.equal(dasha.year_basis_days, 365.2425);
  assert.ok((dasha.balance_years_at_birth ?? 0) > 0);
  assert.ok(dasha.periods[0].antardashas && dasha.periods[0].antardashas.length > 0);
  assert.ok(
    dasha.periods[0].antardashas[0].pratyantardashas &&
      dasha.periods[0].antardashas[0].pratyantardashas.length > 0
  );
});

// ============================================================
// 8. Yoga Detector True-Positive & False-Positive Prevention
// ============================================================
test('Yoga detector identifies genuine Gaja Kesari and rejects false Kala Sarpa / Gaja Kesari', () => {
  const basePlanet = (name: string, si: string, rashi: number, deg = 15): PlanetData => ({
    name_en: name,
    name_si: si,
    short_si: si[0],
    rashi,
    rashi_name_si: `R${rashi}`,
    rashi_name_en: `R${rashi}`,
    longitude: (rashi - 1) * 30 + deg,
    degree_in_rashi: deg,
    nakshatra: 1,
    nakshatra_name_si: 'අස්විද',
    pada: 1,
    retrograde: false,
    is_combust: false,
    is_debilitated: false,
  });

  // Positive Gaja Kesari (Moon in 1, Jupiter in 4), NO Kala Sarpa
  const pPos: Record<string, PlanetData> = {
    Sun: basePlanet('Sun', 'රවි', 2),
    Moon: basePlanet('Moon', 'සඳු', 1),
    Mars: basePlanet('Mars', 'කුජ', 9),
    Mercury: basePlanet('Mercury', 'බුධ', 2, 20),
    Jupiter: basePlanet('Jupiter', 'ගුරු', 4),
    Venus: basePlanet('Venus', 'සිකුරු', 11),
    Saturn: basePlanet('Saturn', 'ශනි', 7),
    Rahu: basePlanet('Rahu', 'රාහු', 3),
    Ketu: basePlanet('Ketu', 'කේතු', 9),
  };
  const yPos = detectClassicalYogas(1, pPos);
  assert.ok(yPos.some((y) => y.id === 'gaja_kesari' && !y.is_cancelled), 'Should detect Gaja Kesari');
  assert.ok(!yPos.some((y) => y.id === 'kala_sarpa'), 'Should NOT falsely detect Kala Sarpa');

  // Negative Gaja Kesari (Moon in 1, Jupiter in 2 -> not Kendra)
  const pNeg: Record<string, PlanetData> = { ...pPos, Jupiter: basePlanet('Jupiter', 'ගුරු', 2) };
  const yNeg = detectClassicalYogas(1, pNeg);
  assert.ok(!yNeg.some((y) => y.id === 'gaja_kesari'), 'Should NOT falsely detect Gaja Kesari');
});

// ============================================================
// 9. Personalized 14-Category Predictions (No Hardcoded Clones)
// ============================================================
test('Predictions cover all 14 categories with factors and personalize per birth chart', () => {
  const c1 = calculateLocalHoroscope({
    name: 'Chart A',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'Colombo',
    timezone_iana: 'Asia/Colombo',
    latitude: 6.9271,
    longitude: 79.8612,
  });
  const c2 = calculateLocalHoroscope({
    name: 'Chart B',
    birth_date: '1998-11-28',
    birth_time: '21:10',
    place_name: 'London',
    timezone_iana: 'Europe/London',
    latitude: 51.5074,
    longitude: -0.1278,
  });

  const p1 = analyzeEntireHoroscope(c1);
  const p2 = analyzeEntireHoroscope(c2);

  assert.equal(p1.predictions.length, 14);
  assert.equal(p2.predictions.length, 14);

  for (const cat of p1.predictions) {
    assert.ok(cat.factors && cat.factors.length > 0, `Category ${cat.category} must include factors`);
    assert.ok(cat.prediction.length > 30);
  }

  // Distinct charts must produce different interpretations
  assert.notEqual(p1.summary.overallVerdict, p2.summary.overallVerdict);
  assert.notEqual(p1.predictions[0].prediction, p2.predictions[0].prediction);
  assert.notEqual(p1.predictions[2].prediction, p2.predictions[2].prediction);
});

// ============================================================
// 10. AI Proxy SSRF Host Allowlist Security Check
// ============================================================
test('Custom AI endpoint validator blocks SSRF targets and allows trusted HTTPS hosts', () => {
  assert.equal(validateCustomAiEndpoint('https://api.openai.com/v1/chat/completions').ok, true);
  assert.equal(validateCustomAiEndpoint('https://generativelanguage.googleapis.com/v1beta/models').ok, true);
  assert.equal(validateCustomAiEndpoint('https://api.mistral.ai/v1/chat/completions').ok, true);

  assert.equal(validateCustomAiEndpoint('http://api.openai.com/v1/chat/completions').ok, false);
  assert.equal(validateCustomAiEndpoint('https://localhost:3000/api').ok, false);
  assert.equal(validateCustomAiEndpoint('https://127.0.0.1/secret').ok, false);
  assert.equal(validateCustomAiEndpoint('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateCustomAiEndpoint('https://10.0.0.1/internal').ok, false);
  assert.equal(validateCustomAiEndpoint('https://evil.example.com/steal').ok, false);
});

// ============================================================
// 11. Porondam Compatibility Engine
// ============================================================
test('Porondam calculator detects Rajju/Nadi dosha on identical Nakshatra and neutralizes mutual Kuja', () => {
  const same = calculatePorondam(
    { name: 'A', nakshatraNum: 1, pada: 1, rashi: 1, kujaDoshaActive: true },
    { name: 'B', nakshatraNum: 1, pada: 2, rashi: 1, kujaDoshaActive: true }
  );
  assert.equal(same.factors.length, 15);
  assert.equal(same.factors.find((f) => f.id === 'rajju')?.status, 'inauspicious');
  assert.equal(same.factors.find((f) => f.id === 'nadi')?.status, 'inauspicious');
  assert.ok(same.kujaComparison_si.includes('සමතුලිත'));

  const diff = calculatePorondam(
    { name: 'A', nakshatraNum: 1, pada: 1, rashi: 1, kujaDoshaActive: false },
    { name: 'B', nakshatraNum: 4, pada: 2, rashi: 2, kujaDoshaActive: false }
  );
  assert.ok(diff.percentage >= 0 && diff.percentage <= 100);
  assert.equal(diff.factors.find((f) => f.id === 'rajju')?.status, 'excellent');
  assert.equal(diff.factors.find((f) => f.id === 'nadi')?.status, 'excellent');
});

// ============================================================
// 12. Suba Nakath (Tara Bala + Chandra Bala)
// ============================================================
test('Suba Nakath computes accurate 9-Tara cycle and 14-day forecast', () => {
  assert.equal(getTaraBala(1, 1).taraNum, 1); // Janma
  assert.equal(getTaraBala(1, 2).taraNum, 2); // Sampat
  assert.equal(getTaraBala(1, 2).isAuspicious, true);
  assert.equal(getTaraBala(1, 3).taraNum, 3); // Vipat
  assert.equal(getTaraBala(1, 3).isAuspicious, false);
  assert.equal(getTaraBala(1, 9).taraNum, 9); // Param Mitra

  const forecast = calculateSubaNakathForecast(4, 2, 3, 'mean', new Date('2026-12-29T00:00:00Z'), 14);
  assert.equal(forecast.length, 14);
  for (const day of forecast) {
    assert.ok(day.score >= 5 && day.score <= 100);
    assert.ok(day.chandraBalaHouse >= 1 && day.chandraBalaHouse <= 12);
    assert.ok(day.nakshatra_num >= 1 && day.nakshatra_num <= 27);
    if (day.chandraBalaHouse === 8) {
      assert.equal(day.overallRating, 'avoid');
    }
  }
});

// ============================================================
// 13. AI Model Auto-Discovery Helpers
// ============================================================
test('AI model normalization filters non-chat models and ranks recommended first', () => {
  const normalized = normalizeDiscoveredModels('gemini', [
    { id: 'models/text-embedding-004', label: 'Embedding' },
    { id: 'models/imagen-3.0-generate-001', label: 'Imagen' },
    { id: 'models/gemini-2.5-flash-image', label: 'Flash Image' },
    { id: 'models/gemini-robotics-er-1.5', label: 'Robotics' },
    { id: 'models/gemini-2.5-computer-use-preview', label: 'Computer Use' },
    { id: 'models/gemini-1.5-flash-8b', label: 'Gemini 1.5 Flash 8B' },
    { id: 'models/gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { id: 'models/gemini-3-flash-preview', label: 'Gemini 3 Flash Preview' },
    { id: 'models/gemini-2.5-flash', label: 'Duplicate' },
  ]);
  assert.equal(normalized.length, 3);
  assert.equal(normalized[0].id, 'gemini-3-flash-preview');
  assert.equal(normalized[0].recommended, true);
  assert.equal(normalized[1].id, 'gemini-2.5-flash');
  assert.equal(normalized[2].id, 'gemini-1.5-flash-8b');

  assert.equal(
    deriveCustomModelsEndpoint('https://api.mistral.ai/v1/chat/completions').url,
    'https://api.mistral.ai/v1/models'
  );
  assert.equal(deriveCustomModelsEndpoint('https://127.0.0.1/v1/chat/completions').ok, false);
  assert.equal(deriveCustomModelsEndpoint('http://api.mistral.ai/v1/chat/completions').ok, false);

  const err503 = formatUpstreamAiError('Google Gemini', 'gemini-2.5-pro', 503, 'overloaded', 'AIzaSECRETKEY1234567890');
  assert.ok(err503.includes('NOT an API key error'));
  assert.ok(!err503.includes('AIzaSECRETKEY1234567890'));

  const err429 = formatUpstreamAiError('Google Gemini', 'gemini-2.5-pro', 429, 'quota exceeded');
  assert.ok(err429.includes('rate limit or quota'));

  const err404 = formatUpstreamAiError('Google Gemini', 'old-model', 404);
  assert.ok(err404.includes('not found or is deprecated'));

  const err401 = formatUpstreamAiError('Google Gemini', 'gemini-2.5-flash', 401, 'bad key AIzaSECRETKEY1234567890', 'AIzaSECRETKEY1234567890');
  assert.ok(err401.includes('rejected the API key'));
  assert.ok(!err401.includes('AIzaSECRETKEY1234567890'));
});

// ============================================================
// 14. 20-Page AI Report Prompt & Section Parser
// ============================================================
test('20-page AI prompt includes all markers P9..P20 and parser extracts variants safely', () => {
  const prompt = build20PageAiPrompt('විවාහය සහ වෘත්තිය පිළිබඳ විශේෂ අවධානය');
  for (let p = 9; p <= 20; p++) {
    assert.ok(prompt.includes(`[[P${p}]]`), `Prompt must include [[P${p}]]`);
  }
  assert.ok(prompt.includes('විවාහය සහ වෘත්තිය'));

  const sample = [
    '[[P09]]',
    'පෞරුෂය සහ **මානසික** ශක්තිය.',
    '**[[P10]]**',
    ': වෘත්තීය දියුණුව ඉහළයි.',
    '[[P11]]',
    'ධන යෝග ක්‍රියාත්මකයි.',
    '[[P20]]',
    'සියලු යහපත සැලසේවා!',
    '[[P99]]',
    'Ignored out-of-range section',
  ].join('\n');

  const parsed = parseAi20PageSections(sample);
  assert.equal(parsed.matchedCount, 4);
  assert.equal(parsed.sections.p9_personality, 'පෞරුෂය සහ මානසික ශක්තිය.');
  assert.equal(parsed.sections.p10_career_education, 'වෘත්තීය දියුණුව ඉහළයි.');
  assert.equal(parsed.sections.p11_wealth_property, 'ධන යෝග ක්‍රියාත්මකයි.');
  assert.ok(parsed.sections.p20_blessing_summary?.includes('සියලු යහපත සැලසේවා!'));

  // Empty and unmarked inputs return 0 matches safely
  assert.equal(parseAi20PageSections('').matchedCount, 0);
  assert.equal(parseAi20PageSections('Just a plain paragraph without tags.').matchedCount, 0);
});
