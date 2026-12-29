/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AI20PageSections {
  p9_personality?: string;
  p10_career_education?: string;
  p11_wealth_property?: string;
  p12_marriage_family?: string;
  p13_health_vitality?: string;
  p14_current_situation?: string;
  p15_future_challenges?: string;
  p16_forecast_2026_2028?: string;
  p17_forecast_2029_2031?: string;
  p18_forecast_2032_2035?: string;
  p19_remedies_rituals?: string;
  p20_blessing_summary?: string;
}

export const AI_20_PAGE_KEYS: Array<{ page: number; key: keyof AI20PageSections; title: string }> = [
  { page: 9, key: 'p9_personality', title: 'පෞරුෂය, චරිතය සහ මානසික ස්වභාවය' },
  { page: 10, key: 'p10_career_education', title: 'වෘත්තීය, රැකියා සහ අධ්‍යාපනය' },
  { page: 11, key: 'p11_wealth_property', title: 'ධන සම්පත්, දේපළ සහ මූල්‍ය ශක්තිය' },
  { page: 12, key: 'p12_marriage_family', title: 'විවාහය, මංගල දෝෂ සහ පවුල් ජීවිතය' },
  { page: 13, key: 'p13_health_vitality', title: 'ශරීර සෞඛ්‍යය (සාම්ප්‍රදායික දැක්ම — වෛද්‍ය උපදෙස් නොවේ)' },
  { page: 14, key: 'p14_current_situation', title: 'වර්තමාන දශාව සහ ග්‍රහ ගෝචර තත්ත්වය' },
  { page: 15, key: 'p15_future_challenges', title: 'ඉදිරියට පැමිණිය හැකි අභියෝග සහ ප්‍රවේශම් විය යුතු කරුණු' },
  { page: 16, key: 'p16_forecast_2026_2028', title: '2026 - 2028 වාර්ෂික පලාපල' },
  { page: 17, key: 'p17_forecast_2029_2031', title: '2029 - 2031 වාර්ෂික පලාපල' },
  { page: 18, key: 'p18_forecast_2032_2035', title: '2032 - 2035 වාර්ෂික පලාපල' },
  { page: 19, key: 'p19_remedies_rituals', title: 'ශාන්ති කර්ම සහ ප්‍රායෝගික මාර්ගෝපදේශ' },
  { page: 20, key: 'p20_blessing_summary', title: 'සමස්ත ජීවන සාරාංශය සහ සුබ පැතුම' },
];

/**
 * Builds a structured tagged prompt so the AI produces concise, A4-page-safe Sinhala
 * readings mapped directly onto Pages 9..20 of the 20-page Horoscope Report.
 */
export function build20PageAiPrompt(extraFocus?: string): string {
  const lines = [
    'Generate personalized, grounded Sinhala (සිංහල) readings for Pages 9 to 20 of a 20-page Vedic Horoscope Report.',
    'STRICT OUTPUT FORMAT: Output ONLY plain text separated by the EXACT marker tags [[P9]] through [[P20]] (each marker on its own line, NO HTML tags, NO markdown code fences).',
    'LENGTH RULE: Write 90 to 140 concise, rich Sinhala words per section so every section fits cleanly inside a single A4 report page without overflowing.',
    'GROUNDING RULE: Cite exact planets, signs, Sripati houses, dignities, yogas, Shadbala, Ashtakavarga, and Dasha periods from the JSON ONLY. Do not invent facts or dates.',
    '',
    '[[P9]]',
    '(Personality, temperament, strengths, and emotional mind based on Lagna, Lagna lord, Moon, Nakshatra, and 1st house)',
    '[[P10]]',
    '(Education, intellect, career direction, and business potential based on 2nd, 4th, 5th, 10th houses, D9/D10 lagnas, Mercury, Jupiter, Saturn)',
    '[[P11]]',
    '(Financial growth, wealth accumulation, property, and vehicles based on 2nd, 4th, 11th houses, Ashtakavarga SAV, and yogas)',
    '[[P12]]',
    '(Marriage timing/nature, partnership harmony, family life, and children based on 5th, 7th, D9 Navamsa, Venus, Jupiter, Mars/Kuja status)',
    '[[P13]]',
    '(Traditional Vedic health tendencies based on 1st, 6th, 8th houses and weak planets — MUST include a brief non-medical disclaimer)',
    '[[P14]]',
    '(Current active Mahadasha, Antardasha, and Pratyantardasha life focus and practical advice)',
    '[[P15]]',
    '(Potential upcoming challenges, stress periods, or doshas to manage mindfully and practically — no fear-mongering)',
    '[[P16]]',
    '(Period forecast for 2026–2028 referencing the chart’s actual Dasha sequence and slow planetary influences)',
    '[[P17]]',
    '(Period forecast for 2029–2031 referencing the chart’s actual Dasha sequence and life milestones)',
    '[[P18]]',
    '(Period forecast for 2032–2035 referencing the chart’s actual Dasha sequence and long-term direction)',
    '[[P19]]',
    '(Balanced traditional Sri Lankan Shanti Karma, charitable acts, mindfulness, and practical lifestyle remedies matched to weak/afflicted planets)',
    '[[P20]]',
    '(Inspiring, respectful closing synthesis and blessing for the native based on their strongest positive yogas and Shadbala planets)',
  ];
  if (extraFocus?.trim()) {
    lines.push('', `Also weave in this specific user focus where relevant: ${extraFocus.trim()}`);
  }
  return lines.join('\n');
}

/**
 * Pure parser extracting [[P9]]..[[P20]] tagged sections from an AI response.
 * Gracefully handles variations like [[P09]], **[[P9]]**, or trailing whitespace.
 */
export function parseAi20PageSections(rawText: string): {
  sections: AI20PageSections;
  matchedCount: number;
} {
  const sections: AI20PageSections = {};
  const text = String(rawText || '').trim();
  if (!text) return { sections, matchedCount: 0 };

  const markerRegex = /\*{0,2}\[\[\s*P0?(\d{1,2})\s*\]\]\*{0,2}/gi;
  const matches: Array<{ page: number; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = markerRegex.exec(text)) !== null) {
    const pageNum = parseInt(m[1], 10);
    if (pageNum >= 9 && pageNum <= 20) {
      matches.push({ page: pageNum, start: m.index, end: m.index + m[0].length });
    }
  }

  let matchedCount = 0;
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : text.length;
    const content = text
      .slice(cur.end, nextStart)
      .replace(/^[\s:\-–—]+/, '')
      .replace(/\*{2}/g, '')
      .trim();
    const meta = AI_20_PAGE_KEYS.find((k) => k.page === cur.page);
    if (meta && content.length > 0) {
      sections[meta.key] = content;
      matchedCount += 1;
    }
  }

  return { sections, matchedCount };
}
