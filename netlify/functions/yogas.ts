/**
 * Netlify Function: /api/yogas
 * Uses the real classical yoga detection engine (zero hardcoded yogas).
 */
import { calculateLocalHoroscope } from '../../src/utils/ephemeris';
import { detectClassicalYogas } from '../../src/utils/vedic/yogas';
import type { HouseSystem, NodeMode } from '../../src/types/astrology';

export const handler = async (event: any) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const payload = JSON.parse(event.body || '{}');
    const chart =
      payload?.horoscope?.planets && payload?.horoscope?.lagna
        ? payload.horoscope
        : calculateLocalHoroscope({
            name: payload.name || 'ජන්මියා',
            birth_date: payload.birth_date || payload.date,
            birth_time: payload.birth_time || payload.time,
            place_name: payload.place_name || 'කොළඹ',
            country: payload.country || 'Sri Lanka',
            country_si: payload.country_si || 'ශ්‍රී ලංකාව',
            timezone_iana: typeof payload.timezone_iana === 'string' ? payload.timezone_iana : undefined,
            timezone_offset: typeof payload.timezone_offset === 'number' ? payload.timezone_offset : undefined,
            timezone_label: typeof payload.timezone_label === 'string' ? payload.timezone_label : undefined,
            is_dst: typeof payload.is_dst === 'boolean' ? payload.is_dst : undefined,
            latitude: typeof payload.latitude === 'number' ? payload.latitude : 6.9271,
            longitude: typeof payload.longitude === 'number' ? payload.longitude : 79.8612,
            gender: payload.gender || 'male',
            kendara_mode: payload.kendara_mode === 'modern' ? 'modern' : 'traditional',
            house_system: (['sripati', 'whole_sign', 'equal'].includes(payload.house_system)
              ? payload.house_system
              : 'sripati') as HouseSystem,
            node_mode: (payload.node_mode === 'true' ? 'true' : 'mean') as NodeMode,
          });

    const yogas = detectClassicalYogas(chart.lagna.rashi, chart.planets);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        yogas: {
          yogas: yogas.map((y) => ({
            yoga: y.id,
            name_si: y.name_si,
            name_en: y.name_en,
            category_si: y.category_si,
            description_si: y.description_si,
            effect_si: y.effect_si,
            factors: y.factors,
            strength_si: y.strength_si,
            is_auspicious: y.is_auspicious,
            is_cancelled: y.is_cancelled,
            cancellation_reason_si: y.cancellation_reason_si,
          })),
        },
        disclaimer_si:
          'සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත ඇසුරින් සත්‍ය ග්‍රහ පිහිටීම් මත ගණනය කරන ලදී.',
      }),
    };
  } catch (err: any) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: err?.message || 'Yogas calculation error' }),
    };
  }
};
