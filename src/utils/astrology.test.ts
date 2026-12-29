/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalize360,
  getRashiFromLongitude,
  getNakshatraFromLongitude,
  getNavamsaRashi,
  calculateVimshottariDasha,
  formatDMS,
} from './astrology';

test('normalize360 normalizes angles properly', () => {
  assert.equal(normalize360(370), 10);
  assert.equal(normalize360(-30), 330);
  assert.equal(normalize360(0), 0);
  assert.equal(normalize360(360), 0);
});

test('getRashiFromLongitude identifies signs correctly', () => {
  // 14.3 degrees -> Aries (මේෂ)
  const aries = getRashiFromLongitude(14.32);
  assert.equal(aries.rashi, 1);
  assert.equal(aries.rashi_name_si, 'මේෂ');
  assert.equal(aries.rashi_name_en, 'Aries');

  // 94.3 degrees -> Cancer (කටක)
  const cancer = getRashiFromLongitude(94.32);
  assert.equal(cancer.rashi, 4);
  assert.equal(cancer.rashi_name_si, 'කටක');

  // 269.8 degrees -> Sagittarius (ධනු)
  const sag = getRashiFromLongitude(269.84);
  assert.equal(sag.rashi, 9);
  assert.equal(sag.rashi_name_si, 'ධනු');
});

test('getNakshatraFromLongitude computes accurate nakshatra and pada', () => {
  // Pushya (8) in Cancer: 93° 20' to 106° 40' -> 94.32 is Pushya Pada 1
  const pushya = getNakshatraFromLongitude(94.32);
  assert.equal(pushya.nakshatra, 8);
  assert.equal(pushya.nakshatra_name_si, 'පුෂ');
  assert.equal(pushya.lord, 'Saturn');
  assert.equal(pushya.lord_si, 'ශනි');
  assert.equal(pushya.pada, 1);

  // Uttara Ashadha (21) at 269.84 degrees
  const uttrasala = getNakshatraFromLongitude(269.84);
  assert.equal(uttrasala.nakshatra, 21);
  assert.equal(uttrasala.nakshatra_name_si, 'උත්‍රසල');
  assert.equal(uttrasala.lord, 'Sun');
  assert.equal(uttrasala.lord_si, 'සූර්ය');
});

test('getNavamsaRashi calculates Vedic D9 sign correctly', () => {
  // Fire sign (e.g. Leo / rashi 5): 14 degrees in sign -> Pada 5 -> Leo (5)
  const leo = getNavamsaRashi(5, 14.5);
  // (30/9) = 3.333 deg per navamsa. 14.5 / 3.333 = index 4 (0-based)
  // Leo is fire -> starts at 1 (Aries). 1 + 4 = 5 (Leo)
  assert.equal(leo.navamsa_rashi, 5);
  assert.equal(leo.navamsa_name_si, 'සිංහ');

  // Earth sign (Taurus / rashi 2) at 0.39 deg: index 0 -> starts at Capricorn (10)
  const taurusNav = getNavamsaRashi(2, 0.39);
  assert.equal(taurusNav.navamsa_rashi, 10);
  assert.equal(taurusNav.navamsa_name_si, 'මකර');
});

test('calculateVimshottariDasha generates 9 cycle periods', () => {
  // Moon at 269.84 (Uttara Ashadha, Sun lord) on 1990-05-15
  const dasha = calculateVimshottariDasha('1990-05-15', 269.84, new Date('2026-10-26'));
  assert.equal(dasha.length, 9);
  assert.equal(dasha[0].planet, 'Sun');
  assert.equal(dasha[0].planet_si, 'සූර්ය');
  assert.equal(dasha[1].planet, 'Moon');
  assert.equal(dasha[2].planet, 'Mars');
  assert.equal(dasha[3].planet, 'Rahu');

  // Currently in Rahu dasha for 1990 birth
  const currentPeriod = dasha.find(p => p.is_current);
  assert.ok(currentPeriod);
  assert.equal(currentPeriod?.planet, 'Rahu');
});

test('formatDMS formats coordinates nicely', () => {
  assert.equal(formatDMS(24.25), "24° 15'");
  assert.equal(formatDMS(0.5), "0° 30'");
});

test('calculateLocalHoroscope generates complete Sinhala birth chart', async () => {
  const { calculateLocalHoroscope } = await import('./ephemeris');
  const result = calculateLocalHoroscope({
    name: 'නිමල් පෙරේරා',
    birth_date: '1990-05-15',
    birth_time: '10:30',
    place_name: 'කොළඹ',
    latitude: 6.9271,
    longitude: 79.8612,
    kendara_mode: 'traditional',
  });

  assert.ok(result.lagna);
  assert.ok(result.lagna.rashi_name_si);
  assert.ok(result.chandra_lagna.rashi_name_si);
  assert.equal(Object.keys(result.planets).length, 9);
  assert.ok(result.bhavas);
  assert.equal(result.bhavas.length, 12);
  assert.ok(result.panchanga?.tithi.name_si);
  assert.ok(result.dasha && result.dasha.periods.length >= 9);
});

