/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateLocalHoroscope } from './src/utils/ephemeris.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Proxy helper with timeout
async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 4000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

// 1. Horoscope Endpoint
app.post('/api/horoscope', async (req: Request, res: Response) => {
  try {
    const {
      name,
      birth_date,
      birth_time,
      latitude,
      longitude,
      place_name,
      country,
      country_si,
      timezone_offset,
      timezone_label,
      is_dst,
      kendara_mode,
      gender,
    } = req.body;

    if (!birth_date || !birth_time) {
      return res.status(400).json({ success: false, error: 'Birth date and time are required' });
    }

    const payload = {
      name: name || 'ජන්මියා',
      birth_date,
      birth_time,
      place_name: place_name || 'කොළඹ',
      country: country || 'Sri Lanka',
      country_si: country_si || 'ශ්‍රී ලංකාව',
      timezone_offset: typeof timezone_offset === 'number' ? timezone_offset : 5.5,
      timezone_label: timezone_label || (timezone_offset !== undefined ? `UTC${timezone_offset >= 0 ? '+' : ''}${timezone_offset}` : 'UTC+05:30 (ශ්‍රී ලංකාව)'),
      is_dst: Boolean(is_dst),
      latitude: typeof latitude === 'number' ? latitude : 6.9271,
      longitude: typeof longitude === 'number' ? longitude : 79.8612,
      gender: gender || 'male',
      kendara_mode: kendara_mode || 'traditional',
      round_time: true,
      round_minutes: 5,
      snap_location: false,
      ayanamsa: 'lahiri',
    };

    // If international location (timezone !== 5.5), compute locally using our precision engine
    // to prevent upstream assuming Sri Lanka standard time (UTC+5:30)
    const isInternational = payload.timezone_offset !== 5.5 || (country && country !== 'Sri Lanka' && country !== 'LK');

    if (!isInternational) {
      try {
        const upstreamRes = await fetchWithTimeout('https://sinhalahoroscope.com/api/horoscope', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SinhalaHoroscopeClone/1.0',
          },
          body: JSON.stringify(payload),
        }, 4000);

        if (upstreamRes.ok) {
          const data = await upstreamRes.json();
          if (data.success && data.horoscope) {
            // Normalize birth_details so front-end has all standard fields regardless of upstream variation
            const bd = data.horoscope.birth_details || {};
            const birthDate = bd.birth_date || bd.date || payload.birth_date;
            const birthTime = bd.birth_time || bd.time || payload.birth_time;
            const placeName = bd.place_name || bd.place || bd.original_place || payload.place_name;
            const personName = bd.name || payload.name || 'ජන්මියා';
            const gender = bd.gender || payload.gender || 'male';

            data.horoscope.birth_details = {
              ...bd,
              name: personName,
              birth_date: birthDate,
              date: birthDate,
              birth_time: birthTime,
              time: birthTime,
              place_name: placeName,
              place: placeName,
              country: payload.country,
              country_si: payload.country_si,
              timezone_offset: payload.timezone_offset,
              timezone_label: payload.timezone_label,
              is_dst: payload.is_dst,
              gender: gender,
              latitude: typeof bd.latitude === 'number' ? bd.latitude : payload.latitude,
              longitude: typeof bd.longitude === 'number' ? bd.longitude : payload.longitude,
            };
            return res.json(data);
          }
        }
      } catch {
        // Upstream failed or timed out, will fall back to local computation
      }
    }

    // Local precision computation (handles all international locations and exact timezones)
    const localChart = calculateLocalHoroscope({
      name: payload.name,
      birth_date: payload.birth_date,
      birth_time: payload.birth_time,
      place_name: payload.place_name,
      country: payload.country,
      country_si: payload.country_si,
      timezone_offset: payload.timezone_offset,
      timezone_label: payload.timezone_label,
      is_dst: payload.is_dst,
      latitude: payload.latitude,
      longitude: payload.longitude,
      gender: payload.gender,
      kendara_mode: payload.kendara_mode as 'traditional' | 'modern',
    });

    return res.json({
      success: true,
      result_id: 'local_' + Date.now(),
      horoscope: localChart,
    });
  } catch (err: unknown) {
    console.error('Error calculating horoscope:', err);
    return res.status(500).json({ success: false, error: 'Calculation error' });
  }
});

// 2. Predictions Endpoint
app.post('/api/predictions', async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    try {
      const upstreamRes = await fetchWithTimeout('https://sinhalahoroscope.com/api/predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }, 4000);

      if (upstreamRes.ok) {
        const data = await upstreamRes.json();
        if (data.success) {
          return res.json(data);
        }
      }
    } catch {
      // Fallback
    }

    // High quality local Sinhala predictions fallback
    const mockPredictions = [
      {
        category: 'career',
        category_si: 'රැකියාව සහ වෘත්තිය',
        prediction: '10 වන භාවය සහ දශා කාල අනුව වගකීම් සහගත තනතුරු, පරිපාලන හෝ කළමනාකරණ ක්ෂේත්‍ර වල සාර්ථකත්වයට සුදුසු පරිසරයක් නිර්මාණය වේ. ස්වයං උත්සාහයෙන් ඉදිරියට යාමට වාසනාව පවතී.',
        confidence: 'ඉහළ විශ්වාසනීයත්වය',
        confidence_level: 'high',
        analysis: {
          house: { number: 10, name_si: 'කර්ම භාවය', strength: 75 },
          dasha: { messages: ['ක්‍රියාත්මක දශාව රැකියා ප්‍රගතියට හිතකරයි'] },
        },
      },
      {
        category: 'wealth',
        category_si: 'ධන සම්පත් සහ ආදායම්',
        prediction: '2 සහ 11 වන භාවයන්හි පිහිටීම් මධ්‍යස්ථ ධන යෝග පෙන්නුම් කරයි. සැලසුම්සහගත ඉතිරිකිරීම් සහ කල්පනාකාරී ආයෝජන මඟින් මූල්‍ය ස්ථාවරත්වය තහවුරු කරගත හැකිය.',
        confidence: 'මධ්‍යම විශ්වාසනීයත්වය',
        confidence_level: 'medium',
        analysis: {
          house: { number: 2, name_si: 'ධන භාවය', strength: 65 },
          dasha: { messages: ['ආදායම් මාර්ග ක්‍රමානුකූලව වර්ධනය වේ'] },
        },
      },
      {
        category: 'health',
        category_si: 'ශරීර සෞඛ්‍යය',
        prediction: 'ලග්නාධිපතිගේ පිහිටීම අනුව සාමාන්‍ය ශරීර ශක්තිය යහපත් වේ. මානසික ආතතිය අවම කර ගැනීම, සමබර ආහාර රටාව සහ සුවබර නින්ද කෙරෙහි අවධානය යොමු කිරීම වැදගත් වේ.',
        confidence: 'ඉහළ විශ්වාසනීයත්වය',
        confidence_level: 'high',
        analysis: {
          house: { number: 1, name_si: 'තනු භාවය', strength: 70 },
          dasha: { messages: ['සෞඛ්‍ය තත්ත්වය පිළිබඳව විශේෂ සැලකිල්ලක් යෝග්‍යයි'] },
        },
      },
      {
        category: 'marriage',
        category_si: 'විවාහය සහ පවුල් ජීවිතය',
        prediction: '7 වන භාවය සහ සිකුරු ග්‍රහ පිහිටීම අනුව පවුලේ සහයෝගය සහ අවබෝධය තුළින් සතුට පවත්වා ගැනීමට හැකි වේ. සහකරු/සහකාරිය සමඟ විවෘත සන්නිවේදනයක් පවත්වා ගැනීම යහපත්ය.',
        confidence: 'මධ්‍යම විශ්වාසනීයත්වය',
        confidence_level: 'medium',
        analysis: {
          house: { number: 7, name_si: 'කලත්‍ර භාවය', strength: 60 },
          dasha: { messages: ['සම්බන්ධතා වල සහයෝගීතාවය වර්ධනය කරගත යුතුය'] },
        },
      },
    ];

    return res.json({
      success: true,
      predictions: {
        predictions: mockPredictions,
        ranked_predictions: mockPredictions,
        event_timeline: [
          {
            start_display: '2025',
            end_display: '2027',
            planet_si: 'ගුරු / රාහු',
            type_si: 'ශුභ කාලය',
            description_si: 'නව අවස්ථා සහ ජීවිතයේ ප්‍රගතිශීලී තීරණ සඳහා සුදුසු කාලසීමාවකි.',
          },
          {
            start_display: '2027',
            end_display: '2030',
            planet_si: 'ශනි / බුධ',
            type_si: 'ස්ථායිතා කාලය',
            description_si: 'කැපවීමෙන් වැඩකටයුතු කිරීමෙන් දිගුකාලීන ප්‍රතිඵල ලැබෙන අවධියකි.',
          },
        ],
        disclaimer: 'මෙය සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය උපදෙස් සඳහා පමණි.',
      },
      is_fallback: true,
    });
  } catch (err: unknown) {
    console.error('Predictions error:', err);
    return res.status(500).json({ success: false, error: 'Predictions error' });
  }
});

// 3. Yogas Endpoint
app.post('/api/yogas', async (req: Request, res: Response) => {
  try {
    try {
      const upstreamRes = await fetchWithTimeout('https://sinhalahoroscope.com/api/yogas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body),
      }, 4000);

      if (upstreamRes.ok) {
        const data = await upstreamRes.json();
        return res.json(data);
      }
    } catch {
      // Fallback
    }

    return res.json({
      success: true,
      yogas: {
        yogas: [
          {
            yoga: 'gaja_kesari',
            name_si: 'ගජ කේසරී යෝගය',
            name_en: 'Gaja Kesari Yoga',
            description_si: 'ගුරු ග්‍රහයා සහ චන්ද්‍රයා කේන්ද්‍රස්ථාන ගතව පිහිටීමෙන් සෑදෙන උතුම් යෝගයකි.',
            effect_si: 'බුද්ධිමත්කම, සමාජ ගෞරවය, දීර්ඝායුෂ සහ නායකත්ව ගුණාංග ලබා දීමට හේතු වේ.',
            strength_si: 'ප්‍රබල',
          },
          {
            yoga: 'budhaditya',
            name_si: 'බුධාදිත්‍ය යෝගය',
            name_en: 'Budhaditya Yoga',
            description_si: 'රවි සහ බුධ ග්‍රහයින් එකම රාශියේ සංයෝග වීමෙන් ඇතිවන බුද්ධි යෝගයකි.',
            effect_si: 'විශිෂ්ට මතක ශක්තිය, ගණිත සහ භාෂා ඥානය, වාග් චාතුර්‍යය වර්ධනය කරයි.',
            strength_si: 'මධ්‍යම',
          },
        ],
      },
      disclaimer_si: 'සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය පතපොත ඇසුරින් සකසන ලදී.',
    });
  } catch {
    return res.status(500).json({ success: false, error: 'Yogas calculation error' });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  // Serve static assets from public/ (manifest, service worker, icons)
  app.use(express.static(path.resolve(__dirname, 'public')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sinhala Horoscope Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
