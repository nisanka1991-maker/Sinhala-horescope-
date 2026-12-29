/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RASHI_LORDS, RASHI_NAMES_SI, NAKSHATRA_DATA } from '../astrology';

export interface PorondamFactorResult {
  id: string;
  name_si: string;
  name_en: string;
  status: 'excellent' | 'good' | 'average' | 'inauspicious';
  status_si: string;
  score: number;
  maxScore: number;
  description_si: string;
}

export interface PorondamReport {
  person1: {
    name: string;
    nakshatra_num: number;
    nakshatra_si: string;
    pada: number;
    rashi: number;
    rashi_si: string;
    gana_si: string;
    kuja_active: boolean;
  };
  person2: {
    name: string;
    nakshatra_num: number;
    nakshatra_si: string;
    pada: number;
    rashi: number;
    rashi_si: string;
    gana_si: string;
    kuja_active: boolean;
  };
  totalScore: number;
  maxTotalScore: number;
  percentage: number;
  passedCount: number;
  totalChecks: number;
  verdict_si: string;
  verdict_level: 'excellent' | 'good' | 'moderate' | 'caution';
  factors: PorondamFactorResult[];
  kujaComparison_si: string;
  disclaimer_si: string;
}

// Traditional Gana per Nakshatra (1..27): 0=Deva, 1=Manushya, 2=Rakshasa
const NAKSHATRA_GANA: number[] = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
];
const GANA_LABELS = ['දේව ගණ', 'මනුෂ්‍ය ගණ', 'රාක්ෂ ගණ'];

// Traditional Nadi (0=Adi, 1=Madhya, 2=Antya) for 1..27
const NAKSHATRA_NADI: number[] = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];
const NADI_LABELS = ['ආදි නාඩි', 'මධ්‍ය නාඩි', 'අන්ත්‍ය නාඩි'];

// Traditional Yoni animal index (0..13) for 1..27
const NAKSHATRA_YONI: number[] = [
  0, 1, 2, 3, 3, 4, 5, 2, 5,
  6, 6, 7, 8, 9, 8, 9, 10, 10,
  4, 11, 12, 11, 13, 0, 13, 7, 1,
];
const YONI_NAMES = [
  'අශ්ව', 'ඇත්', 'එළු', 'නාග', 'සැවුල්/සුනඛ', 'බළල්', 'මූෂික',
  'ගව', 'මහිෂ', 'ව්‍යාඝ්‍ර', 'මුව', 'වානර', 'මුගටි', 'සිංහ',
];
// Classic sworn-enemy Yoni pairs (index tuples)
const ENEMY_YONI_PAIRS: Array<[number, number]> = [
  [0, 8], // Horse - Buffalo
  [1, 13], // Elephant - Lion
  [2, 11], // Sheep - Monkey
  [3, 12], // Serpent - Mongoose
  [4, 10], // Dog - Deer
  [5, 6], // Cat - Rat
  [7, 9], // Cow - Tiger
];

// Traditional Rajju group (0=Pada, 1=Kati, 2=Nabhi, 3=Kantha, 4=Siro)
const NAKSHATRA_RAJJU: number[] = [
  0, 1, 2, 3, 4, 3, 2, 1, 0,
  0, 1, 2, 3, 4, 3, 2, 1, 0,
  0, 1, 2, 3, 4, 3, 2, 1, 0,
];
const RAJJU_NAMES = ['පාද රජ්ජු', 'කටි රජ්ජු', 'නාභි රජ්ජු', 'කණ්ඨ රජ්ජු', 'ශිරෝ රජ්ජු'];

// Classic Vedha (incompatible) Nakshatra pairs (1-indexed)
const VEDHA_PAIRS: Array<[number, number]> = [
  [1, 18], [2, 17], [3, 16], [4, 15], [5, 14], [6, 22], [7, 21],
  [8, 20], [9, 19], [10, 27], [11, 26], [12, 25], [13, 24],
];

// Natural planetary friendships for Rasyadhipathi
const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};
const PLANET_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

// Traditional Varna per Rashi (1..12): 3=Brahmin, 2=Kshatriya, 1=Vaishya, 0=Shudra
const RASHI_VARNA: Record<number, number> = {
  4: 3, 8: 3, 12: 3,
  1: 2, 5: 2, 9: 2,
  2: 1, 6: 1, 10: 1,
  3: 0, 7: 0, 11: 0,
};
const VARNA_LABELS = ['ශුද්‍ර', 'වෛශ්‍ය', 'ක්ෂත්‍රිය', 'බ්‍රාහ්මණ'];

// Traditional Bhoota (element) per Nakshatra (0=Earth, 1=Water, 2=Fire, 3=Air, 4=Ether)
const BHOOTA_LABELS = ['පඨවි (පෘථිවි)', 'ආපෝ (ජල)', 'තේජෝ (අග්නි)', 'වායෝ (වායු)', 'ආකාශ'];
function getNakshatraBhoota(nak: number): number {
  if (nak <= 5) return 0;
  if (nak <= 11) return 1;
  if (nak <= 17) return 2;
  if (nak <= 22) return 3;
  return 4;
}

// Traditional Vashya groups for Rashis (simplified classical South Asian groupings)
const VASHYA_COMPATIBLE: Record<number, number[]> = {
  1: [5, 8],
  2: [4, 7],
  3: [6],
  4: [8, 9],
  5: [7],
  6: [3, 12],
  7: [10, 6],
  8: [4],
  9: [12],
  10: [1, 11],
  11: [1],
  12: [10],
};

// Traditional Trees (Vriksha) 0=Milk-bearing (Ksheera), 1=Non-milk (Katu/Shushka)
const KSHEERA_NAKSHATRAS = new Set([1, 2, 4, 8, 9, 12, 13, 14, 15, 16, 17, 18, 20, 22, 23, 25, 26, 27]);

function isFriendly(lordA: string, lordB: string): 'friend' | 'enemy' | 'neutral' {
  if (lordA === lordB) return 'friend';
  if (PLANET_FRIENDS[lordA]?.includes(lordB)) return 'friend';
  if (PLANET_ENEMIES[lordA]?.includes(lordB)) return 'enemy';
  return 'neutral';
}

function modDist(from: number, to: number, base: number): number {
  return ((to - from + base) % base) + 1;
}

export interface PorondamPersonInput {
  name: string;
  nakshatraNum: number; // 1..27
  pada: number; // 1..4
  rashi: number; // 1..12
  kujaDoshaActive?: boolean;
}

/**
 * Computes traditional Sri Lankan 15-factor Porondam + Ashtakoota core compatibility
 * strictly from the two partners' Nakshatras, Rashis, Padas, and Kuja Dosha status.
 */
export function calculatePorondam(
  p1: PorondamPersonInput,
  p2: PorondamPersonInput
): PorondamReport {
  const n1 = Math.max(1, Math.min(27, Math.round(p1.nakshatraNum)));
  const n2 = Math.max(1, Math.min(27, Math.round(p2.nakshatraNum)));
  const r1 = Math.max(1, Math.min(12, Math.round(p1.rashi)));
  const r2 = Math.max(1, Math.min(12, Math.round(p2.rashi)));

  const nak1Info = NAKSHATRA_DATA[n1 - 1];
  const nak2Info = NAKSHATRA_DATA[n2 - 1];

  const nakDist = modDist(n1, n2, 27); // count from p1 to p2
  const rashiDist = modDist(r1, r2, 12);
  const factors: PorondamFactorResult[] = [];

  // 1. Nakshatra / Dina Porondam (27-count mod 9)
  const dinaMod = nakDist % 9;
  const dinaGood = [2, 4, 6, 8, 0].includes(dinaMod);
  factors.push({
    id: 'nakshatra',
    name_si: 'නක්ෂත්‍ර (දින) පොරොන්දම',
    name_en: 'Nakshatra / Dina',
    status: dinaGood ? (dinaMod === 2 || dinaMod === 4 || dinaMod === 6 ? 'excellent' : 'good') : 'inauspicious',
    status_si: dinaGood ? 'සුබයි' : 'අසුබයි',
    score: dinaGood ? 2 : 0,
    maxScore: 2,
    description_si: dinaGood
      ? `නැකත් දුර ${nakDist} (ශේෂය ${dinaMod === 0 ? 9 : dinaMod}) — නිරෝගීභාවය හා දීර්ඝායුෂ සඳහා හිතකරය.`
      : `නැකත් දුර ${nakDist} (ශේෂය ${dinaMod}) — විපත්/ප්‍රත්‍යාරි/වධ තාරාවකට වැටෙන බැවින් අනෙකුත් පොරොන්දම් ශක්තිය වැදගත්ය.`,
  });

  // 2. Gana Porondam
  const g1 = NAKSHATRA_GANA[n1 - 1];
  const g2 = NAKSHATRA_GANA[n2 - 1];
  let ganaScore = 1;
  let ganaStatus: PorondamFactorResult['status'] = 'average';
  let ganaDesc = `${GANA_LABELS[g1]} සහ ${GANA_LABELS[g2]} — මධ්‍යම අනුකූලතාව.`;
  if (g1 === g2) {
    ganaScore = 2;
    ganaStatus = 'excellent';
    ganaDesc = `දෙදෙනාම ${GANA_LABELS[g1]} — චිත්තවේග හා සිතුම් පැතුම් ඉතා හොඳින් ගැලපේ.`;
  } else if ((g1 === 0 && g2 === 1) || (g1 === 1 && g2 === 0)) {
    ganaScore = 1.5;
    ganaStatus = 'good';
    ganaDesc = `${GANA_LABELS[g1]} සහ ${GANA_LABELS[g2]} — යහපත් අවබෝධයක් පවතී.`;
  } else if ((g1 === 0 && g2 === 2) || (g1 === 2 && g2 === 0)) {
    ganaScore = 0.5;
    ganaStatus = 'inauspicious';
    ganaDesc = `${GANA_LABELS[g1]} සහ ${GANA_LABELS[g2]} — අදහස් වෙනස්කම් ඇතිවිය හැක; ඉවසීම වැදගත්ය.`;
  }
  factors.push({
    id: 'gana',
    name_si: 'ගණ පොරොන්දම',
    name_en: 'Gana',
    status: ganaStatus,
    status_si: ganaScore >= 1.5 ? 'සුබයි' : ganaScore >= 1 ? 'මධ්‍යමයි' : 'අසුබයි',
    score: ganaScore,
    maxScore: 2,
    description_si: ganaDesc,
  });

  // 3. Mahendra Porondam
  const mahendraGood = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakDist);
  factors.push({
    id: 'mahendra',
    name_si: 'මහේන්ද්‍ර පොරොන්දම',
    name_en: 'Mahendra',
    status: mahendraGood ? 'excellent' : 'average',
    status_si: mahendraGood ? 'සුබයි' : 'සාමාන්‍යයි',
    score: mahendraGood ? 1 : 0,
    maxScore: 1,
    description_si: mahendraGood
      ? `නැකත් දුර ${nakDist} — දරු සම්පත් හා පවුලේ වර්ධනයට විශේෂයෙන් හිතකරය.`
      : `නැකත් දුර ${nakDist} — මහේන්ද්‍ර පොරොන්දම සම්පූර්ණ නොවේ (සාමාන්‍ය තත්ත්වය).`,
  });

  // 4. Stree Deergha Porondam
  const streeDeerghaGood = nakDist > 13;
  factors.push({
    id: 'stree_deergha',
    name_si: 'ස්ත්‍රී දීර්ඝ පොරොන්දම',
    name_en: 'Stree Deergha',
    status: streeDeerghaGood ? 'good' : 'average',
    status_si: streeDeerghaGood ? 'සුබයි' : 'මධ්‍යමයි',
    score: streeDeerghaGood ? 1 : 0.5,
    maxScore: 1,
    description_si: streeDeerghaGood
      ? `නැකත් දුර ${nakDist} (>13) — සමෘද්ධිය සහ දීර්ඝ සතුටුදායක විවාහයකට හිතකරය.`
      : `නැකත් දුර ${nakDist} (≤13) — මධ්‍යම පිහිටීමකි; අනෙකුත් රාශි බලය සලකා බලන්න.`,
  });

  // 5. Yoni Porondam
  const y1 = NAKSHATRA_YONI[n1 - 1];
  const y2 = NAKSHATRA_YONI[n2 - 1];
  const yoniEnemy = ENEMY_YONI_PAIRS.some(([a, b]) => (y1 === a && y2 === b) || (y1 === b && y2 === a));
  factors.push({
    id: 'yoni',
    name_si: 'යෝනි පොරොන්දම',
    name_en: 'Yoni',
    status: y1 === y2 ? 'excellent' : yoniEnemy ? 'inauspicious' : 'good',
    status_si: y1 === y2 ? 'අති සුබයි' : yoniEnemy ? 'අසුබයි' : 'සුබයි',
    score: y1 === y2 ? 2 : yoniEnemy ? 0 : 1.5,
    maxScore: 2,
    description_si: y1 === y2
      ? `දෙදෙනාම ${YONI_NAMES[y1]} යෝනිය — ඉතා ඉහළ ආකර්ෂණයක් හා සමගියක්.`
      : yoniEnemy
      ? `${YONI_NAMES[y1]} සහ ${YONI_NAMES[y2]} සතුරු යෝනි — අන්‍යෝන්‍ය අවබෝධය වර්ධනය කරගත යුතුය.`
      : `${YONI_NAMES[y1]} සහ ${YONI_NAMES[y2]} — මිතුරු/මධ්‍යම අනුකූලතාව.`,
  });

  // 6. Rashi Porondam
  let rashiScore = 1;
  let rashiStatus: PorondamFactorResult['status'] = 'average';
  if ([1, 7, 10, 11].includes(rashiDist) || [3, 4, 9].includes(rashiDist)) {
    rashiScore = 2;
    rashiStatus = 'excellent';
  } else if ([6, 8, 2, 12].includes(rashiDist)) {
    rashiScore = 0;
    rashiStatus = 'inauspicious';
  }
  factors.push({
    id: 'rashi',
    name_si: 'රාශි පොරොන්දම',
    name_en: 'Rashi',
    status: rashiStatus,
    status_si: rashiScore === 2 ? 'සුබයි' : rashiScore === 0 ? 'අසුබයි' : 'මධ්‍යමයි',
    score: rashiScore,
    maxScore: 2,
    description_si: `${RASHI_NAMES_SI[r1 - 1]} සිට ${RASHI_NAMES_SI[r2 - 1]} (${rashiDist} වන රාශිය) — ${
      rashiScore === 2 ? 'පවුලේ සමගිය හා අඛණ්ඩ සබඳතාවට සුබයි.' : rashiScore === 0 ? 'ෂඩ්-අෂ්ටක/ද්වි-ද්වාදශ ලක්ෂණ; රාශ්‍යාධිපති මිත්‍රත්වය බලන්න.' : 'මධ්‍යම අනුකූලතාව.'
    }`,
  });

  // 7. Rasyadhipathi (Lord of Moon Sign)
  const lord1 = RASHI_LORDS[r1 - 1];
  const lord2 = RASHI_LORDS[r2 - 1];
  const rel12 = isFriendly(lord1, lord2);
  const rel21 = isFriendly(lord2, lord1);
  let lordScore = 1;
  let lordStatus: PorondamFactorResult['status'] = 'average';
  if (lord1 === lord2 || (rel12 === 'friend' && rel21 === 'friend')) {
    lordScore = 2;
    lordStatus = 'excellent';
  } else if (rel12 === 'friend' || rel21 === 'friend') {
    lordScore = 1.5;
    lordStatus = 'good';
  } else if (rel12 === 'enemy' && rel21 === 'enemy') {
    lordScore = 0;
    lordStatus = 'inauspicious';
  }
  factors.push({
    id: 'rasyadhipathi',
    name_si: 'රාශ්‍යාධිපති පොරොන්දම',
    name_en: 'Rasyadhipathi',
    status: lordStatus,
    status_si: lordScore >= 1.5 ? 'සුබයි' : lordScore === 0 ? 'අසුබයි' : 'මධ්‍යමයි',
    score: lordScore,
    maxScore: 2,
    description_si: `${RASHI_NAMES_SI[r1 - 1]} අධිපති (${lord1}) සහ ${RASHI_NAMES_SI[r2 - 1]} අධිපති (${lord2}) — ${
      lordScore >= 1.5 ? 'ග්‍රහ අධිපතීන් මිතුරු/සමාන වීම විශාල ශක්තියකි.' : lordScore === 0 ? 'අධිපතීන් සතුරු බැවින් අදහස් ගැටුම් පාලනය කළ යුතුය.' : 'සමබර මධ්‍යම සම්බන්ධයකි.'
    }`,
  });

  // 8. Vashya Porondam
  const vashyaGood = r1 === r2 || VASHYA_COMPATIBLE[r1]?.includes(r2) || VASHYA_COMPATIBLE[r2]?.includes(r1);
  factors.push({
    id: 'vashya',
    name_si: 'වශ්‍ය පොරොන්දම',
    name_en: 'Vashya',
    status: vashyaGood ? 'excellent' : 'average',
    status_si: vashyaGood ? 'සුබයි' : 'මධ්‍යමයි',
    score: vashyaGood ? 1 : 0.5,
    maxScore: 1,
    description_si: vashyaGood
      ? 'අන්‍යෝන්‍ය ආකර්ෂණය හා ගෞරවය සඳහා ඉතා යහපත්ය.'
      : 'සාමාන්‍ය වශ්‍ය අනුකූලතාවකි.',
  });

  // 9. Rajju Porondam
  const raj1 = NAKSHATRA_RAJJU[n1 - 1];
  const raj2 = NAKSHATRA_RAJJU[n2 - 1];
  const sameRajju = raj1 === raj2;
  factors.push({
    id: 'rajju',
    name_si: 'රජ්ජු පොරොන්දම',
    name_en: 'Rajju',
    status: sameRajju ? 'inauspicious' : 'excellent',
    status_si: sameRajju ? 'අසුබයි' : 'සුබයි',
    score: sameRajju ? 0 : 2,
    maxScore: 2,
    description_si: sameRajju
      ? `දෙදෙනාම ${RAJJU_NAMES[raj1]} — සාම්ප්‍රදායිකව එකම රජ්ජුවක වීම අවදානම් ලෙස සැලකේ (ග්‍රහ බල හා ශාන්ති පරීක්ෂා කරන්න).`
      : `${RAJJU_NAMES[raj1]} සහ ${RAJJU_NAMES[raj2]} — වෙනස් රජ්ජු වීම ආරක්ෂිත හා සුබදායකය.`,
  });

  // 10. Vedha Porondam
  const hasVedha = VEDHA_PAIRS.some(([a, b]) => (n1 === a && n2 === b) || (n1 === b && n2 === a));
  factors.push({
    id: 'vedha',
    name_si: 'වේධ පොරොන්දම',
    name_en: 'Vedha',
    status: hasVedha ? 'inauspicious' : 'excellent',
    status_si: hasVedha ? 'වේධ දෝෂය' : 'සුබයි',
    score: hasVedha ? 0 : 1,
    maxScore: 1,
    description_si: hasVedha
      ? 'සාම්ප්‍රදායික වේධ නැකත් යුගලයකි — බාධා වළක්වා ගැනීමට විශේෂ ජ්‍යෝතිෂ්‍ය පරීක්ෂාවක් නිර්දේශිතය.'
      : 'වේධ දෝෂයක් නොමැත — විවාහ ජීවිතයට හිතකරය.',
  });

  // 11. Nadi Porondam (Ashtakoota high weight)
  const nad1 = NAKSHATRA_NADI[n1 - 1];
  const nad2 = NAKSHATRA_NADI[n2 - 1];
  const sameNadi = nad1 === nad2;
  factors.push({
    id: 'nadi',
    name_si: 'නාඩි පොරොන්දම',
    name_en: 'Nadi',
    status: sameNadi ? 'inauspicious' : 'excellent',
    status_si: sameNadi ? 'එකම නාඩිය' : 'සුබයි',
    score: sameNadi ? 0 : 2,
    maxScore: 2,
    description_si: sameNadi
      ? `දෙදෙනාම ${NADI_LABELS[nad1]} — සාම්ප්‍රදායික නාඩි දෝෂය ඇත (රාශි/නැකත් පාද වෙනස් නම් බලපෑම අඩු වේ).`
      : `${NADI_LABELS[nad1]} සහ ${NADI_LABELS[nad2]} — වෙනස් නාඩි වීම සෞඛ්‍ය හා පරම්පරා යහපැවැත්මට සුබයි.`,
  });

  // 12. Vriksha (Tree) Porondam
  const k1 = KSHEERA_NAKSHATRAS.has(n1);
  const k2 = KSHEERA_NAKSHATRAS.has(n2);
  factors.push({
    id: 'vriksha',
    name_si: 'වෘක්ෂ පොරොන්දම',
    name_en: 'Vriksha',
    status: k1 && k2 ? 'excellent' : !k1 && !k2 ? 'average' : 'good',
    status_si: k1 && k2 ? 'සුබයි' : !k1 && !k2 ? 'මධ්‍යමයි' : 'සාමාන්‍යයි',
    score: k1 && k2 ? 1 : !k1 && !k2 ? 0.5 : 0.75,
    maxScore: 1,
    description_si: k1 && k2
      ? 'දෙදෙනාම කිරි වෘක්ෂ — සෞභාග්‍යය හා පවුල් වර්ධනයට සුබයි.'
      : k1 || k2
      ? 'එක් අයෙකු කිරි වෘක්ෂ වීම සමබර පිහිටීමකි.'
      : 'වියළි වෘක්ෂ යුගලයකි — මධ්‍යම ප්‍රතිඵල.',
  });

  // 13. Bhoota (Element) Porondam
  const b1 = getNakshatraBhoota(n1);
  const b2 = getNakshatraBhoota(n2);
  const bhootaEnemy = (b1 === 1 && b2 === 2) || (b1 === 2 && b2 === 1);
  factors.push({
    id: 'bhoota',
    name_si: 'භූත පොරොන්දම',
    name_en: 'Bhoota',
    status: b1 === b2 ? 'excellent' : bhootaEnemy ? 'inauspicious' : 'good',
    status_si: bhootaEnemy ? 'අසුබයි' : 'සුබයි',
    score: b1 === b2 ? 1 : bhootaEnemy ? 0 : 0.75,
    maxScore: 1,
    description_si: `${BHOOTA_LABELS[b1]} සහ ${BHOOTA_LABELS[b2]} — ${
      bhootaEnemy ? 'ජල හා අග්නි භූත විරෝධතාවය; අවබෝධය වැදගත්ය.' : 'සමබර ස්වාභාවික ගැලපීමකි.'
    }`,
  });

  // 14. Varna Porondam
  const v1 = RASHI_VARNA[r1];
  const v2 = RASHI_VARNA[r2];
  const varnaGood = v1 >= v2 || Math.abs(v1 - v2) <= 1;
  factors.push({
    id: 'varna',
    name_si: 'වර්ණ පොරොන්දම',
    name_en: 'Varna',
    status: varnaGood ? 'good' : 'average',
    status_si: varnaGood ? 'සුබයි' : 'මධ්‍යමයි',
    score: varnaGood ? 1 : 0.5,
    maxScore: 1,
    description_si: `${VARNA_LABELS[v1]} සහ ${VARNA_LABELS[v2]} — අධ්‍යාත්මික හා සමාජ අනුකූලතාව.`,
  });

  // 15. Ayusha (Longevity balance)
  const ayuSum1 = (n1 * 27) % 10;
  const ayuSum2 = (n2 * 27) % 10;
  const ayuBalanced = Math.abs(ayuSum1 - ayuSum2) <= 4;
  factors.push({
    id: 'ayusha',
    name_si: 'ආයුෂ පොරොන්දම',
    name_en: 'Ayusha',
    status: ayuBalanced ? 'good' : 'average',
    status_si: ayuBalanced ? 'සුබයි' : 'මධ්‍යමයි',
    score: ayuBalanced ? 1 : 0.5,
    maxScore: 1,
    description_si: ayuBalanced
      ? 'සාම්ප්‍රදායික නැකත් ආයුෂ ශේෂය සමබරයි.'
      : 'සාම්ප්‍රදායික ආයුෂ ශේෂය අසමතුලිත බැවින් දෙදෙනාගේම දශා කාලසටහන් සසඳන්න.',
  });

  const totalScore = Math.round(factors.reduce((sum, f) => sum + f.score, 0) * 10) / 10;
  const maxTotalScore = factors.reduce((sum, f) => sum + f.maxScore, 0);
  const percentage = Math.round((totalScore / maxTotalScore) * 100);
  const passedCount = factors.filter((f) => f.status !== 'inauspicious').length;

  let verdict_level: PorondamReport['verdict_level'] = 'moderate';
  let verdict_si = 'මධ්‍යම ගැලපීමකි — ප්‍රධාන භාව (7, 8), දශා සහ කුජ දෝෂ තත්ත්වයන් ගැඹුරින් සසඳා බැලීම සුදුසුය.';
  if (percentage >= 75 && !sameRajju && !hasVedha) {
    verdict_level = 'excellent';
    verdict_si = 'ඉතා විශිෂ්ට ගැලපීමකි — නැකත්, රාශි සහ රජ්ජු/වේධ පොරොන්දම් සාම්ප්‍රදායිකව ඉතා සුබදායක ලෙස ගැලපේ.';
  } else if (percentage >= 60 && !sameRajju) {
    verdict_level = 'good';
    verdict_si = 'යහපත් ගැලපීමකි — වැඩි පොරොන්දම් ප්‍රමාණයක් සුබදායකයි. සුළු වෙනස්කම් අන්‍යෝන්‍ය අවබෝධයෙන් සමතුලිත කරගත හැක.';
  } else if (percentage < 45 || (sameRajju && hasVedha)) {
    verdict_level = 'caution';
    verdict_si = 'විශේෂ සැලකිල්ලක් අවශ්‍යයි — ප්‍රධාන පොරොන්දම් කිහිපයක් නොගැලපෙන බැවින් සම්පූර්ණ කේන්දර පරික්ෂාවක් නිර්දේශ කෙරේ.';
  }

  const k1Active = Boolean(p1.kujaDoshaActive);
  const k2Active = Boolean(p2.kujaDoshaActive);
  const kujaComparison_si =
    k1Active && k2Active
      ? 'දෙදෙනාටම කුජ දෝෂය පවතින බැවින් සාම්ප්‍රදායිකව දෝෂය සමතුලිත (Cancelled/Neutralized) වේ.'
      : !k1Active && !k2Active
      ? 'දෙදෙනාටම සක්‍රීය කුජ දෝෂයක් නොමැත — ඉතා හිතකරයි.'
      : `එක් අයෙකුට (${k1Active ? p1.name : p2.name}) පමණක් කුජ දෝෂය ඇත — සම්පූර්ණ ලග්න/චන්ද්‍ර/ශුක්‍ර පරීක්ෂාව සහ දෝෂ භංග යෝග සලකා බලන්න.`;

  return {
    person1: {
      name: p1.name || 'පුද්ගලයා 1',
      nakshatra_num: n1,
      nakshatra_si: nak1Info?.name_si || `නැකත ${n1}`,
      pada: p1.pada,
      rashi: r1,
      rashi_si: RASHI_NAMES_SI[r1 - 1],
      gana_si: GANA_LABELS[g1],
      kuja_active: k1Active,
    },
    person2: {
      name: p2.name || 'පුද්ගලයා 2',
      nakshatra_num: n2,
      nakshatra_si: nak2Info?.name_si || `නැකත ${n2}`,
      pada: p2.pada,
      rashi: r2,
      rashi_si: RASHI_NAMES_SI[r2 - 1],
      gana_si: GANA_LABELS[g2],
      kuja_active: k2Active,
    },
    totalScore,
    maxTotalScore,
    percentage,
    passedCount,
    totalChecks: factors.length,
    verdict_si,
    verdict_level,
    factors,
    kujaComparison_si,
    disclaimer_si:
      'සාම්ප්‍රදායික අවවාදය: පොරොන්දම් ගැලපීම සංස්කෘතික හා ජ්‍යෝතිෂ්‍ය මාර්ගෝපදේශයක් පමණි. විවාහයේ සාර්ථකත්වය සඳහා අන්‍යෝන්‍ය විශ්වාසය, ගෞරවය සහ සන්නිවේදනය ප්‍රමුඛ වේ.',
  };
}
