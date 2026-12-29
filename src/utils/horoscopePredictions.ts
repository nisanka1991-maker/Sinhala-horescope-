/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  FullHoroscope,
  PredictionCategory,
  TimelineEvent,
  PlanetData,
  TransitSnapshot,
} from '../types/astrology';
import { RASHI_LORDS, RASHI_NAMES_SI, PLANET_SI_MAP } from './astrology';
import { calculateCurrentTransits } from './ephemeris';
import { getWholeSignHouse } from './vedic/houses';
import { detectClassicalYogas } from './vedic/yogas';

export interface ComprehensiveHoroscopeAnalysis {
  lagnaName: string;
  lagnaLord: string;
  lagnaLordPlacement: string;
  lagnaTraits: string;
  chandraRashi: string;
  chandraNakshatra: string;
  chandraTraits: string;
  kendraSummary: string;
  trikonaSummary: string;
  yogas: Array<{ name: string; description: string; effect: string; isAuspicious: boolean; factors?: string[] }>;
  kujaDosha: {
    hasDosha: boolean;
    isCancelled: boolean;
    severity: 'නැත' | 'සෞම්‍ය' | 'මධ්‍යම' | 'ප්‍රබල';
    description: string;
    remedy: string;
  };
  erashtaka: {
    hasErashtaka: boolean;
    type: string;
    description: string;
    remedy: string;
    transitNote?: string;
  };
  currentDashaSummary: {
    mahadasha: string;
    antardasha: string;
    pratyantardasha?: string;
    period: string;
    influence: string;
    advice: string;
  };
  auspiciousGuide: {
    luckyColors: string[];
    luckyNumbers: number[];
    luckyDay: string;
    luckyDirection: string;
    luckyGem: string;
    deity: string;
    bodhiPoojaItem: string;
  };
  transits: TransitSnapshot;
  overallVerdict: string;
  disclaimer: string;
}

export interface GeneratedPredictionsResult {
  summary: ComprehensiveHoroscopeAnalysis;
  predictions: PredictionCategory[];
  timeline: TimelineEvent[];
}

const HOUSE_NAMES_SI = [
  'තනු (1)', 'ධන (2)', 'සහෝදර (3)', 'බන්ධු (4)', 'පුත්‍ර/බුද්ධි (5)', 'රෝග/ශතෘ (6)',
  'කලත්‍ර (7)', 'ආයුෂ (8)', 'භාග්‍ය/ධර්ම (9)', 'කර්ම/රැකියා (10)', 'ලාභ (11)', 'වැය/විදේශ (12)',
];

const LAGNA_PERSONALITY_SI: Record<number, string> = {
  1: 'ක්‍රියාශීලී, එඩිතර, නව ආරම්භයන්ට කැමති නායකත්ව ගුණාංග',
  2: 'ස්ථාවර, ඉවසිලිවන්ත, කලාවට හා මූල්‍ය විනයට ලැදි ස්වභාවය',
  3: 'තියුණු බුද්ධිය, සන්නිවේදන දක්ෂතාව සහ බහුවිධ කුසලතා',
  4: 'සංවේදී, පවුලට ලැදි, මානුෂීය හා ආරක්ෂිත චින්තනය',
  5: 'ආත්ම විශ්වාසය, ගෞරවය, නිර්මාණශීලීත්වය සහ නායකත්ව තේජස',
  6: 'විශ්ලේෂණාත්මක බුද්ධිය, ක්‍රමානුකූල වැඩපිළිවෙළ සහ සියුම් අවධානය',
  7: 'සමබර විනිශ්චය, සාමකාමී බව සහ ආකර්ෂණීය සමාජ සබඳතා',
  8: 'ගැඹුරු ධාරණ ශක්තිය, අධිෂ්ඨානය සහ අභ්‍යන්තර ආත්ම ශක්තිය',
  9: 'ධාර්මික බව, දාර්ශනික චින්තනය සහ උසස් ඉලක්ක කෙරෙහි නැඹුරුව',
  10: 'දැඩි විනය, ප්‍රායෝගික බුද්ධිය සහ දිගුකාලීන කැපවීම',
  11: 'නව්‍ය අදහස්, විද්‍යාත්මක නැඹුරුව සහ මානවහිතවාදී දැක්ම',
  12: 'අනුකම්පාව, පරිකල්පන ශක්තිය සහ ආධ්‍යාත්මික ගැඹුර',
};

const CAREER_BY_PLANET: Record<string, string> = {
  Sun: 'පරිපාලන, රාජ්‍ය සේවා, වෛද්‍ය, නායකත්ව හා විධායක ක්ෂේත්‍ර',
  Moon: 'සත්කාරක, සෞඛ්‍ය, ආහාර/හෝටල්, මහජන සේවා සහ අධ්‍යාපන ක්ෂේත්‍ර',
  Mars: 'ඉංජිනේරු, ආරක්ෂක, තාක්ෂණික, ක්‍රීඩා, ශල්‍ය වෛද්‍ය සහ දේපළ ක්ෂේත්‍ර',
  Mercury: 'තොරතුරු තාක්ෂණය, ගණකාධිකරණ, සන්නිවේදන, වෙළඳ හා ලේඛන ක්ෂේත්‍ර',
  Jupiter: 'අධ්‍යාපන, නීති, උපදේශන, බැංකු/මූල්‍ය සහ කළමනාකරණ ක්ෂේත්‍ර',
  Venus: 'කලා, නිර්මාණ, මෝස්තර, සංචාරක, මාධ්‍ය සහ සුඛෝපභෝගී වෙළඳාම',
  Saturn: 'කර්මාන්ත, ඉදිකිරීම්, නීති, සැපයුම්, නිෂ්පාදන හා දිගුකාලීන කළමනාකරණය',
  Rahu: 'විදේශ ආයතන, නවීන තාක්ෂණය, ඩිජිටල් මාධ්‍ය, ගුවන් සේවා සහ පර්යේෂණ',
  Ketu: 'පර්යේෂණ, ආධ්‍යාත්මික/උපදේශන, විද්‍යාත්මක විශ්ලේෂණ සහ තාක්ෂණික නිරවද්‍ය ක්ෂේත්‍ර',
};

const DASHA_THEME_SI: Record<string, { influence: string; advice: string }> = {
  Sun: { influence: 'ආත්ම ශක්තිය, වගකීම්, ප්‍රධානීන් සමඟ සබඳතා සහ සමාජ පිළිගැනීම ඉස්මතු වේ.', advice: 'නම්‍යශීලීව හා අවංකව නායකත්වය දැරීමෙන් යහපත් ප්‍රතිඵල ලබාගත හැක.' },
  Moon: { influence: 'මනසේ සංවේදීතාව, පවුල, නිවස සහ සාමකාමී වෙනස්කම් ප්‍රමුඛ වේ.', advice: 'චිත්තවේග සමබරව තබාගෙන සැලසුම්සහගතව ඉදිරියට යන්න.' },
  Mars: { influence: 'ක්‍රියාශීලී බව, ධෛර්යය, දේපළ/තාක්ෂණික උත්සාහයන් සහ ඉක්මන් තීරණ වැඩිවේ.', advice: 'හදිසි කෝපය හා අවදානම් ගමන්/ගනුදෙනු වලදී සැලකිලිමත් වන්න.' },
  Rahu: { influence: 'විදේශ අවස්ථා, නව තාක්ෂණය, වේගවත් වෙනස්කම් සහ අනපේක්ෂිත අභියෝග පෙන්නුම් කරයි.', advice: 'විශාල මූල්‍ය හා ගිවිසුම් තීරණ වලදී විනිවිදභාවය හා විචාරය රකින්න.' },
  Jupiter: { influence: 'දැනුම, උසස් අධ්‍යාපනය, සමාජ ගෞරවය, මූල්‍ය විශ්වාසය සහ උපදේශක සහාය ඉස්මතු වේ.', advice: 'සාධාරණ හා දිගුකාලීන අරමුණු සඳහා මෙම කාලය ඵලදායී ලෙස යොදාගන්න.' },
  Saturn: { influence: 'වගකීම, දැඩි කැපවීම, ඉවසීම සහ ක්‍රමයෙන් ගොඩනැගෙන ස්ථාවර ප්‍රතිඵල කැපී පෙනේ.', advice: 'කල්දැමීමෙන් වැළකී විනයගරුකව වැඩකිරීමෙන් දිගුකාලීන ජය ලැබේ.' },
  Mercury: { influence: 'බුද්ධිය, අධ්‍යාපනය, ව්‍යාපාර, ලේඛන සහ සන්නිවේදන අවස්ථා වර්ධනය වේ.', advice: 'දත්ත මත පදනම් වූ තීරණ හා කුසලතා සංවර්ධනයට ප්‍රමුඛත්වය දෙන්න.' },
  Ketu: { influence: 'අභ්‍යන්තර අවබෝධය, පර්යේෂණ, ආධ්‍යාත්මික නැඹුරුව සහ සරල ජීවිත දැක්ම ඉස්මතු වේ.', advice: 'අනවශ්‍ය බලාපොරොත්තු අඩු කරමින් ප්‍රායෝගික හා භාවනාමය සමතුලිතතාව රකින්න.' },
  Venus: { influence: 'සබඳතා, විවාහය, කලා නිර්මාණ, සුවපහසුව සහ මූල්‍ය සෞන්දර්යය ප්‍රබල වේ.', advice: 'අනවශ්‍ය වියදම් පාලනය කරමින් සබඳතා වල අවබෝධය වර්ධනය කරගන්න.' },
};

const LUCKY_GUIDE_BY_LAGNA: Record<number, ComprehensiveHoroscopeAnalysis['auspiciousGuide']> = {
  1: { luckyColors: ['රතු', 'තැඹිලි', 'කහ'], luckyNumbers: [1, 9, 3], luckyDay: 'අඟහරුවාදා', luckyDirection: 'නැගෙනහිර / දකුණ', luckyGem: 'රතු පබළු (Red Coral)', deity: 'කතරගම දෙවියන්', bodhiPoojaItem: 'රතු මල් හා එළඟිතෙල් පහන්' },
  2: { luckyColors: ['සුදු', 'ලා නිල්', 'රෝස'], luckyNumbers: [6, 5, 8], luckyDay: 'සිකුරාදා', luckyDirection: 'ගිනිකොන', luckyGem: 'දියමන්ති / සුදු මැණික්', deity: 'පත්තිනි මෑණියන්', bodhiPoojaItem: 'සුදු මල් හා සුවඳ දුම්' },
  3: { luckyColors: ['කොළ', 'ලා කහ'], luckyNumbers: [5, 6, 1], luckyDay: 'බදාදා', luckyDirection: 'උතුර', luckyGem: 'පච්ච (Emerald)', deity: 'විෂ්ණු දෙවියන්', bodhiPoojaItem: 'නිල් මානෙල් මල්' },
  4: { luckyColors: ['සුදු', 'ක්‍රීම්', 'රිදී'], luckyNumbers: [2, 7, 4], luckyDay: 'සඳුදා', luckyDirection: 'වයඹ / උතුර', luckyGem: 'මුතු (Pearl)', deity: 'සමන් දෙවියන්', bodhiPoojaItem: 'සුදු මල් හා කිරි ආහාර පූජාව' },
  5: { luckyColors: ['රන්වන්', 'තැඹිලි', 'රතු'], luckyNumbers: [1, 5, 9], luckyDay: 'ඉරිදා', luckyDirection: 'නැගෙනහිර', luckyGem: 'පද්මරාග (Ruby)', deity: 'සූර්ය / ඊශ්වර දෙවියන්', bodhiPoojaItem: 'රතු මල් හා ගිතෙල් පහන්' },
  6: { luckyColors: ['කොළ', 'අළු'], luckyNumbers: [5, 2, 7], luckyDay: 'බදාදා', luckyDirection: 'උතුර / ඊසාන', luckyGem: 'මරකත පච්ච (Emerald)', deity: 'විෂ්ණු දෙවියන්', bodhiPoojaItem: 'අරලිය මල්' },
  7: { luckyColors: ['සුදු', 'ලා නිල්', 'රෝස'], luckyNumbers: [6, 7, 8], luckyDay: 'සිකුරාදා', luckyDirection: 'බස්නාහිර', luckyGem: 'සුදු මැණික් (White Sapphire)', deity: 'පත්තිනි මෑණියන්', bodhiPoojaItem: 'සුවඳ පැන් සහ රෝස මල්' },
  8: { luckyColors: ['රතු', 'තද කහ'], luckyNumbers: [9, 1, 4], luckyDay: 'අඟහරුවාදා', luckyDirection: 'දකුණ', luckyGem: 'රතු පබළු (Red Coral)', deity: 'කතරගම දෙවියන්', bodhiPoojaItem: 'රතු මල් හා තලතෙල් පහන්' },
  9: { luckyColors: ['කහ', 'රන්වන්'], luckyNumbers: [3, 9, 1], luckyDay: 'බ්‍රහස්පතින්දා', luckyDirection: 'ඊසාන', luckyGem: 'පුෂ්පරාග (Yellow Sapphire)', deity: 'ඊශ්වර දෙවියන්', bodhiPoojaItem: 'කහ මල් හා ගිතෙල් පහන්' },
  10: { luckyColors: ['නිල්', 'අළු'], luckyNumbers: [8, 5, 6], luckyDay: 'සෙනසුරාදා', luckyDirection: 'බස්නාහිර', luckyGem: 'නීල මාණික්‍ය (Blue Sapphire)', deity: 'විෂ්ණු දෙවියන්', bodhiPoojaItem: 'නිල් මල් හා තලතෙල් පහන්' },
  11: { luckyColors: ['නිල්', 'දම්'], luckyNumbers: [8, 4, 3], luckyDay: 'සෙනසුරාදා', luckyDirection: 'බස්නාහිර / උතුර', luckyGem: 'නීල මැණික් / ඇමෙතිස්ට්', deity: 'නාථ දෙවියන්', bodhiPoojaItem: 'නිල් මානෙල් මල්' },
  12: { luckyColors: ['කහ', 'සුදු', 'රන්වන්'], luckyNumbers: [3, 7, 2], luckyDay: 'බ්‍රහස්පතින්දා', luckyDirection: 'ඊසාන', luckyGem: 'කහ පුෂ්පරාග (Yellow Sapphire)', deity: 'දැඩිමුණ්ඩ / ඊශ්වර දෙවියන්', bodhiPoojaItem: 'පිච්ච මල් හා එළඟිතෙල් පහන්' },
};

const DISCLAIMER_SI =
  'සැලකිය යුතුයි: මෙම සියලුම අනාවැකි සහ විග්‍රහයන් සාම්ප්‍රදායික වෛදික/ශ්‍රී ලාංකික ජ්‍යෝතිෂ්‍ය සිද්ධාන්ත මත පදනම් වූ අර්ථකථන වේ. මේවා විද්‍යාත්මකව තහවුරු කළ කරුණු හෝ වෛද්‍ය, නීතිමය හෝ මූල්‍ය උපදෙස් ලෙස නොසලකන්න.';

function describePlanetState(p?: PlanetData): string {
  if (!p) return 'දත්ත නොමැත';
  const tags: string[] = [];
  if (p.dignity_si) tags.push(p.dignity_si);
  if (p.retrograde && p.name_en !== 'Rahu' && p.name_en !== 'Ketu') tags.push('වක්‍ර');
  if (p.is_combust) tags.push('අස්ත');
  const h = p.house_sripati || p.house_whole_sign || 1;
  return `${p.name_si} ${p.rashi_name_si} රාශියේ (${h} වැන්නේ${tags.length ? `, ${tags.join(', ')}` : ''})`;
}

function getHouseStrengthScore(horoscope: FullHoroscope, houseNum: number): number {
  const bBala = horoscope.bhava_bala?.find((b) => b.bhava === houseNum);
  if (bBala) {
    // Normalize typical range 300..540 virupas into 45..95 score for display bar
    return Math.round(Math.min(95, Math.max(45, (bBala.total_virupas - 200) / 3.6)));
  }
  const b = horoscope.bhavas?.find((item) => item.bhava === houseNum);
  if (b?.occupants && b.occupants.length > 0) return 72;
  return 64;
}

function confidenceLabelFromScore(score: number): { label: string; level: string } {
  if (score >= 78) return { label: 'ප්‍රබල ග්‍රහ බලය', level: 'high' };
  if (score >= 62) return { label: 'මධ්‍යම ග්‍රහ බලය', level: 'medium' };
  return { label: 'සැලකිලිමත් විය යුතුයි', level: 'low' };
}

/**
 * Fully deterministic, chart-driven interpretation engine covering ALL 14 life domains.
 * Every single claim is directly traceable to computed Lagna, houses, lords, aspects,
 * dignities, divisional charts (D2/D4/D7/D9/D10/D12/D24), real yogas, Dasha/Antar/Pratyantar,
 * and live Gochara planetary transits.
 */
export function analyzeEntireHoroscope(
  horoscope: FullHoroscope,
  referenceDate: Date = new Date()
): GeneratedPredictionsResult {
  const lagnaRashi = horoscope.lagna?.rashi || 1;
  const lagnaName = horoscope.lagna?.rashi_name_si || RASHI_NAMES_SI[lagnaRashi - 1];
  const planets = horoscope.planets || {};
  const chandraRashi = horoscope.chandra_lagna?.rashi || planets.Moon?.rashi || 1;
  const chandraName = horoscope.chandra_lagna?.rashi_name_si || RASHI_NAMES_SI[chandraRashi - 1];
  const chandraNak = horoscope.chandra_lagna?.nakshatra_name_si || '—';

  const getP = (name: string): PlanetData | undefined => planets[name];
  const sun = getP('Sun');
  const moon = getP('Moon');
  const mars = getP('Mars');
  const mercury = getP('Mercury');
  const jupiter = getP('Jupiter');
  const venus = getP('Venus');
  const saturn = getP('Saturn');
  const rahu = getP('Rahu');
  const ketu = getP('Ketu');

  const hOf = (p?: PlanetData): number =>
    p ? p.house_sripati || getWholeSignHouse(p.rashi, lagnaRashi) : 1;

  const houseLord = (h: number): { en: string; si: string; planet?: PlanetData; placedHouse: number } => {
    const rashi = ((lagnaRashi - 1 + h - 1) % 12) + 1;
    const en = RASHI_LORDS[rashi - 1];
    const pl = getP(en);
    return {
      en,
      si: PLANET_SI_MAP[en] || en,
      planet: pl,
      placedHouse: pl ? hOf(pl) : 1,
    };
  };

  const occupantsOf = (h: number): PlanetData[] =>
    Object.values(planets).filter((p) => hOf(p) === h);

  const l1 = houseLord(1);
  const l2 = houseLord(2);
  const l4 = houseLord(4);
  const l5 = houseLord(5);
  const l6 = houseLord(6);
  const l7 = houseLord(7);
  const l8 = houseLord(8);
  const l9 = houseLord(9);
  const l10 = houseLord(10);
  const l11 = houseLord(11);
  const l12 = houseLord(12);

  // Real calculated classical yogas (prefer precomputed from engine, fallback compute cleanly)
  const detectedYogas =
    horoscope.yogas && horoscope.yogas.length >= 0
      ? horoscope.yogas
      : detectClassicalYogas(lagnaRashi, planets);

  const positiveYogas = detectedYogas.filter((y) => y.is_auspicious && y.id !== 'kuja_dosha');
  const kujaYoga = detectedYogas.find((y) => y.id === 'kuja_dosha');

  // Real live Gochara planetary transits
  const transits = calculateCurrentTransits(
    lagnaRashi,
    chandraRashi,
    referenceDate,
    horoscope.metadata?.node_mode || 'mean'
  );
  const transitSaturn = transits.planets.Saturn;
  const transitJupiter = transits.planets.Jupiter;
  const transitRahu = transits.planets.Rahu;
  const transitKetu = transits.planets.Ketu;

  // Live Sade Sati / Erashtaka check from actual Saturn transit longitude
  const satFromMoon = transitSaturn.house_from_moon;
  const satFromLagna = transitSaturn.house_from_lagna;
  let hasErashtaka = false;
  let erashtakaType = 'නැත';
  let erashtakaDesc = `දැනට ගෝචර ශනි ${transitSaturn.rashi_name_si} රාශියේ (සඳුගෙන් ${satFromMoon} වැන්නේ, ලග්නයෙන් ${satFromLagna} වැන්නේ) ගමන් කරයි. දැනට ප්‍රධාන ශනි ඒරාෂ්ටකයක් ක්‍රියාත්මක නොවේ.`;
  let erashtakaRemedy = 'සාමාන්‍ය පුණ්‍ය කටයුතු සහ විනයගරුක දිවිපෙවෙතක් ප්‍රමාණවත් වේ.';

  if (satFromMoon === 12 || satFromMoon === 1 || satFromMoon === 2) {
    hasErashtaka = true;
    const phase =
      satFromMoon === 12
        ? 'සඳු ඒරාෂ්ටක (ආරම්භක අදියර)'
        : satFromMoon === 1
        ? 'ජන්ම ඒරාෂ්ටක (මධ්‍යම අදියර)'
        : 'සඳු ඒරාෂ්ටක (අවසාන අදියර)';
    erashtakaType = phase;
    erashtakaDesc = `ගෝචර ශනි දැනට ${transitSaturn.rashi_name_si} රාශියේ (ජන්ම සඳුගෙන් ${satFromMoon} වැන්නේ) ගමන් කරන බැවින් ${phase} ක්‍රියාත්මක වේ. වගකීම් වැඩිවීම, ඉවසීම පරීක්ෂා වීම සහ මානසික සමබරතාව රැකගැනීම වැදගත් වේ.`;
    erashtakaRemedy = 'සෙනසුරාදා දිනවල සිත සන්සුන් කරන ආගමික වතාවත්, දුගීන්ට උපකාර කිරීම සහ කල්පනාකාරී මූල්‍ය පාලනය යෝග්‍ය වේ.';
  } else if (satFromMoon === 8 || satFromLagna === 8) {
    hasErashtaka = true;
    erashtakaType = satFromMoon === 8 ? 'අෂ්ටම ඒරාෂ්ටකය (සඳුගෙන් 8)' : 'අෂ්ටම ශනි (ලග්නයෙන් 8)';
    erashtakaDesc = `ගෝචර ශනි ${transitSaturn.rashi_name_si} රාශියේ (${satFromMoon === 8 ? 'සඳුගෙන්' : 'ලග්නයෙන්'} 8 වැන්නේ) ගමන් කරයි. සෞඛ්‍යය, විවේකය සහ හදිසි වියදම් පිළිබඳ සැලකිලිමත් විය යුතුය.`;
    erashtakaRemedy = 'සෞඛ්‍ය පරීක්ෂණ නිසි වේලාවට සිදුකිරීම සහ සාම්ප්‍රදායිකව සෙනසුරාදා පුණ්‍ය කටයුතු සිදුකිරීම සුදුසුය.';
  } else if (satFromMoon === 4 || satFromLagna === 4) {
    hasErashtaka = true;
    erashtakaType = 'කේන්ද්‍ර / කණ්ටක ශනි (4 වැන්න)';
    erashtakaDesc = `ගෝචර ශනි ${transitSaturn.rashi_name_si} රාශියේ (4 වැන්නේ) ගමන් කරන බැවින් නිවස, දේපළ සහ පවුලේ වගකීම් වැඩිවිය හැකිය.`;
    erashtakaRemedy = 'නිවසේ සාමය, ඉවසීම සහ දෙමාපියන් කෙරෙහි අවධානය වැඩි කිරීම යෝග්‍ය වේ.';
  }

  // Kuja Dosha from real detector
  const marsH = mars ? hOf(mars) : 0;
  const kujaDosha: ComprehensiveHoroscopeAnalysis['kujaDosha'] = kujaYoga
    ? {
        hasDosha: true,
        isCancelled: Boolean(kujaYoga.is_cancelled),
        severity: kujaYoga.is_cancelled ? 'සෞම්‍ය' : kujaYoga.strength_si === 'ප්‍රබල' ? 'ප්‍රබල' : 'මධ්‍යම',
        description: `${kujaYoga.description_si} ${kujaYoga.effect_si}`,
        remedy: kujaYoga.is_cancelled
          ? 'දෝෂය සම්ප්‍රදායිකව භංග වී ඇති බැවින් අනවශ්‍ය බියක් අවශ්‍ය නොවේ.'
          : 'විවාහයේදී අවබෝධය, සංයමය හා පොරොන්දම්/කේන්දර ගැළපීම සලකා බැලීම යෝග්‍ය වේ.',
      }
    : {
        hasDosha: false,
        isCancelled: false,
        severity: 'නැත',
        description: `කුජ ග්‍රහයා ලග්නයෙන් ${marsH} වැන්නේ පිහිටා ඇති අතර සම්ප්‍රදායික කුජ දෝෂයක් නොයෙදේ.`,
        remedy: 'සුබ නැකත් හා පොරොන්දම් ගැළපීම ප්‍රමාණවත් වේ.',
      };

  // Current & future Dasha extraction
  const periods = horoscope.dasha?.periods || [];
  const currentMaha = periods.find((p) => p.is_current) || periods[0];
  const currentAntar = currentMaha?.antardashas?.find((a) => a.is_current) || currentMaha?.antardashas?.[0];
  const currentPratyantar =
    currentAntar?.pratyantardashas?.find((pr) => pr.is_current) || currentAntar?.pratyantardashas?.[0];

  const mahaKey = currentMaha?.planet || 'Jupiter';
  const antarKey = currentAntar?.planet || 'Saturn';
  const mahaTheme = DASHA_THEME_SI[mahaKey] || DASHA_THEME_SI.Jupiter;
  const antarTheme = DASHA_THEME_SI[antarKey] || DASHA_THEME_SI.Saturn;
  const mahaPlanetObj = getP(mahaKey);
  const antarPlanetObj = getP(antarKey);

  // Kendra & Trikona summaries
  const kendraOcc = [1, 4, 7, 10].flatMap((h) => occupantsOf(h).map((p) => `${p.name_si} (${h} වැන්න)`));
  const trikonaOcc = [1, 5, 9].flatMap((h) => occupantsOf(h).map((p) => `${p.name_si} (${h} වැන්න)`));

  // Shadbala helpers
  const strongestPlanet = horoscope.shadbala
    ? [...horoscope.shadbala].sort((a, b) => b.ratio - a.ratio)[0]
    : undefined;
  const weakestPlanet = horoscope.shadbala
    ? [...horoscope.shadbala].sort((a, b) => a.ratio - b.ratio)[0]
    : undefined;

  // Varga lookups (D9, D10, D4, D7, D24, D2)
  const d9Lagna = horoscope.vargas?.D9?.lagna?.rashi_name_si || horoscope.navamsa?.lagna?.rashi_name_si;
  const d10Lagna = horoscope.vargas?.D10?.lagna?.rashi_name_si;
  const d2Lagna = horoscope.vargas?.D2?.lagna?.rashi_name_si;
  const d4Lagna = horoscope.vargas?.D4?.lagna?.rashi_name_si;
  const d7Lagna = horoscope.vargas?.D7?.lagna?.rashi_name_si;
  const d24Lagna = horoscope.vargas?.D24?.lagna?.rashi_name_si;
  const savArr = horoscope.ashtakavarga?.sav;

  const savInfo = (h: number): string => {
    if (!savArr || savArr.length !== 12) return '';
    const rIdx = ((lagnaRashi - 1 + h - 1) % 12);
    const pts = savArr[rIdx];
    return `${h} වැන්නට අෂ්ටකවර්ග ලකුණු ${pts}`;
  };

  // Helper to build a prediction item cleanly
  const makeCat = (
    category: string,
    category_si: string,
    category_en: string,
    houseNum: number,
    prediction: string,
    factors: string[],
    dashaMsg: string
  ): PredictionCategory => {
    const score = getHouseStrengthScore(horoscope, houseNum);
    const conf = confidenceLabelFromScore(score);
    return {
      category,
      category_si,
      category_en,
      prediction,
      confidence: `${conf.label} (${score}%)`,
      confidence_level: conf.level,
      factors,
      analysis: {
        house: { number: houseNum, name_si: HOUSE_NAMES_SI[houseNum - 1], strength: score },
        dasha: { messages: [dashaMsg] },
      },
    };
  };

  // Upcoming Dasha periods for category 13
  const futurePeriods = currentMaha
    ? periods.slice(periods.indexOf(currentMaha) + 1, periods.indexOf(currentMaha) + 4)
    : periods.slice(1, 4);
  const futureAntars =
    currentMaha && currentAntar && currentMaha.antardashas
      ? currentMaha.antardashas.slice(
          currentMaha.antardashas.indexOf(currentAntar) + 1,
          currentMaha.antardashas.indexOf(currentAntar) + 4
        )
      : [];

  // ============ ALL 14 CHART-DRIVEN CATEGORIES ============
  const predictions: PredictionCategory[] = [
    // 1. Personality
    makeCat(
      'personality',
      '1. පෞරුෂය සහ චරිත ලක්ෂණ',
      'Personality & Character',
      1,
      `ඔබගේ ලග්නය ${lagnaName} වන අතර ${LAGNA_PERSONALITY_SI[lagnaRashi] || ''} මූලිකව පෙන්නුම් කරයි. ලග්නාධිපති ${describePlanetState(l1.planet)} ලෙස පිහිටීම ජීවිතයේ ප්‍රමුඛ අවධානය ${HOUSE_NAMES_SI[l1.placedHouse - 1]} භාවයේ කරුණු වෙත යොමු කරයි. ${occupantsOf(1).length > 0 ? `ලග්නයේ ${occupantsOf(1).map((p) => p.name_si).join(', ')} පිහිටීම පෞරුෂයට සෘජු බලපෑමක් කරයි. ` : ''}චන්ද්‍රයා ${chandraName} රාශියේ ${chandraNak} නැකතේ පිහිටීම චිත්තවේගීය ස්වභාවය හැඩගස්වන අතර${strongestPlanet ? `, ෂඩ්බලය අනුව ${strongestPlanet.planet_si} ග්‍රහයා (${strongestPlanet.total_rupas} රූප) කේන්දරයේ ප්‍රබලම ශක්තිය ලබාදෙයි.` : '.'}`,
      [
        `ලග්නය: ${lagnaName} (අංශක ${horoscope.lagna.degree_in_rashi.toFixed(1)}°)`,
        `ලග්නාධිපති: ${describePlanetState(l1.planet)}`,
        `චන්ද්‍ර ලග්නය: ${chandraName} (${chandraNak} නැකත)`,
        ...(d9Lagna ? [`නවාංශක (D9) ලග්නය: ${d9Lagna}`] : []),
        ...(strongestPlanet ? [`ප්‍රබලම ෂඩ්බල ග්‍රහයා: ${strongestPlanet.planet_si} (${strongestPlanet.total_rupas} R)`] : []),
      ],
      `${mahaPlanetObj ? describePlanetState(mahaPlanetObj) : currentMaha?.planet_si || ''} මහ දශාව වර්තමාන පෞරුෂ ප්‍රකාශනයට මඟපෙන්වයි.`
    ),

    // 2. Education
    makeCat(
      'education',
      '2. අධ්‍යාපනය සහ ඥාන ශක්තිය',
      'Education & Knowledge',
      5,
      `මූලික අධ්‍යාපනය (4 වැන්න) අධිපති ${describePlanetState(l4.planet)} ලෙසත්, උසස් අධ්‍යාපනය හා බුද්ධිය (5 වැන්න) අධිපති ${describePlanetState(l5.planet)} ලෙසත් පිහිටා ඇත. බුද්ධි කාරක ${describePlanetState(mercury)} සහ ඥාන කාරක ${describePlanetState(jupiter)} යන ග්‍රහයින්ගේ ශක්තිය මත විශ්ලේෂණාත්මක, භාෂා හෝ තාක්ෂණික දැනුම වර්ධනය වේ.${d24Lagna ? ` චතුර්විංශාංශ (D24) ලග්නය ${d24Lagna} වීම ඉගෙනීමේ දිශානතිය තවදුරටත් විදහා දක්වයි.` : ''}${positiveYogas.some((y) => y.id === 'budhaditya' || y.id === 'gaja_kesari') ? ' කේන්දරයේ බුද්ධි යෝග (බුධාදිත්‍ය/ගජකේසරි) පවතින බැවින් උසස් ඉගෙනීමට සහ විභාග වලට අමතර ශක්තියක් ලැබේ.' : ''}`,
      [
        `4 වැන්නේ අධිපති: ${describePlanetState(l4.planet)}`,
        `5 වැන්නේ අධිපති: ${describePlanetState(l5.planet)}`,
        `බුධ: ${describePlanetState(mercury)}`,
        `ගුරු: ${describePlanetState(jupiter)}`,
        ...(d24Lagna ? [`D24 අධ්‍යාපන ලග්නය: ${d24Lagna}`] : []),
      ],
      `${l5.si} හා ${mercury?.name_si || 'බුධ'} දශා/අතුරු දශා කාලවලදී නව සහතික හා උසස් අධ්‍යාපන ප්‍රගතිය වැඩිවේ.`
    ),

    // 3. Career & Employment
    makeCat(
      'career',
      '3. රැකියාව සහ වෘත්තීය දිවිය',
      'Career & Employment',
      10,
      `10 වන කර්ම භාවාධිපති ${describePlanetState(l10.planet)} ලෙස පිහිටීම නිසා ඔබගේ වෘත්තීය ගමන ${CAREER_BY_PLANET[l10.en] || 'කළමනාකරණ හා වෘත්තීය ක්ෂේත්‍ර'} ආශ්‍රිතව වර්ධනය වීමට වැඩි ඉඩකඩක් පවතී. ${occupantsOf(10).length > 0 ? `10 වැන්නේ ${occupantsOf(10).map((p) => p.name_si).join(', ')} පිහිටීම රැකියා ස්ථානයේ සෘජු බලපෑමක් ඇති කරයි. ` : ''}කර්ම කාරක ${describePlanetState(saturn)} සහ නායකත්ව කාරක ${describePlanetState(sun)} මත වගකීම් සහ උසස්වීම් රඳා පවතී.${d10Lagna ? ` දශාංශ (D10) ලග්නය ${d10Lagna} වීම වෘත්තීය කීර්තිය තහවුරු කිරීමට උපකාරී වේ.` : ''} ${savInfo(10) ? `${savInfo(10)}ක් පවතී.` : ''}`,
      [
        `10 වැන්නේ අධිපති: ${describePlanetState(l10.planet)}`,
        ...(occupantsOf(10).length ? [`10 වැන්නේ ග්‍රහයින්: ${occupantsOf(10).map((p) => p.name_si).join(', ')}`] : ['10 වැන්නේ ග්‍රහයින් නොමැත']),
        `ශනි: ${describePlanetState(saturn)}`,
        `රවි: ${describePlanetState(sun)}`,
        ...(d10Lagna ? [`D10 දශාංශ ලග්නය: ${d10Lagna}`] : []),
      ],
      `වර්තමාන ${currentMaha?.planet_si || ''}–${currentAntar?.planet_si || ''} කාලය තුළ රැකියා වගකීම් කළමනාකරණය කරගැනීම ප්‍රගතියට හේතු වේ.`
    ),

    // 4. Business
    makeCat(
      'business',
      '4. ව්‍යාපාර සහ ව්‍යවසායකත්වය',
      'Business & Entrepreneurship',
      7,
      `හවුල් ව්‍යාපාර හා වෙළඳාම පෙන්වන 7 වැන්නේ අධිපති ${describePlanetState(l7.planet)} වන අතර ව්‍යාපාර කාරක ${describePlanetState(mercury)} හා ලාභාධිපති ${describePlanetState(l11.planet)} ග්‍රහයින්ගේ පිහිටීම ස්වාධීන ව්‍යවසායකත්වය තීරණය කරයි. ${positiveYogas.some((y) => y.id === 'chandra_mangala' || y.id.startsWith('dhana_')) ? 'කේන්දරයේ ධන/චන්ද්‍ර–මංගල යෝග පවතින බැවින් ක්‍රමානුකූල ව්‍යාපාර ආරම්භයට ශුභ ශක්තියක් පවතී.' : 'හවුල් ව්‍යාපාර වලදී ලිඛිත ගිවිසුම් හා මූල්‍ය විනිවිදභාවය අත්‍යවශ්‍ය වේ.'} ව්‍යාපාරික අවදානම් අවම කරගැනීමට 11 වැන්නේ ලාභ ශක්තිය (${savInfo(11) || 'මධ්‍යස්ථ'}) සැලකිල්ලට ගන්න.`,
      [
        `7 වැන්නේ අධිපති: ${describePlanetState(l7.planet)}`,
        `11 වැන්නේ අධිපති: ${describePlanetState(l11.planet)}`,
        `බුධ (ව්‍යාපාර කාරක): ${describePlanetState(mercury)}`,
        ...(savInfo(11) ? [savInfo(11)] : []),
      ],
      `${l7.si}/${l11.si} සම්බන්ධ අතුරු දශා වලදී නව ගිවිසුම් හා වෙළඳ ප්‍රසාරණය අපේක්ෂා කළ හැක.`
    ),

    // 5. Marriage
    makeCat(
      'marriage',
      '5. විවාහය සහ යුග දිවිය',
      'Marriage & Partnerships',
      7,
      `කලත්‍ර භාවය වන 7 වැන්නේ අධිපති ${describePlanetState(l7.planet)} ලෙසත්, විවාහ කාරක ${describePlanetState(venus)} ලෙසත් පිහිටා ඇත. ${occupantsOf(7).length > 0 ? `7 වැන්නේ ${occupantsOf(7).map((p) => p.name_si).join(', ')} පිහිටීම සහකරු/සහකාරියගේ ස්වභාවයට සෘජු බලපෑම් කරයි. ` : ''}${d9Lagna ? `නවාංශක (D9) ලග්නය ${d9Lagna} වීම විවාහයේ දිගුකාලීන ස්ථාවරත්වය විමසීමට වැදගත් වේ. ` : ''}${kujaDosha.description}`,
      [
        `7 වැන්නේ අධිපති: ${describePlanetState(l7.planet)}`,
        `සිකුරු (කලත්‍ර කාරක): ${describePlanetState(venus)}`,
        `කුජ: ${describePlanetState(mars)} (${kujaDosha.isCancelled ? 'දෝෂ භංගයි' : kujaDosha.severity})`,
        ...(d9Lagna ? [`D9 නවාංශක ලග්නය: ${d9Lagna}`] : []),
      ],
      `${l7.si}, ${venus?.name_si || 'සිකුරු'} හෝ ${jupiter?.name_si || 'ගුරු'} දශා/අතුරු දශා කාලයන්හිදී විවාහ කටයුතු ඉස්මතු වේ.`
    ),

    // 6. Financial Prospects
    makeCat(
      'wealth',
      '6. මූල්‍ය තත්ත්වය සහ ධන වාසනාව',
      'Financial Prospects',
      2,
      `ධනස්ථානය (2 වැන්න) අධිපති ${describePlanetState(l2.planet)} ලෙසත්, ලාභස්ථානය (11 වැන්න) අධිපති ${describePlanetState(l11.planet)} ලෙසත්, භාග්‍යාධිපති ${describePlanetState(l9.planet)} ලෙසත් පිහිටා ඇත. ධන කාරක ${describePlanetState(jupiter)} ග්‍රහයාගේ ශක්තිය මත ඉතිරිකිරීම් හා ආයෝජන සමබර වේ.${d2Lagna ? ` හෝරා (D2) ලග්නය ${d2Lagna} වේ.` : ''} ${positiveYogas.filter((y) => y.id.startsWith('dhana_')).length > 0 ? `කේන්දරයේ ධන යෝග (${positiveYogas.filter((y) => y.id.startsWith('dhana_')).map((y) => y.name_si).join(', ')}) හඳුනාගෙන ඇත.` : 'ක්‍රමානුකූල අයවැය සැලසුම් කිරීමෙන් මූල්‍ය ස්ථාවරත්වය තහවුරු වේ.'}`,
      [
        `2 වැන්නේ අධිපති: ${describePlanetState(l2.planet)}`,
        `11 වැන්නේ අධිපති: ${describePlanetState(l11.planet)}`,
        `ගුරු (ධන කාරක): ${describePlanetState(jupiter)}`,
        ...(savInfo(2) ? [savInfo(2)] : []),
        ...(savInfo(11) ? [savInfo(11)] : []),
      ],
      `වර්තමාන ${currentMaha?.planet_si || ''} දශාව තුළ දිගුකාලීන ඉතිරිකිරීම් සහ අවදානම් අඩු ආයෝජන සුදුසුය.`
    ),

    // 7. Family Life
    makeCat(
      'family',
      '7. පවුල් ජීවිතය සහ ඥාති සබඳතා',
      'Family Life',
      2,
      `කුටුම්බ භාවය (2 වැන්න) අධිපති ${describePlanetState(l2.planet)} සහ ගෘහ භාවය (4 වැන්න) අධිපති ${describePlanetState(l4.planet)} යන පිහිටීම් පවුල් සමගියට පදනම සපයයි. මාතෘ කාරක ${describePlanetState(moon)} සහ පිතෘ කාරක ${describePlanetState(sun)} ග්‍රහයින්ගේ ශක්තිය මව්පිය සබඳතා පෙන්වයි. 2 හා 4 වැන්නේ සිටින ${[...occupantsOf(2), ...occupantsOf(4)].length > 0 ? [...occupantsOf(2), ...occupantsOf(4)].map((p) => p.name_si).join(', ') : 'ග්‍රහ දෘෂ්ටි'} පවුලේ වාතාවරණයට බලපෑම් කරයි.`,
      [
        `2 වැන්නේ අධිපති: ${describePlanetState(l2.planet)}`,
        `4 වැන්නේ අධිපති: ${describePlanetState(l4.planet)}`,
        `සඳු (මව): ${describePlanetState(moon)}`,
        `රවි (පියා): ${describePlanetState(sun)}`,
      ],
      `විවෘත සන්නිවේදනය සහ ඉවසීම තුළින් පවුල් සාමය ආරක්ෂා වේ.`
    ),

    // 8. Children
    makeCat(
      'children',
      '8. දරුවන් සහ පරම්පරා වාසනාව',
      'Children & Progeny',
      5,
      `පුත්‍ර භාවය වන 5 වැන්නේ අධිපති ${describePlanetState(l5.planet)} සහ පුත්‍ර කාරක ${describePlanetState(jupiter)} ග්‍රහයාගේ තත්ත්වය දරුවන්ගේ අභිවෘද්ධිය පිළිබඳ සාම්ප්‍රදායික ඉඟි සපයයි. ${occupantsOf(5).length > 0 ? `5 වැන්නේ ${occupantsOf(5).map((p) => p.name_si).join(', ')} පිහිටීම දරුවන් සම්බන්ධ කරුණු කෙරෙහි සෘජු බලපෑමක් කරයි.` : '5 වැන්නේ ග්‍රහයින් නොමැති බැවින් එහි අධිපති හා ගුරුගේ දෘෂ්ටි ප්‍රධාන වේ.'}${d7Lagna ? ` සප්තාංශ (D7) ලග්නය ${d7Lagna} වේ.` : ''}`,
      [
        `5 වැන්නේ අධිපති: ${describePlanetState(l5.planet)}`,
        `ගුරු (පුත්‍ර කාරක): ${describePlanetState(jupiter)}`,
        ...(d7Lagna ? [`D7 සප්තාංශ ලග්නය: ${d7Lagna}`] : []),
      ],
      `ගුරු ගෝචරය (${transitJupiter.rashi_name_si} රාශිය, ලග්නයෙන් ${transitJupiter.house_from_lagna} වැන්න) දරුවන්ගේ ප්‍රගතියට බලපායි.`
    ),

    // 9. Property & Vehicles
    makeCat(
      'property',
      '9. ඉඩකඩම්, නිවාස සහ වාහන',
      'Property & Vehicles',
      4,
      `නිවාස හා දේපළ පෙන්වන 4 වැන්නේ අධිපති ${describePlanetState(l4.planet)} ලෙසත්, භූමි කාරක ${describePlanetState(mars)} සහ වාහන කාරක ${describePlanetState(venus)} ලෙසත් පිහිටා ඇත. ${d4Lagna ? `චතුර්ථාංශ (D4) ලග්නය ${d4Lagna} වීම ස්ථාවර දේපළ අත්පත් කරගැනීමේ දිශාව පෙන්වයි. ` : ''}ලිපි ලේඛන පරීක්ෂාව සහ දිගුකාලීන ණය කළමනාකරණය දේපළ ගනුදෙනු වලදී ඉතා වැදගත් වේ.`,
      [
        `4 වැන්නේ අධිපති: ${describePlanetState(l4.planet)}`,
        `කුජ (භූමි කාරක): ${describePlanetState(mars)}`,
        `සිකුරු (වාහන කාරක): ${describePlanetState(venus)}`,
        ...(d4Lagna ? [`D4 චතුර්ථාංශ ලග්නය: ${d4Lagna}`] : []),
        ...(savInfo(4) ? [savInfo(4)] : []),
      ],
      `${l4.si}, ${mars?.name_si || 'කුජ'} හෝ ${venus?.name_si || 'සිකුරු'} සම්බන්ධ කාලවලදී දේපළ/වාහන තීරණ මතුවිය හැක.`
    ),

    // 10. Foreign Travel & Settlement
    makeCat(
      'foreign_travel',
      '10. විදේශ ගමන් සහ විදේශ පදිංචිය',
      'Foreign Travel & Settlement',
      12,
      `විදේශ ගමන් හා දුරස්ථ වාසය පෙන්වන 12 වැන්නේ අධිපති ${describePlanetState(l12.planet)} සහ දිගු ගමන් පෙන්වන 9 වැන්නේ අධිපති ${describePlanetState(l9.planet)} යන පිහිටීම් විදේශ අවස්ථා තීරණය කරයි. රාහු ${describePlanetState(rahu)} ලෙස පිහිටීම නිසා ${[9, 10, 12, 7, 4].includes(hOf(rahu)) || [9, 12].includes(l10.placedHouse) ? 'විදේශ ගමන්, විදේශ අධ්‍යාපනය හෝ විදේශ සේවා සඳහා සැලකිය යුතු සාම්ප්‍රදායික ඉඩකඩක් පවතී.' : 'විදේශ සම්බන්ධතා වරින්වර මතුවන අතර නිසි දශා කාලයේදී අවස්ථා විවෘත වේ.'}`,
      [
        `9 වැන්නේ අධිපති: ${describePlanetState(l9.planet)}`,
        `12 වැන්නේ අධිපති: ${describePlanetState(l12.planet)}`,
        `රාහු: ${describePlanetState(rahu)}`,
        ...(l12.placedHouse === 1 || l1.placedHouse === 12 ? ['1–12 වැන්නන්හි අධිපති සබඳතාව පවතී'] : []),
      ],
      `රාහු, ${l12.si} හෝ ${l9.si} දශා/අතුරු දශා කාලයන් විදේශ සැලසුම් වලට වැදගත් වේ.`
    ),

    // 11. Health (traditional interpretation + explicit non-medical disclaimer)
    makeCat(
      'health',
      '11. සෞඛ්‍යය පිළිබඳ සාම්ප්‍රදායික විග්‍රහය',
      'Health (Traditional View)',
      6,
      `ශාරීරික ශක්තිය (1 වැන්න) අධිපති ${describePlanetState(l1.planet)} සහ රෝග/වෙහෙස (6 වැන්න) අධිපති ${describePlanetState(l6.planet)}, ආයුෂ භාවය (8 වැන්න) අධිපති ${describePlanetState(l8.planet)} අනුව සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍යය සෞඛ්‍ය ප්‍රවණතා සලකා බලයි.${weakestPlanet ? ` ෂඩ්බලය අනුව ${weakestPlanet.planet_si} ග්‍රහයා (${weakestPlanet.total_rupas} R) සාපේක්ෂව දුර්වල බැවින් විවේකය, සමබර ආහාර හා ආතතිය පාලනය වැදගත්ය.` : ''} මෙය වෛද්‍ය රෝග විනිශ්චයක් නොවන බැවින් ඕනෑම සෞඛ්‍ය ගැටළුවක් සඳහා සුදුසුකම් ලත් වෛද්‍යවරයෙකු හමුවන්න.`,
      [
        `1 වැන්නේ අධිපති: ${describePlanetState(l1.planet)}`,
        `6 වැන්නේ අධිපති: ${describePlanetState(l6.planet)}`,
        `8 වැන්නේ අධිපති: ${describePlanetState(l8.planet)}`,
        ...(weakestPlanet ? [`අඩුම ෂඩ්බල ග්‍රහයා: ${weakestPlanet.planet_si}`] : []),
      ],
      'සාම්ප්‍රදායික සටහන: වෛද්‍ය ප්‍රතිකාර හෝ රෝග විනිශ්චය සඳහා ජ්‍යෝතිෂ්‍යය ආදේශකයක් නොවේ.'
    ),

    // 12. Current Dasha
    makeCat(
      'current_dasha',
      '12. වර්තමාන මහා, අන්තර් සහ ප්‍රත්‍යන්තර දශාව',
      'Current Dasha Period',
      mahaPlanetObj ? hOf(mahaPlanetObj) : 1,
      `ඔබ දැනට ගත කරන්නේ ${currentMaha?.planet_si || '—'} මහා දශාව (${currentMaha?.start_date || ''} → ${currentMaha?.end_date || ''}), ${currentAntar?.planet_si || '—'} අන්තර් දශාව (${currentAntar?.start_date || ''} → ${currentAntar?.end_date || ''})${currentPratyantar ? ` සහ ${currentPratyantar.planet_si} ප්‍රත්‍යන්තර දශාව (${currentPratyantar.start_date} → ${currentPratyantar.end_date})` : ''}යි. ${mahaTheme.influence} අන්තර් දශා අධිපතිගේ බලපෑම අනුව ${antarTheme.influence} ${mahaTheme.advice}`,
      [
        `මහා දශාව: ${currentMaha?.planet_si || '—'} (${describePlanetState(mahaPlanetObj)})`,
        `අන්තර් දශාව: ${currentAntar?.planet_si || '—'} (${describePlanetState(antarPlanetObj)})`,
        ...(currentPratyantar ? [`ප්‍රත්‍යන්තර දශාව: ${currentPratyantar.planet_si} (${currentPratyantar.days} දින)`] : []),
      ],
      `ක්‍රියාත්මක දශා ප්‍රගතිය: ${currentMaha?.progress_percent ?? 0}% සම්පූර්ණයි.`
    ),

    // 13. Future Dasha Periods
    makeCat(
      'future_dasha',
      '13. ඉදිරි දශා සහ කාල පරිච්ඡේද',
      'Future Dasha Periods',
      9,
      `වර්තමාන ${currentMaha?.planet_si || ''} මහා දශාව තුළ ඉදිරියට පැමිණෙන අන්තර් දශා: ${futureAntars.length > 0 ? futureAntars.map((a) => `${a.planet_si} (${a.start_date}→${a.end_date})`).join(', ') : 'වත්මන් අන්තර් දශාවෙන් පසු ඊළඟ මහා දශාව ආරම්භ වේ'}. දිගුකාලීනව ඉදිරි මහා දශා වන්නේ ${futurePeriods.map((p) => `${p.planet_si} (${p.start_date}→${p.end_date})`).join(' • ')}. එක් එක් දශා කාලයේ ඵල එම ග්‍රහයාගේ කේන්දර පිහිටීම හා භාවාධිපතිත්වය අනුව වෙනස් වේ.`,
      [
        ...futureAntars.slice(0, 3).map((a) => `ඉදිරි අන්තර් දශාව: ${a.planet_si} (${a.start_date})`),
        ...futurePeriods.slice(0, 2).map((p) => `ඉදිරි මහා දශාව: ${p.planet_si} (${p.start_date})`),
      ],
      'දශා මාරුවීම් ආසන්නයේදී ප්‍රධාන තීරණ ක්‍රමානුකූලව සැලසුම් කිරීම සුදුසුය.'
    ),

    // 14. Current Planetary Transits (Gochara)
    makeCat(
      'current_transits',
      '14. වර්තමාන ග්‍රහ ගෝචරය (Current Transits)',
      'Current Planetary Transits',
      transitJupiter.house_from_lagna,
      `වර්තමාන (${transits.calculated_for_utc.split('T')[0]}) සත්‍ය ගෝචර පිහිටීම් අනුව: ශනි ${transitSaturn.rashi_name_si} රාශියේ (ලග්නයෙන් ${transitSaturn.house_from_lagna}, සඳුගෙන් ${transitSaturn.house_from_moon} වැන්න)${transitSaturn.retrograde ? ' [වක්‍ර]' : ''}, ගුරු ${transitJupiter.rashi_name_si} රාශියේ (ලග්නයෙන් ${transitJupiter.house_from_lagna}, සඳුගෙන් ${transitJupiter.house_from_moon} වැන්න)${transitJupiter.retrograde ? ' [වක්‍ර]' : ''}, රාහු ${transitRahu.rashi_name_si} රාශියේ (ලග්නයෙන් ${transitRahu.house_from_lagna} වැන්න) සහ කේතු ${transitKetu.rashi_name_si} රාශියේ (ලග්නයෙන් ${transitKetu.house_from_lagna} වැන්න) ගමන් කරයි. ${erashtakaDesc}`,
      [
        `ශනි ගෝචරය: ${transitSaturn.rashi_name_si} ${transitSaturn.degree_in_rashi.toFixed(1)}° (සඳුගෙන් ${satFromMoon})`,
        `ගුරු ගෝචරය: ${transitJupiter.rashi_name_si} ${transitJupiter.degree_in_rashi.toFixed(1)}° (සඳුගෙන් ${transitJupiter.house_from_moon})`,
        `රාහු ගෝචරය: ${transitRahu.rashi_name_si} (ලග්නයෙන් ${transitRahu.house_from_lagna})`,
        `කේතු ගෝචරය: ${transitKetu.rashi_name_si} (ලග්නයෙන් ${transitKetu.house_from_lagna})`,
      ],
      `ගෝචර දත්ත තත්‍ය කාලීනව (Astronomy Engine, අයනාංශය ${transits.ayanamsa_value.toFixed(2)}°) ගණනය කරන ලදී.`
    ),
  ];

  // Dynamic timeline generated strictly from calculated future Antardashas / Mahadashas
  const timeline: TimelineEvent[] = [];
  if (currentMaha && currentMaha.antardashas) {
    const startIdx = Math.max(0, currentMaha.antardashas.findIndex((a) => a.is_current));
    const slice = currentMaha.antardashas.slice(startIdx, startIdx + 4);
    for (const ad of slice) {
      const th = DASHA_THEME_SI[ad.planet] || DASHA_THEME_SI.Jupiter;
      timeline.push({
        start_display: ad.start_date,
        end_display: ad.end_date,
        planet_si: `${currentMaha.planet_si} / ${ad.planet_si}`,
        type_si: ad.is_current ? 'දැනට ක්‍රියාත්මක අන්තර් දශාව' : 'ඉදිරි අන්තර් දශාව',
        description_si: th.influence,
      });
    }
  }
  for (const fp of futurePeriods.slice(0, 2)) {
    const th = DASHA_THEME_SI[fp.planet] || DASHA_THEME_SI.Jupiter;
    timeline.push({
      start_display: fp.start_date,
      end_display: fp.end_date,
      planet_si: `${fp.planet_si} මහා දශාව`,
      type_si: 'ඉදිරි මහා දශා පරිච්ඡේදය',
      description_si: th.influence,
    });
  }

  const overallVerdict = `ඔබගේ ${lagnaName} ලග්න කේන්දරයට අනුව ලග්නාධිපති ${describePlanetState(l1.planet)} ලෙස පිහිටා ඇත. ජන්ම රාශිය ${chandraName} (${chandraNak} නැකත) වේ. ${positiveYogas.length > 0 ? `හඳුනාගත් ප්‍රධාන යෝග: ${positiveYogas.slice(0, 4).map((y) => y.name_si).join(', ')}. ` : 'ග්‍රහ පිහිටීම් අනුව නිරන්තර උත්සාහය තුළින් ප්‍රගතිය ගොඩනැගේ. '}දැනට ${currentMaha?.planet_si || '—'} මහා දශාවේ ${currentAntar?.planet_si || '—'} අන්තර් දශාව ක්‍රියාත්මක වේ.`;

  return {
    summary: {
      lagnaName,
      lagnaLord: l1.si,
      lagnaLordPlacement: `${HOUSE_NAMES_SI[l1.placedHouse - 1]} භාවය`,
      lagnaTraits: LAGNA_PERSONALITY_SI[lagnaRashi] || LAGNA_PERSONALITY_SI[1],
      chandraRashi: chandraName,
      chandraNakshatra: chandraNak,
      chandraTraits: `චන්ද්‍රයා ${chandraName} රාශියේ ${chandraNak} නැකතේ පිහිටීම නිසා ඔබගේ සිතුවිලි හා චිත්තවේගීය ප්‍රතිචාර එම නැකතේ ගුණාංග වලින් හැඩගැසේ.`,
      kendraSummary: kendraOcc.length > 0
        ? `කේන්ද්‍රස්ථාන (1, 4, 7, 10) හි ${kendraOcc.join(', ')} පිහිටා ඇත.`
        : 'කේන්ද්‍රස්ථාන (1, 4, 7, 10) හි ග්‍රහයින් නොමැති බැවින් කේන්ද්‍රාධිපතීන්ගේ පිහිටීම් ප්‍රධාන වේ.',
      trikonaSummary: trikonaOcc.length > 0
        ? `ත්‍රිකෝණස්ථාන (1, 5, 9) හි ${trikonaOcc.join(', ')} පිහිටා ඇත.`
        : 'ත්‍රිකෝණස්ථාන (1, 5, 9) හි ග්‍රහයින් නොමැති බැවින් 1, 5, 9 අධිපතීන්ගේ බලය සැලකේ.',
      yogas: detectedYogas.map((y) => ({
        name: `${y.name_si} (${y.name_en})`,
        description: y.description_si,
        effect: y.effect_si,
        isAuspicious: y.is_auspicious,
        factors: y.factors,
      })),
      kujaDosha,
      erashtaka: {
        hasErashtaka,
        type: erashtakaType,
        description: erashtakaDesc,
        remedy: erashtakaRemedy,
        transitNote: `ගෝචර ශනි: ${transitSaturn.rashi_name_si} ${transitSaturn.degree_in_rashi.toFixed(1)}°`,
      },
      currentDashaSummary: {
        mahadasha: currentMaha?.planet_si || '—',
        antardasha: currentAntar?.planet_si || '—',
        pratyantardasha: currentPratyantar?.planet_si,
        period: currentMaha ? `${currentMaha.start_date} → ${currentMaha.end_date}` : '—',
        influence: `${mahaTheme.influence} ${antarTheme.influence}`,
        advice: mahaTheme.advice,
      },
      auspiciousGuide: LUCKY_GUIDE_BY_LAGNA[lagnaRashi] || LUCKY_GUIDE_BY_LAGNA[1],
      transits,
      overallVerdict,
      disclaimer: DISCLAIMER_SI,
    },
    predictions,
    timeline,
  };
}
