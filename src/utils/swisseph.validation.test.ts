/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Independent 32-Record Astronomical Accuracy Validation & Regression Suite.
 * Compares Swiss Ephemeris v2.10.03 WASM (JPL-derived .se1 files) against
 * Astronomy Engine (VSOP87 / ELP2000-82B) across historical dates, Sri Lankan
 * timezone shifts, international DST, midnight/sunrise/sunset births, all
 * major cities, retrograde conditions, D1-D60 vargas, Dasha, and Panchanga.
 *
 * Run with: npx --yes tsx --test src/utils/swisseph.validation.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { getNodeSwissEph } from './swissEphNode';
import { calculateSwissHoroscope, calculateSwissTransits } from './swissEphCore';
import { calculateLocalHoroscope, type HoroscopeCalculationInput } from './ephemeris';
import { handleApiRequest } from '../api/router';
import type { NodeMode } from '../types/astrology';

function circularDiffDeg(a: number, b: number): number {
  const diff = Math.abs(((a - b) % 360 + 540) % 360 - 180);
  return diff;
}

const VALIDATION_RECORDS: Array<HoroscopeCalculationInput & { label: string }> = [
  // Historical & Independence records
  { label: '1895 Historical Colombo', name: 'H1895', birth_date: '1895-03-14', birth_time: '08:15', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: '1948 Sri Lanka Independence', name: 'SL1948', birth_date: '1948-02-04', birth_time: '07:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: '1956 Kandy Morning', name: 'K1956', birth_date: '1956-05-24', birth_time: '06:00', place_name: 'Kandy', timezone_iana: 'Asia/Colombo', latitude: 7.2906, longitude: 80.6337, node_mode: 'true' },
  { label: '1968 Galle Afternoon', name: 'G1968', birth_date: '1968-11-12', birth_time: '15:45', place_name: 'Galle', timezone_iana: 'Asia/Colombo', latitude: 6.0535, longitude: 80.221, node_mode: 'mean' },
  { label: '1972 Republic Day', name: 'R1972', birth_date: '1972-05-22', birth_time: '12:43', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: '1983 Jaffna Evening', name: 'J1983', birth_date: '1983-07-23', birth_time: '19:20', place_name: 'Jaffna', timezone_iana: 'Asia/Colombo', latitude: 9.6615, longitude: 80.0255, node_mode: 'true' },

  // Reference chart & Sri Lankan timezone shift boundaries
  { label: '1990 Reference Colombo', name: 'REF1990', birth_date: '1990-05-15', birth_time: '10:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: '1990 Reference True Rahu', name: 'REF1990T', birth_date: '1990-05-15', birth_time: '10:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'true' },
  { label: '1996-05-24 Before +6:30 shift', name: 'TZ96A', birth_date: '1996-05-24', birth_time: '23:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: '1996-08-01 During +6:30', name: 'TZ96B', birth_date: '1996-08-01', birth_time: '12:00', place_name: 'Anuradhapura', timezone_iana: 'Asia/Colombo', latitude: 8.3114, longitude: 80.4037, node_mode: 'mean' },
  { label: '1996-10-25 Before +6:00 shift', name: 'TZ96C', birth_date: '1996-10-25', birth_time: '22:15', place_name: 'Trincomalee', timezone_iana: 'Asia/Colombo', latitude: 8.5874, longitude: 81.2152, node_mode: 'mean' },
  { label: '1999 During +6:00', name: 'TZ99', birth_date: '1999-09-09', birth_time: '09:09', place_name: 'Batticaloa', timezone_iana: 'Asia/Colombo', latitude: 7.717, longitude: 81.7, node_mode: 'true' },
  { label: '2006-04-14 Avurudu (+6:00)', name: 'TZ06A', birth_date: '2006-04-14', birth_time: '14:20', place_name: 'Kurunegala', timezone_iana: 'Asia/Colombo', latitude: 7.4863, longitude: 80.3623, node_mode: 'mean' },
  { label: '2006-04-15 After shift (+5:30)', name: 'TZ06B', birth_date: '2006-04-15', birth_time: '08:00', place_name: 'Ratnapura', timezone_iana: 'Asia/Colombo', latitude: 6.6828, longitude: 80.3992, node_mode: 'mean' },

  // Midnight, Sunrise, Sunset & Sri Lankan Regional Diversity
  { label: 'Midnight 00:01 Matara', name: 'MID01', birth_date: '2000-01-01', birth_time: '00:01', place_name: 'Matara', timezone_iana: 'Asia/Colombo', latitude: 5.9549, longitude: 80.555, node_mode: 'mean' },
  { label: 'Late Night 23:59 Badulla', name: 'MID59', birth_date: '2001-12-31', birth_time: '23:59', place_name: 'Badulla', timezone_iana: 'Asia/Colombo', latitude: 6.9934, longitude: 81.055, node_mode: 'true' },
  { label: 'Near Sunrise Nuwara Eliya', name: 'SR01', birth_date: '2012-06-21', birth_time: '05:56', place_name: 'Nuwara Eliya', timezone_iana: 'Asia/Colombo', latitude: 6.9497, longitude: 80.7891, node_mode: 'mean' },
  { label: 'Near Sunset Negombo', name: 'SS01', birth_date: '2015-12-22', birth_time: '18:02', place_name: 'Negombo', timezone_iana: 'Asia/Colombo', latitude: 7.2008, longitude: 79.8737, node_mode: 'mean' },
  { label: 'Early Morning Hambantota', name: 'EM01', birth_date: '2018-03-20', birth_time: '04:10', place_name: 'Hambantota', timezone_iana: 'Asia/Colombo', latitude: 6.1429, longitude: 81.1212, node_mode: 'true' },
  { label: 'Noon Equinox Colombo', name: 'EQ20', birth_date: '2020-03-20', birth_time: '12:00', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Solstice Night Colombo', name: 'SN21', birth_date: '2021-06-21', birth_time: '21:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Leap Day 2024 Matale', name: 'LP24', birth_date: '2024-02-29', birth_time: '16:45', place_name: 'Matale', timezone_iana: 'Asia/Colombo', latitude: 7.4675, longitude: 80.6234, node_mode: 'mean' },

  // Different Ascendant sweep across 2025-04-14 (Colombo, every ~4 hours)
  { label: 'Asc Sweep 02:00', name: 'AS1', birth_date: '2025-04-14', birth_time: '02:00', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Asc Sweep 06:15', name: 'AS2', birth_date: '2025-04-14', birth_time: '06:15', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Asc Sweep 10:30', name: 'AS3', birth_date: '2025-04-14', birth_time: '10:30', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Asc Sweep 14:45', name: 'AS4', birth_date: '2025-04-14', birth_time: '14:45', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },
  { label: 'Asc Sweep 20:15', name: 'AS5', birth_date: '2025-04-14', birth_time: '20:15', place_name: 'Colombo', timezone_iana: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612, node_mode: 'mean' },

  // International DST births
  { label: 'London Winter GMT', name: 'LONW', birth_date: '2024-01-15', birth_time: '12:00', place_name: 'London', country: 'United Kingdom', timezone_iana: 'Europe/London', latitude: 51.5074, longitude: -0.1278, node_mode: 'mean' },
  { label: 'London Summer BST', name: 'LONS', birth_date: '2024-07-15', birth_time: '12:00', place_name: 'London', country: 'United Kingdom', timezone_iana: 'Europe/London', latitude: 51.5074, longitude: -0.1278, node_mode: 'true' },
  { label: 'New York Summer EDT', name: 'NYS', birth_date: '1985-07-04', birth_time: '14:00', place_name: 'New York', country: 'United States', timezone_iana: 'America/New_York', latitude: 40.7128, longitude: -74.006, node_mode: 'mean' },
  { label: 'Melbourne Summer AEDT', name: 'MELS', birth_date: '2024-03-12', birth_time: '14:45', place_name: 'Melbourne', country: 'Australia', timezone_iana: 'Australia/Melbourne', latitude: -37.8136, longitude: 144.9631, node_mode: 'mean' },
  { label: 'Tokyo Future 2030', name: 'TYO30', birth_date: '2030-08-10', birth_time: '05:20', place_name: 'Tokyo', country: 'Japan', timezone_iana: 'Asia/Tokyo', latitude: 35.6762, longitude: 139.6503, node_mode: 'mean' },
];

test('Swiss Ephemeris v2.10.03 uses official .se1 files across all 32 diverse records and matches Astronomy Engine within documented tolerances', async () => {
  const swe = await getNodeSwissEph();
  assert.equal(swe.version(), '2.10.03');
  assert.equal(VALIDATION_RECORDS.length, 32);

  let maxPlanetDiff = 0;
  let maxAyanamsaDiff = 0;
  let maxAscDiff = 0;
  let maxMeanRahuDiff = 0;
  let maxTrueRahuDiff = 0;
  let retrogradeCount = 0;
  const distinctLagnas = new Set<number>();
  const distinctNakshatras = new Set<number>();

  for (const rec of VALIDATION_RECORDS) {
    const sw = calculateSwissHoroscope(swe, rec);
    const ae = calculateLocalHoroscope(rec);

    // 1. Confirm official JPL-derived .se1 files were used (no silent Moshier fallback)
    assert.equal(sw.metadata?.engine_id, 'swisseph_wasm', `${rec.label} engine_id`);
    assert.equal(sw.metadata?.ephemeris_source, 'swisseph_se1', `${rec.label} must use .se1 files`);

    // 2. Confirm exact UTC & Julian Day consistency
    assert.equal(sw.metadata?.birth_utc, ae.metadata?.birth_utc, `${rec.label} UTC mismatch`);
    assert.ok(
      Math.abs((sw.metadata?.julian_day ?? 0) - (ae.metadata?.julian_day ?? 0)) < 1e-6,
      `${rec.label} Julian Day mismatch`
    );

    // 3. Confirm ZERO double-applied nutation in Swiss Ephemeris sidereal conversion
    const tropMinusSidAsc = circularDiffDeg(
      sw.metadata?.asc_tropical ?? 0,
      sw.lagna.longitude
    );
    const ayanDiffAsc = Math.abs(tropMinusSidAsc - (sw.metadata?.ayanamsa_value ?? 0));
    assert.ok(ayanDiffAsc < 0.001, `${rec.label} double-nutation check failed: ${ayanDiffAsc}`);

    // 4. Lahiri Ayanamsa tolerance vs VSOP87/IAU approximation: <= 0.005° (~18")
    const ayDiff = Math.abs((sw.metadata?.ayanamsa_value ?? 0) - (ae.metadata?.ayanamsa_value ?? 0));
    maxAyanamsaDiff = Math.max(maxAyanamsaDiff, ayDiff);
    assert.ok(ayDiff < 0.005, `${rec.label} Ayanamsa diff ${ayDiff.toFixed(6)}°`);

    // 5. Ascendant & MC tolerance: <= 0.05° (3 arcminutes)
    const ascDiff = circularDiffDeg(sw.lagna.longitude, ae.lagna.longitude);
    maxAscDiff = Math.max(maxAscDiff, ascDiff);
    assert.ok(ascDiff < 0.05, `${rec.label} ASC diff ${ascDiff.toFixed(6)}°`);

    // 6. All 7 physical planets tolerance: <= 0.05° (3 arcminutes; typical < 0.005°)
    for (const p of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
      const pDiff = circularDiffDeg(sw.planets[p].longitude, ae.planets[p].longitude);
      maxPlanetDiff = Math.max(maxPlanetDiff, pDiff);
      assert.ok(pDiff < 0.05, `${rec.label} ${p} diff ${pDiff.toFixed(6)}°`);
      if (sw.planets[p].retrograde) retrogradeCount++;
    }

    // 7. Rahu / Ketu accuracy and exact 180° opposition
    const rahuDiff = circularDiffDeg(sw.planets.Rahu.longitude, ae.planets.Rahu.longitude);
    if ((rec.node_mode as NodeMode) === 'true') {
      maxTrueRahuDiff = Math.max(maxTrueRahuDiff, rahuDiff);
      // Legacy Astronomy Engine fallback uses 5-term Meeus Ch. 47 True Node (~0.2-0.3° residual vs exact Swiss Ephemeris osculating node)
      assert.ok(rahuDiff < 0.35, `${rec.label} True Rahu diff ${rahuDiff.toFixed(6)}°`);
    } else {
      maxMeanRahuDiff = Math.max(maxMeanRahuDiff, rahuDiff);
      assert.ok(rahuDiff < 0.01, `${rec.label} Mean Rahu diff ${rahuDiff.toFixed(6)}°`);
    }
    const ketuOppDiff = Math.abs(circularDiffDeg(sw.planets.Ketu.longitude, sw.planets.Rahu.longitude) - 180);
    assert.ok(ketuOppDiff < 0.0001, `${rec.label} Ketu-Rahu opposition error: ${ketuOppDiff}`);

    // 8. Sripati house cusp invariants (12 houses, H1 = ASC, H10 = MC)
    assert.equal(sw.bhavas?.length, 12);
    assert.ok(circularDiffDeg(sw.bhavas![0].cusp_longitude ?? 0, sw.lagna.longitude) < 0.001);
    assert.ok(circularDiffDeg(sw.bhavas![9].cusp_longitude ?? 0, sw.metadata?.mc_longitude ?? 0) < 0.001);

    // 9. D9 Navamsa & D60 Shashtiamsa present with all 9 planets in valid signs 1..12
    assert.ok(sw.vargas?.D9 && sw.vargas?.D60);
    assert.equal(Object.keys(sw.vargas!.D9.planets).length, 9);
    assert.equal(Object.keys(sw.vargas!.D60.planets).length, 9);
    for (const vCode of ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60']) {
      assert.ok(sw.vargas?.[vCode], `${rec.label} missing ${vCode}`);
    }

    // 10. Vimshottari Dasha & Panchanga sanity
    assert.equal(sw.dasha?.periods.length, 9);
    assert.ok((sw.dasha?.balance_years_at_birth ?? 0) > 0);
    assert.ok(sw.panchanga?.tithi.tithi_num! >= 1 && sw.panchanga!.tithi.tithi_num <= 30);
    assert.ok(sw.panchanga?.yoga.yoga_num! >= 1 && sw.panchanga!.yoga.yoga_num <= 27);
    assert.ok(sw.panchanga?.karana.sequence_index! >= 1 && sw.panchanga!.karana.sequence_index! <= 60);

    // 11. Sunrise & Sunset computed from Swiss Ephemeris swe_rise_trans
    assert.ok(sw.metadata?.sunrise_local && /^\d{2}:\d{2}$/.test(sw.metadata.sunrise_local), `${rec.label} missing sunrise`);
    assert.ok(sw.metadata?.sunset_local && /^\d{2}:\d{2}$/.test(sw.metadata.sunset_local), `${rec.label} missing sunset`);

    distinctLagnas.add(sw.lagna.rashi);
    distinctNakshatras.add(sw.chandra_lagna.nakshatra);
  }

  assert.ok(distinctLagnas.size >= 6, `Expected diverse Lagna signs, got ${distinctLagnas.size}`);
  assert.ok(distinctNakshatras.size >= 10, `Expected diverse Nakshatras, got ${distinctNakshatras.size}`);
  assert.ok(retrogradeCount >= 10, `Expected multiple retrograde cases, got ${retrogradeCount}`);

  console.log('Swiss Ephemeris v2.10.03 vs Astronomy Engine 32-record summary:', {
    records: VALIDATION_RECORDS.length,
    maxPlanetDiffDeg: Number(maxPlanetDiff.toFixed(6)),
    maxAyanamsaDiffDeg: Number(maxAyanamsaDiff.toFixed(6)),
    maxAscDiffDeg: Number(maxAscDiff.toFixed(6)),
    maxMeanRahuDiffDeg: Number(maxMeanRahuDiff.toFixed(6)),
    maxTrueRahuDiffDeg: Number(maxTrueRahuDiff.toFixed(6)),
    distinctLagnas: distinctLagnas.size,
    distinctNakshatras: distinctNakshatras.size,
    retrogradeInstances: retrogradeCount,
  });
});

test('Shared Cloudflare-compatible API router serves health, horoscope, predictions, yogas, transits, and rejects invalid inputs explicitly', async () => {
  const deps = {
    runtime: 'cloudflare-worker' as const,
    getSwissEph: getNodeSwissEph,
  };

  // Health
  const healthRes = await handleApiRequest(new Request('https://example.workers.dev/api/health'), deps);
  assert.equal(healthRes.status, 200);
  const health = (await healthRes.json()) as any;
  assert.equal(health.ok, true);
  assert.equal(health.engine, 'swisseph_wasm');
  assert.equal(health.swiss_ephemeris_version, '2.10.03');

  // Horoscope
  const chartRes = await handleApiRequest(
    new Request('https://example.workers.dev/api/horoscope', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Cloudflare Test',
        birth_date: '1990-05-15',
        birth_time: '10:30',
        place_name: 'Colombo',
        timezone_iana: 'Asia/Colombo',
        latitude: 6.9271,
        longitude: 79.8612,
      }),
    }),
    deps
  );
  assert.equal(chartRes.status, 200);
  const chartJson = (await chartRes.json()) as any;
  assert.equal(chartJson.success, true);
  assert.equal(chartJson.horoscope.metadata.engine_id, 'swisseph_wasm');
  assert.equal(chartJson.horoscope.metadata.ephemeris_source, 'swisseph_se1');

  // Predictions & Yogas
  const predRes = await handleApiRequest(
    new Request('https://example.workers.dev/api/predictions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ horoscope: chartJson.horoscope }),
    }),
    deps
  );
  assert.equal(predRes.status, 200);
  const predJson = (await predRes.json()) as any;
  assert.equal(predJson.predictions.predictions.length, 14);

  const yogaRes = await handleApiRequest(
    new Request('https://example.workers.dev/api/yogas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ horoscope: chartJson.horoscope }),
    }),
    deps
  );
  assert.equal(yogaRes.status, 200);

  // Transits
  const swe = await getNodeSwissEph();
  const directTransits = calculateSwissTransits(swe, 4, 9, new Date('2026-12-29T00:00:00Z'));
  const transitRes = await handleApiRequest(
    new Request('https://example.workers.dev/api/transits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lagna_rashi: 4, moon_rashi: 9, reference_utc: '2026-12-29T00:00:00Z' }),
    }),
    deps
  );
  assert.equal(transitRes.status, 200);
  const transitJson = (await transitRes.json()) as any;
  assert.equal(transitJson.transits.planets.Sun.longitude, directTransits.planets.Sun.longitude);

  // Invalid coordinates rejected explicitly (400, no silent fallback)
  const badRes = await handleApiRequest(
    new Request('https://example.workers.dev/api/horoscope', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ birth_date: '1990-05-15', birth_time: '10:30', latitude: 999, longitude: 79.86 }),
    }),
    deps
  );
  assert.equal(badRes.status, 400);
});
