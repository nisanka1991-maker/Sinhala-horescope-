/**
 * Netlify Function: /api/horoscope
 */
import { calculateLocalHoroscope } from '../../src/utils/ephemeris';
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

    if (!payload.birth_date || !payload.birth_time) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, error: 'Birth date and time are required' }),
      };
    }

    const chart = calculateLocalHoroscope({
      name: payload.name || 'ජන්මියා',
      birth_date: payload.birth_date,
      birth_time: payload.birth_time,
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

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        result_id: 'netlify_' + Date.now(),
        horoscope: chart,
      }),
    };
  } catch (err: any) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: err?.message || 'Calculation error' }),
    };
  }
};
