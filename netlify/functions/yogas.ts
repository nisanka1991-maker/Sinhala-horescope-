/**
 * Netlify Function: /api/yogas
 */
export const handler = async (event: any) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
      }),
    };
  } catch (err: any) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: err?.message || 'Yogas error' }),
    };
  }
};
