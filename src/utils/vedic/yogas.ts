/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RASHI_LORDS, RASHI_NAMES_SI, PLANET_SI_MAP, normalize360 } from '../astrology';
import {
  EXALTATION,
  DEBILITATION,
  doesPlanetAspectRashi,
  angularDistance,
} from './dignity';
import { getWholeSignHouse } from './houses';
import type { PlanetData, YogaDetection } from '../../types/astrology';

function areMutuallyRelated(
  p1Name: string,
  p1: PlanetData,
  p2Name: string,
  p2: PlanetData
): string | null {
  if (p1Name === p2Name) return null;
  if (p1.rashi === p2.rashi) {
    return `${p1.name_si}–${p2.name_si} සංයෝගය (${p1.rashi_name_si})`;
  }
  const p1LordOfP2 = RASHI_LORDS[p2.rashi - 1] === p1Name;
  const p2LordOfP1 = RASHI_LORDS[p1.rashi - 1] === p2Name;
  if (p1LordOfP2 && p2LordOfP1) {
    return `${p1.name_si}–${p2.name_si} පරිවර්තන යෝගය (රාශි හුවමාරුව)`;
  }
  if (
    doesPlanetAspectRashi(p1Name, p1.rashi, p2.rashi) &&
    doesPlanetAspectRashi(p2Name, p2.rashi, p1.rashi)
  ) {
    return `${p1.name_si}–${p2.name_si} අන්‍යෝන්‍ය දෘෂ්ටිය`;
  }
  return null;
}

/**
 * Strict classical Vedic Yoga detection engine.
 * Every detected yoga includes exact triggering planetary/house factors and cancellation notes.
 * Never fabricates fallback yogas when conditions are not met.
 */
export function detectClassicalYogas(
  lagnaRashi: number,
  planets: Record<string, PlanetData>
): YogaDetection[] {
  const yogas: YogaDetection[] = [];

  const sun = planets.Sun;
  const moon = planets.Moon;
  const mars = planets.Mars;
  const mercury = planets.Mercury;
  const jupiter = planets.Jupiter;
  const venus = planets.Venus;
  const saturn = planets.Saturn;
  const rahu = planets.Rahu;
  const ketu = planets.Ketu;

  const hOf = (p?: PlanetData) => (p ? getWholeSignHouse(p.rashi, lagnaRashi) : 0);
  const lordOfHouse = (h: number): { en: string; si: string; planet?: PlanetData } => {
    const rashi = ((lagnaRashi - 1 + h - 1) % 12) + 1;
    const en = RASHI_LORDS[rashi - 1];
    return { en, si: PLANET_SI_MAP[en] || en, planet: planets[en] };
  };

  // 1. Gaja Kesari Yoga: Jupiter in Kendra (1,4,7,10) from Moon (strict check with combustion/debilitation caveat)
  if (jupiter && moon) {
    const jupFromMoon = getWholeSignHouse(jupiter.rashi, moon.rashi);
    if ([1, 4, 7, 10].includes(jupFromMoon)) {
      const isWeakened = Boolean(jupiter.is_debilitated || jupiter.is_combust);
      yogas.push({
        id: 'gaja_kesari',
        name_si: 'ගජකේසරි යෝගය',
        name_en: 'Gaja Kesari Yoga',
        category_si: 'කීර්ති හා බුද්ධි යෝග',
        description_si: `ගුරු ග්‍රහයා (${jupiter.rashi_name_si}) චන්ද්‍රයාගෙන් (${moon.rashi_name_si}) ${jupFromMoon} වන කේන්ද්‍රස්ථානයේ පිහිටා ඇත.`,
        effect_si: 'බුද්ධිමත් බව, සමාජ ගෞරවය, කීර්තිය, යහපත් විනිශ්චය ශක්තිය සහ නායකත්ව ගුණාංග ලබාදීමට හේතු වේ.',
        factors: [
          `ගුරු: ${jupiter.rashi_name_si} (${hOf(jupiter)} වැන්න)`,
          `සඳු: ${moon.rashi_name_si} (${hOf(moon)} වැන්න)`,
          `සඳුගෙන් ගුරු: ${jupFromMoon} වන කේන්ද්‍රය`,
        ],
        strength_si: isWeakened ? 'සෞම්‍ය' : jupiter.is_exalted || jupiter.is_own_sign ? 'අති ප්‍රබල' : 'ප්‍රබල',
        is_auspicious: true,
        is_cancelled: false,
        cancellation_reason_si: isWeakened
          ? jupiter.is_combust
            ? 'ගුරු අස්තව (Combust) සිටින බැවින් ඵල මධ්‍යස්ථ වේ.'
            : 'ගුරු නීචව සිටින බැවින් බලය අඩුවී ඇත.'
          : undefined,
      });
    }
  }

  // 2. Budhaditya Yoga: Sun + Mercury in same sign (checks combustion tightly)
  if (sun && mercury && sun.rashi === mercury.rashi) {
    const sep = angularDistance(sun.longitude, mercury.longitude);
    const isTooClose = sep < 3; // severely combust
    yogas.push({
      id: 'budhaditya',
      name_si: 'බුධාදිත්‍ය යෝගය',
      name_en: 'Budhaditya Yoga',
      category_si: 'බුද්ධි හා ඥාන යෝග',
      description_si: `රවි සහ බුධ ${sun.rashi_name_si} රාශියේ (${hOf(sun)} වැන්නේ) අංශක ${sep.toFixed(1)}° ක පරතරයකින් සංයෝගව පවතී.`,
      effect_si: 'විශ්ලේෂණාත්මක බුද්ධිය, ලේඛන හා ගණිත කුසලතා, පරිපාලන හැකියාව සහ විභාග ජයග්‍රහණ පෙන්වයි.',
      factors: [
        `රවි: ${sun.rashi_name_si} ${sun.degree_in_rashi.toFixed(1)}°`,
        `බුධ: ${mercury.rashi_name_si} ${mercury.degree_in_rashi.toFixed(1)}°`,
        `පරතරය: ${sep.toFixed(1)}°${mercury.is_combust ? ' (අස්ත)' : ''}`,
      ],
      strength_si: isTooClose ? 'සෞම්‍ය' : sep >= 12 ? 'ප්‍රබල' : 'මධ්‍යම',
      is_auspicious: true,
      cancellation_reason_si: isTooClose
        ? 'බුධ රවිට අංශක 3° ට අඩුවෙන් ඉතා ආසන්නව අස්තව ඇති බැවින් බලය සීමා වේ.'
        : undefined,
    });
  }

  // 3. Pancha Mahapurusha Yogas (Mars, Mercury, Jupiter, Venus, Saturn in Own/Exaltation & Kendra 1,4,7,10 from Lagna)
  const pmpSpecs = [
    { id: 'ruchaka', planet: mars, si: 'රුචක මහාපුරුෂ යෝගය', en: 'Ruchaka Mahapurusha Yoga', signs: [1, 8, 10], effect: 'අභීත නායකත්වය, ශක්තිය, තාක්ෂණික/පරිපාලන ක්ෂේත්‍රවල උසස් තනතුරු.' },
    { id: 'bhadra', planet: mercury, si: 'භද්‍ර මහාපුරුෂ යෝගය', en: 'Bhadra Mahapurusha Yoga', signs: [3, 6], effect: 'විශිෂ්ට බුද්ධිය, වාග් චාතුර්යය, ව්‍යාපාර හා විද්වත් කීර්තිය.' },
    { id: 'hamsa', planet: jupiter, si: 'හංස මහාපුරුෂ යෝගය', en: 'Hamsa Mahapurusha Yoga', signs: [4, 9, 12], effect: 'ධාර්මික බව, ප්‍රඥාව, ගුරු/උපදේශක නිලතල සහ උසස් සමාජ ගෞරවය.' },
    { id: 'malavya', planet: venus, si: 'මාලව්‍ය මහාපුරුෂ යෝගය', en: 'Malavya Mahapurusha Yoga', signs: [2, 7, 12], effect: 'කලා රසඥතාව, සැපසම්පත්, වාහන හා සුබ යුග දිවිය.' },
    { id: 'shasha', planet: saturn, si: 'ශශ (සස) මහාපුරුෂ යෝගය', en: 'Shasha Mahapurusha Yoga', signs: [7, 10, 11], effect: 'ඉවසිලිවන්ත නායකත්වය, ජන ප්‍රසාදය, කර්මාන්ත හා දිගුකාලීන ස්ථාවරත්වය.' },
  ];

  for (const spec of pmpSpecs) {
    const p = spec.planet;
    if (!p) continue;
    const h = hOf(p);
    if (spec.signs.includes(p.rashi) && [1, 4, 7, 10].includes(h)) {
      yogas.push({
        id: spec.id,
        name_si: spec.si,
        name_en: spec.en,
        category_si: 'පංච මහාපුරුෂ යෝග',
        description_si: `${p.name_si} ග්‍රහයා ${h} වන කේන්ද්‍රස්ථානයේ ${p.rashi_name_si} රාශියේ ${p.is_exalted ? 'උච්චව' : 'ස්වක්ෂේත්‍රව'} පිහිටා ඇත.`,
        effect_si: spec.effect,
        factors: [`${p.name_si}: ${p.rashi_name_si} (${h} වැන්න)`, `තත්ත්වය: ${p.is_exalted ? 'උච්ච' : 'ස්වක්ෂේත්‍ර'}`],
        strength_si: p.is_combust ? 'මධ්‍යම' : 'අති ප්‍රබල',
        is_auspicious: true,
        cancellation_reason_si: p.is_combust ? `${p.name_si} අස්තව පවතින බැවින් ඵල මධ්‍යස්ථ වේ.` : undefined,
      });
    }
  }

  // 4. Raja Yoga: Conjunction, mutual aspect, or exchange between distinct Kendra (1,4,7,10) & Trikona (1,5,9) lords
  const kendraHouses = [1, 4, 7, 10];
  const trikonaHouses = [5, 9];
  const seenRajaPairs = new Set<string>();
  for (const kh of kendraHouses) {
    const kl = lordOfHouse(kh);
    for (const th of trikonaHouses) {
      const tl = lordOfHouse(th);
      if (kl.en === tl.en || !kl.planet || !tl.planet) continue;
      const pairKey = [kl.en, tl.en].sort().join('_');
      if (seenRajaPairs.has(pairKey)) continue;
      const relation = areMutuallyRelated(kl.en, kl.planet, tl.en, tl.planet);
      if (relation) {
        seenRajaPairs.add(pairKey);
        yogas.push({
          id: `raja_${pairKey}`,
          name_si: `රාජ යෝගය (${kl.si}–${tl.si})`,
          name_en: `Raja Yoga (${kl.en}–${tl.en})`,
          category_si: 'රාජ යෝග',
          description_si: `${kh} වන කේන්ද්‍රාධිපති ${kl.si} සහ ${th} වන ත්‍රිකෝණාධිපති ${tl.si} අතර ${relation} පවතී.`,
          effect_si: 'සමාජ තත්ත්වය, නායකත්වය, රැකියා උසස්වීම් සහ අදාළ දශා කාලවලදී විශේෂ අභිවෘද්ධිය උදාකරයි.',
          factors: [`${kh} වැන්නේ අධිපති: ${kl.si}`, `${th} වැන්නේ අධිපති: ${tl.si}`, `සබඳතාව: ${relation}`],
          strength_si: [6, 8, 12].includes(hOf(kl.planet)) && [6, 8, 12].includes(hOf(tl.planet)) ? 'සෞම්‍ය' : 'ප්‍රබල',
          is_auspicious: true,
        });
      }
    }
  }

  // 5. Dhana Yoga: Real lord connections between wealth houses (2, 11) and 1, 5, 9
  const wealthPairs: Array<[number, number]> = [
    [2, 11],
    [2, 5],
    [2, 9],
    [1, 2],
    [1, 11],
    [5, 11],
    [9, 11],
  ];
  const seenDhana = new Set<string>();
  for (const [h1, h2] of wealthPairs) {
    const l1 = lordOfHouse(h1);
    const l2 = lordOfHouse(h2);
    if (l1.en === l2.en || !l1.planet || !l2.planet) continue;
    const key = [l1.en, l2.en].sort().join('_');
    if (seenDhana.has(key)) continue;
    const rel = areMutuallyRelated(l1.en, l1.planet, l2.en, l2.planet);
    if (rel) {
      seenDhana.add(key);
      yogas.push({
        id: `dhana_${key}`,
        name_si: `ධන යෝගය (${l1.si}–${l2.si})`,
        name_en: `Dhana Yoga (${l1.en}–${l2.en})`,
        category_si: 'ධන යෝග',
        description_si: `${h1} වැන්නාධිපති ${l1.si} සහ ${h2} වැන්නාධිපති ${l2.si} අතර ${rel} යෙදී ඇත.`,
        effect_si: 'මූල්‍ය වර්ධනය, ආදායම් මාර්ග පුළුල් වීම සහ ස්ථාවර සම්පත් ගොඩනැගීමට ශක්තිය සපයයි.',
        factors: [`${h1} වැන්නේ අධිපති: ${l1.si}`, `${h2} වැන්නේ අධිපති: ${l2.si}`, `සබඳතාව: ${rel}`],
        strength_si: 'ප්‍රබල',
        is_auspicious: true,
      });
    }
  }

  // 6. Chandra-Mangala Yoga: Moon & Mars conjunct or in 7th mutual opposition
  if (moon && mars && (moon.rashi === mars.rashi || getWholeSignHouse(mars.rashi, moon.rashi) === 7)) {
    yogas.push({
      id: 'chandra_mangala',
      name_si: 'චන්ද්‍ර–මංගල යෝගය',
      name_en: 'Chandra-Mangala Yoga',
      category_si: 'ධන හා ව්‍යවසාය යෝග',
      description_si: `සඳු (${moon.rashi_name_si}) සහ කුජ (${mars.rashi_name_si}) ${moon.rashi === mars.rashi ? 'එකම රාශියේ සංයෝගව' : 'එකිනෙකාට 7 වන දෘෂ්ටියෙන්'} පිහිටා ඇත.`,
      effect_si: 'ව්‍යවසායකත්ව ශක්තිය, දේපළ ඉපැයීමේ හැකියාව සහ ක්‍රියාශීලී මූල්‍ය ප්‍රවේශය පෙන්වයි.',
      factors: [`සඳු: ${moon.rashi_name_si} (${hOf(moon)} වැන්න)`, `කුජ: ${mars.rashi_name_si} (${hOf(mars)} වැන්න)`],
      strength_si: mars.is_debilitated || moon.is_debilitated ? 'මධ්‍යම' : 'ප්‍රබල',
      is_auspicious: true,
    });
  }

  // 7. Neecha Bhanga Raja Yoga (classical cancellation checks for debilitated planets)
  for (const [pName, p] of Object.entries(planets)) {
    if (pName === 'Rahu' || pName === 'Ketu') continue;
    const deb = DEBILITATION[pName];
    const ex = EXALTATION[pName];
    if (!deb || p.rashi !== deb.rashi) continue;

    const reasons: string[] = [];
    const debLordEn = RASHI_LORDS[deb.rashi - 1];
    const debLord = planets[debLordEn];
    const exLordEn = ex ? RASHI_LORDS[ex.rashi - 1] : undefined;
    const exLord = exLordEn ? planets[exLordEn] : undefined;

    if (debLord && ([1, 4, 7, 10].includes(hOf(debLord)) || (moon && [1, 4, 7, 10].includes(getWholeSignHouse(debLord.rashi, moon.rashi))))) {
      reasons.push(`නීච රාශි අධිපති ${debLord.name_si} ලග්නයෙන් හෝ සඳුගෙන් කේන්ද්‍රස්ථානයක පිහිටීම`);
    }
    if (exLord && ([1, 4, 7, 10].includes(hOf(exLord)) || (moon && [1, 4, 7, 10].includes(getWholeSignHouse(exLord.rashi, moon.rashi))))) {
      reasons.push(`එම රාශියේ උච්ච වන ග්‍රහයා (${exLord.name_si}) කේන්ද්‍රස්ථානයක පිහිටීම`);
    }
    if (debLord && doesPlanetAspectRashi(debLordEn, debLord.rashi, p.rashi)) {
      reasons.push(`නීච රාශි අධිපති ${debLord.name_si} ග්‍රහයාගේ දෘෂ්ටිය ලැබීම`);
    }
    if (p.rashi === deb.rashi) {
      // Planet that gets exalted in this sign sitting with debilitated planet
      const exaltedHere = Object.entries(EXALTATION).find(
        ([k, v]) => k !== 'Rahu' && k !== 'Ketu' && v.rashi === deb.rashi
      )?.[0];
      if (exaltedHere && planets[exaltedHere]?.rashi === p.rashi) {
        reasons.push(`${PLANET_SI_MAP[exaltedHere]} ග්‍රහයා සමඟ සංයෝගවීම`);
      }
    }

    if (reasons.length > 0) {
      yogas.push({
        id: `neecha_bhanga_${pName.toLowerCase()}`,
        name_si: `නීච භංග රාජ යෝගය (${p.name_si})`,
        name_en: `Neecha Bhanga Raja Yoga (${pName})`,
        category_si: 'රාජ යෝග (භංග)',
        description_si: `${p.name_si} ග්‍රහයා ${p.rashi_name_si} රාශියේ නීචව සිටියද, සම්ප්‍රදායික නියමයන් අනුව එම නීචත්වය භංග වී ඇත.`,
        effect_si: 'ආරම්භයේදී අභියෝග පැවතියද, වයස හා දශා කාල සමඟ කැපී පෙනෙන නැගිටීමක් හා සාර්ථකත්වයක් ගෙනදෙයි.',
        factors: [`නීච ග්‍රහයා: ${p.name_si} (${p.rashi_name_si})`, ...reasons],
        strength_si: reasons.length >= 2 ? 'ප්‍රබල' : 'මධ්‍යම',
        is_auspicious: true,
      });
    }
  }

  // 8. Viparita Raja Yogas (Harsha, Sarala, Vimala): 6/8/12 lords placed in 6/8/12
  const vrySpecs = [
    { id: 'harsha', lordHouse: 6, si: 'හර්ෂ විපරීත රාජ යෝගය', en: 'Harsha Viparita Raja Yoga', effect: 'සතුරන්, තරඟ හා අභියෝග ජයගැනීමේ විශේෂ හැකියාව.' },
    { id: 'sarala', lordHouse: 8, si: 'සරල විපරීත රාජ යෝගය', en: 'Sarala Viparita Raja Yoga', effect: 'නොසිතූ දුෂ්කරතා මැද ධෛර්යය, දීර්ඝායුෂ හා කීර්තිය.' },
    { id: 'vimala', lordHouse: 12, si: 'විමල විපරීත රාජ යෝගය', en: 'Vimala Viparita Raja Yoga', effect: 'අරපිරිමැස්ම, ස්වාධීනත්වය හා අන් අයගේ විශ්වාසය දිනාගැනීම.' },
  ];
  for (const spec of vrySpecs) {
    const l = lordOfHouse(spec.lordHouse);
    if (!l.planet) continue;
    const placedH = hOf(l.planet);
    if ([6, 8, 12].includes(placedH)) {
      yogas.push({
        id: spec.id,
        name_si: spec.si,
        name_en: spec.en,
        category_si: 'විපරීත රාජ යෝග',
        description_si: `${spec.lordHouse} වැන්නාධිපති ${l.si} ග්‍රහයා ${placedH} වන දුෂ්ඨානයේ පිහිටා ඇත.`,
        effect_si: spec.effect,
        factors: [`${spec.lordHouse} වැන්නේ අධිපති: ${l.si}`, `පිහිටි භාවය: ${placedH} වැන්න`],
        strength_si: 'මධ්‍යම',
        is_auspicious: true,
      });
    }
  }

  // 9. Lunar Yogas: Sunapha, Anapha, Durudhara, Kemadruma (excluding Sun, Rahu, Ketu)
  if (moon) {
    const nonLuminaryPlanets = [mars, mercury, jupiter, venus, saturn].filter(Boolean) as PlanetData[];
    const in2ndFromMoon = nonLuminaryPlanets.filter((p) => getWholeSignHouse(p.rashi, moon.rashi) === 2);
    const in12thFromMoon = nonLuminaryPlanets.filter((p) => getWholeSignHouse(p.rashi, moon.rashi) === 12);

    if (in2ndFromMoon.length > 0 && in12thFromMoon.length > 0) {
      yogas.push({
        id: 'durudhara',
        name_si: 'දුරුධරා යෝගය',
        name_en: 'Durudhara Yoga',
        category_si: 'චන්ද්‍ර යෝග',
        description_si: `සඳු දෙපසම (2 හා 12 වැන්නේ) ග්‍රහයින් පිහිටා තිබීමෙන් මනසට හා ජීවිතයට ස්ථාවරත්වය ලැබේ.`,
        effect_si: 'ධන සම්පත්, උපකාර ලැබීම, පහසුකම් සහ සමාජ ගෞරවය වර්ධනය කරයි.',
        factors: [
          `සඳුගෙන් 2: ${in2ndFromMoon.map((p) => p.name_si).join(', ')}`,
          `සඳුගෙන් 12: ${in12thFromMoon.map((p) => p.name_si).join(', ')}`,
        ],
        strength_si: 'ප්‍රබල',
        is_auspicious: true,
      });
    } else if (in2ndFromMoon.length > 0) {
      yogas.push({
        id: 'sunapha',
        name_si: 'සුනඵා යෝගය',
        name_en: 'Sunapha Yoga',
        category_si: 'චන්ද්‍ර යෝග',
        description_si: `සඳුගෙන් 2 වැන්නේ ${in2ndFromMoon.map((p) => p.name_si).join(', ')} පිහිටීම.`,
        effect_si: 'ස්වයං උත්සාහයෙන් ධනය උපයා ගැනීම, බුද්ධිය සහ සමාජ පිළිගැනීම.',
        factors: [`සඳු: ${moon.rashi_name_si}`, `සඳුගෙන් 2 වැන්න: ${in2ndFromMoon.map((p) => p.name_si).join(', ')}`],
        strength_si: 'මධ්‍යම',
        is_auspicious: true,
      });
    } else if (in12thFromMoon.length > 0) {
      yogas.push({
        id: 'anapha',
        name_si: 'අනඵා යෝගය',
        name_en: 'Anapha Yoga',
        category_si: 'චන්ද්‍ර යෝග',
        description_si: `සඳුගෙන් 12 වැන්නේ ${in12thFromMoon.map((p) => p.name_si).join(', ')} පිහිටීම.`,
        effect_si: 'යහපත් පෞරුෂය, සෞඛ්‍යය, කීර්තිය සහ ආත්ම අභිමානය.',
        factors: [`සඳු: ${moon.rashi_name_si}`, `සඳුගෙන් 12 වැන්න: ${in12thFromMoon.map((p) => p.name_si).join(', ')}`],
        strength_si: 'මධ්‍යම',
        is_auspicious: true,
      });
    } else {
      // Check classical Kemadruma cancellation: any planet (other than Sun/Rahu/Ketu) in Kendra from Lagna or Moon, or conjunct Moon
      const conjunctMoon = nonLuminaryPlanets.some((p) => p.rashi === moon.rashi);
      const kendraFromLagna = nonLuminaryPlanets.some((p) => [1, 4, 7, 10].includes(hOf(p)));
      const kendraFromMoon = nonLuminaryPlanets.some((p) => [4, 7, 10].includes(getWholeSignHouse(p.rashi, moon.rashi)));
      const cancelled = conjunctMoon || kendraFromLagna || kendraFromMoon;
      yogas.push({
        id: 'kemadruma',
        name_si: 'කේමද්‍රැම යෝගය',
        name_en: 'Kemadruma Yoga',
        category_si: 'චන්ද්‍ර යෝග',
        description_si: 'සඳුගෙන් 2 හා 12 වැන්නේ රවි/රාහු/කේතු හැර වෙනත් ග්‍රහයින් නොපිහිටීම.',
        effect_si: cancelled
          ? 'කේන්ද්‍රස්ථානගත ග්‍රහ බලපෑමෙන් කේමද්‍රැම තත්ත්වය භංග වී ඇති බැවින් අහිතකර බලපෑම අවම වේ.'
          : 'මානසික තනිකම හෝ අවස්ථා ගැළපීම්වල ප්‍රමාද ඇතිවිය හැකි බැවින් ධනාත්මක සබඳතා වර්ධනය කරගත යුතුය.',
        factors: [
          `සඳු: ${moon.rashi_name_si}`,
          cancelled ? 'භංග සාධකය: කේන්ද්‍රයේ හෝ සඳු සමඟ ග්‍රහයින් පිහිටීම' : 'භංග සාධක හමු නොවීය',
        ],
        strength_si: cancelled ? 'භංග වී ඇත' : 'මධ්‍යම',
        is_auspicious: cancelled,
        is_cancelled: cancelled,
      });
    }
  }

  // 10. Adhi Yoga: Natural benefics (Mercury, Jupiter, Venus) in 6, 7, 8 from Moon
  if (moon) {
    const beneficsIn678 = [mercury, jupiter, venus].filter(
      (p) => p && [6, 7, 8].includes(getWholeSignHouse(p.rashi, moon.rashi))
    ) as PlanetData[];
    if (beneficsIn678.length >= 2) {
      yogas.push({
        id: 'adhi_yoga',
        name_si: 'අධි යෝගය',
        name_en: 'Adhi Yoga',
        category_si: 'ශුභ රාජ යෝග',
        description_si: `සඳුගෙන් 6, 7, 8 වැන්නේ ශුභ ග්‍රහයින් (${beneficsIn678.map((p) => p.name_si).join(', ')}) පිහිටීම.`,
        effect_si: 'විශ්වසනීය නායකත්වය, යහපත් සෞඛ්‍යය සහ ජීවිතයේ උසස් ජයග්‍රහණ.',
        factors: beneficsIn678.map((p) => `${p.name_si}: සඳුගෙන් ${getWholeSignHouse(p.rashi, moon.rashi)} වැන්න`),
        strength_si: beneficsIn678.length === 3 ? 'අති ප්‍රබල' : 'ප්‍රබල',
        is_auspicious: true,
      });
    }
  }

  // 11. Guru-Chandala Yoga (Jupiter + Rahu exact sign conjunction)
  if (jupiter && rahu && jupiter.rashi === rahu.rashi) {
    const sep = angularDistance(jupiter.longitude, rahu.longitude);
    yogas.push({
      id: 'guru_chandala',
      name_si: 'ගුරු–චණ්ඩාල යෝගය',
      name_en: 'Guru-Chandala Yoga',
      category_si: 'මිශ්‍ර / සංයෝග යෝග',
      description_si: `ගුරු සහ රාහු ${jupiter.rashi_name_si} රාශියේ (${sep.toFixed(1)}° පරතරයකින්) සංයෝගව පිහිටා ඇත.`,
      effect_si: 'සාම්ප්‍රදායික නොවන චින්තනය, නව තාක්ෂණය හා පර්යේෂණ කෙරෙහි ඇල්ම; ආචාරධර්ම හා ගුරුවරුන් සමඟ ඉවසීම වැදගත් වේ.',
      factors: [`ගුරු: ${jupiter.rashi_name_si}`, `රාහු: ${rahu.rashi_name_si}`, `පරතරය: ${sep.toFixed(1)}°`],
      strength_si: sep <= 10 ? 'ප්‍රබල' : 'මධ්‍යම',
      is_auspicious: false,
    });
  }

  // 12. Strict Kala Sarpa Yoga: ALL 7 classical planets strictly hemmed on one side of Rahu–Ketu axis
  if (rahu && ketu) {
    const rahuLon = normalize360(rahu.longitude);
    const ketuLon = normalize360(ketu.longitude);
    const seven = [sun, moon, mars, mercury, jupiter, venus, saturn].filter(Boolean) as PlanetData[];
    if (seven.length === 7) {
      const arcTo = (from: number, to: number) => normalize360(to - from);
      const rahuToKetu = arcTo(rahuLon, ketuLon); // ~180°
      const allRahuToKetu = seven.every((p) => {
        const a = arcTo(rahuLon, p.longitude);
        return a > 0 && a < rahuToKetu;
      });
      const allKetuToRahu = seven.every((p) => {
        const a = arcTo(ketuLon, p.longitude);
        return a > 0 && a < arcTo(ketuLon, rahuLon);
      });
      if (allRahuToKetu || allKetuToRahu) {
        yogas.push({
          id: 'kala_sarpa',
          name_si: 'කාල සර්ප යෝගය',
          name_en: 'Kala Sarpa Yoga',
          category_si: 'සංයෝග යෝග',
          description_si: 'රවි සිට ශනි දක්වා සියලුම ග්‍රහයින් 7 දෙනා රාහු–කේතු අක්ෂයේ එක් පැත්තකම සම්පූර්ණයෙන්ම පිහිටා ඇත.',
          effect_si: 'ජීවිතයේ උත්පාත පතන හා දැඩි උත්සාහයෙන් පසු ලැබෙන විශේෂ දියුණුව පෙන්වයි. බියවිය යුතු නැති අතර ඉවසීම හා පුණ්‍ය කටයුතු වැදගත් වේ.',
          factors: [
            `රාහු: ${rahu.rashi_name_si} ${rahu.degree_in_rashi.toFixed(1)}°`,
            `කේතු: ${ketu.rashi_name_si} ${ketu.degree_in_rashi.toFixed(1)}°`,
            allRahuToKetu ? 'දිශාව: රාහු සිට කේතු දක්වා' : 'දිශාව: කේතු සිට රාහු දක්වා',
          ],
          strength_si: 'මධ්‍යම',
          is_auspicious: false,
        });
      }
    }
  }

  // 13. Kuja (Mangala) Dosha with classical cancellations
  if (mars) {
    const hLagna = hOf(mars);
    const hMoon = moon ? getWholeSignHouse(mars.rashi, moon.rashi) : 0;
    const hVenus = venus ? getWholeSignHouse(mars.rashi, venus.rashi) : 0;
    const doshaHouses = [1, 2, 4, 7, 8, 12];
    const fromLagna = doshaHouses.includes(hLagna);
    const fromMoon = doshaHouses.includes(hMoon);
    if (fromLagna || fromMoon) {
      const cancellations: string[] = [];
      if (mars.is_own_sign) cancellations.push('කුජ ස්වක්ෂේත්‍රව (මේෂ/වෘශ්චික) පිහිටීම');
      if (mars.is_exalted) cancellations.push('කුජ උච්චව (මකර) පිහිටීම');
      if (jupiter && (jupiter.rashi === mars.rashi || doesPlanetAspectRashi('Jupiter', jupiter.rashi, mars.rashi))) {
        cancellations.push('ගුරුගේ සංයෝගය හෝ ශුභ දෘෂ්ටිය ලැබීම');
      }
      if (mars.rashi === 5 || mars.rashi === 11) {
        cancellations.push(`කුජ ${RASHI_NAMES_SI[mars.rashi - 1]} රාශියේ පිහිටීම (සම්ප්‍රදායික අපවාදය)`);
      }
      if (hLagna === 2 && (mars.rashi === 3 || mars.rashi === 6)) {
        cancellations.push('2 වැන්නේ මිථුන/කන්‍යා රාශියේ කුජ පිහිටීම');
      }
      const cancelled = cancellations.length > 0;
      yogas.push({
        id: 'kuja_dosha',
        name_si: 'කුජ (මංගල) දෝෂය',
        name_en: 'Kuja / Mangala Dosha',
        category_si: 'විවාහ දෝෂ පරීක්ෂාව',
        description_si: `කුජ ග්‍රහයා ලග්නයෙන් ${hLagna} වැන්නේ${moon ? `, සඳුගෙන් ${hMoon} වැන්නේ` : ''}${venus ? `, සිකුරුගෙන් ${hVenus} වැන්නේ` : ''} පිහිටා ඇත.`,
        effect_si: cancelled
          ? 'සම්ප්‍රදායික නියමයන් අනුව මෙම කුජ දෝෂය භංග වී (අඩුවී) ඇත.'
          : 'විවාහයේදී ඉවසීම, සන්නිවේදනය සහ පොරොන්දම්/කේන්දර ගැළපීම වැදගත් වේ.',
        factors: [
          `කුජ: ${mars.rashi_name_si} (ලග්නයෙන් ${hLagna} වැන්න)`,
          ...(moon ? [`සඳුගෙන්: ${hMoon} වැන්න`] : []),
          ...(cancellations.length ? cancellations : ['භංග සාධක හමු නොවීය']),
        ],
        strength_si: cancelled ? 'භංග වී ඇත' : hLagna === 7 || hLagna === 8 ? 'ප්‍රබල' : 'මධ්‍යම',
        is_auspicious: cancelled,
        is_cancelled: cancelled,
        cancellation_reason_si: cancelled ? cancellations.join('; ') : undefined,
      });
    }
  }

  return yogas;
}
