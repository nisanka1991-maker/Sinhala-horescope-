/**
 * Netlify Function: /api/horoscope
 */
import { calculateLocalHoroscope } from '../../src/utils/ephemeris';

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
      timezone_offset: typeof payload.timezone_offset === 'number' ? payload.timezone_offset : 5.5,
      timezone_label: payload.timezone_label,
      is_dst: Boolean(payload.is_dst),
      latitude: typeof payload.latitude === 'number' ? payload.latitude : 6.9271,
      longitude: typeof payload.longitude === 'number' ? payload.longitude : 79.8612,
      gender: payload.gender || 'male',
      kendara_mode: payload.kendara_mode || 'traditional',
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success: true,
        result_id: 'netlify_' + Date.now(),
        horoscope: chart,
      }),
    };
  } catch (err: any) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: err?.message || 'Calculation error' }),
    };
  }
};
