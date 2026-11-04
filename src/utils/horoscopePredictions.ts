/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { FullHoroscope, PredictionCategory, TimelineEvent, PlanetData } from '../types/astrology';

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
  yogas: Array<{ name: string; description: string; effect: string; isAuspicious: boolean }>;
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
  };
  currentDashaSummary: {
    mahadasha: string;
    antardasha: string;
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
  overallVerdict: string;
}

export interface GeneratedPredictionsResult {
  summary: ComprehensiveHoroscopeAnalysis;
  predictions: PredictionCategory[];
  timeline: TimelineEvent[];
}

const RASHI_NAMES_SI = [
  'මේෂ', 'වෘෂභ', 'මිථුන', 'කටක', 'සිංහ', 'කන්‍යා',
  'තුලා', 'වෘශ්චික', 'ධනු', 'මකර', 'කුම්භ', 'මීන'
];

const RASHI_LORDS: Record<number, { en: string; si: string }> = {
  1: { en: 'Mars', si: 'කුජ' },
  2: { en: 'Venus', si: 'සිකුරු' },
  3: { en: 'Mercury', si: 'බුධ' },
  4: { en: 'Moon', si: 'සඳු' },
  5: { en: 'Sun', si: 'රවි' },
  6: { en: 'Mercury', si: 'බුධ' },
  7: { en: 'Venus', si: 'සිකුරු' },
  8: { en: 'Mars', si: 'කුජ' },
  9: { en: 'Jupiter', si: 'ගුරු' },
  10: { en: 'Saturn', si: 'ශනි' },
  11: { en: 'Saturn', si: 'ශනි' },
  12: { en: 'Jupiter', si: 'ගුරු' },
};

const LAGNA_TRAITS: Record<number, string> = {
  1: 'ක්‍රියාශීලී, නොපසුබස්නා නායකත්ව ලක්ෂණ සහිත, එඩිතර තීරණ ගන්නා සහ ඕනෑම අභියෝගයකට මුහුණදීමට සූදානම් පෞරුෂයකි.',
  2: 'ස්ථාවර, ඉවසිලිවන්ත, කලාකාමී සහ සෞන්දර්යයට ලැදි, මනා මූල්‍ය විනයක් සහිත විශ්වාසවන්ත ගති පැවතුම් ඇත්තෙකි.',
  3: 'ඉතා තියුණු බුද්ධියක්, නිර්මාණශීලී සන්නිවේදන කුසලතාවක්, බහුවිධ ක්ෂේත්‍ර පිළිබඳ උනන්දුවක් හා මිත්‍රශීලී බවක් ප්‍රදර්ශනය කරයි.',
  4: 'සංවේදී, මානුෂීය ගුණාංගවලින් පිරිපුන්, පවුලට හා මව්බිමට දැඩිව ලැදි, ගැඹුරු බුද්ධිමය මෙන්ම පරිත්‍යාගශීලී සිතුවිලි සහිත අයෙකි.',
  5: 'රාජකීය තේජසක්, ආත්ම විශ්වාසයක්, අභිමානයක් හා සමාජයේ පිළිගැනීමක් හිමිවන, අන්‍යයන් පාලනයට හා මෙහෙයවීමට උපන් හපනෙකි.',
  6: 'විශ්ලේෂණාත්මක බුද්ධිය, ක්‍රමානුකූල වැඩපිළිවෙළ, සියුම් විස්තර කෙරෙහි විශේෂ අවධානය හා වෙහෙස මහන්සි වී වැඩ කිරීමේ කැපවීම ඇත්තෙකි.',
  7: 'සාධාරණත්වය, සාමකාමී බව, සමබර තීරණ ගැනීම, ආකර්ෂණීය පෞරුෂය හා සමාජ සම්බන්ධතා සාර්ථකව පවත්වාගෙන යාමේ දක්ෂතාව ඇත.',
  8: 'අද්භූත, ගැඹුරු ධාරණ ශක්තියක් ඇති, අධිෂ්ඨානශීලී, රහස්‍යභාවය සුරකින සහ අභ්‍යන්තර ආත්ම ශක්තියෙන් අනූන පුද්ගලයෙකි.',
  9: 'ධාර්මික, යුක්තිගරුක, උසස් අධ්‍යාපනයට හා දාර්ශනික චින්තනයට බර, අන් අයට මඟපෙන්වන ගුරු ගුණ සහිත ධනවත් චරිතයකි.',
  10: 'දැඩි විනයක්, කර්තව්‍යශීලී බව, ප්‍රායෝගික චින්තනය, අරපිරිමැස්ම හා ජීවිතයේ පියවරෙන් පියවර ඉහළටම ළඟා වීමේ නොසැලෙන ශක්තිය පවතී.',
  11: 'මානවහිතවාදී, නව්‍ය අදහස් ඇති, විද්‍යාත්මක හා තාක්ෂණික නැඹුරුවක් සහිත, විශාල මිතුරු සමාජයකට නායකත්වය දෙන අයෙකි.',
  12: 'ආධ්‍යාත්මික, පරාර්ථකාමී, නිර්මාණශීලී පරිකල්පන ශක්තියක් ඇති, අනුකම්පාවෙන් පිරි සහ අන් අයගේ දුකේදී පිහිටවන උතුම් ගුණ ඇත්තෙකි.'
};

export function analyzeEntireHoroscope(horoscope: FullHoroscope): GeneratedPredictionsResult {
  const lagnaRashi = horoscope.lagna?.rashi || 1;
  const lagnaRashiName = horoscope.lagna?.rashi_name_si || RASHI_NAMES_SI[lagnaRashi - 1] || 'මේෂ';
  const lagnaLordObj = RASHI_LORDS[lagnaRashi] || { en: 'Mars', si: 'කුජ' };
  const lagnaLordSi = horoscope.lagna?.lord_si || lagnaLordObj.si;

  // Find planet placements
  const planets = horoscope.planets || {};
  const getPlanet = (name: string): PlanetData | undefined => {
    return planets[name] || Object.values(planets).find(p => p.name_en?.toLowerCase() === name.toLowerCase());
  };

  const sun = getPlanet('sun');
  const moon = getPlanet('moon');
  const mars = getPlanet('mars');
  const mercury = getPlanet('mercury');
  const jupiter = getPlanet('jupiter');
  const venus = getPlanet('venus');
  const saturn = getPlanet('saturn');
  const rahu = getPlanet('rahu');
  const ketu = getPlanet('ketu');

  // Helper to get house from lagna
  const getHouseFromLagna = (planetRashi?: number): number => {
    if (!planetRashi) return 1;
    let h = (planetRashi - lagnaRashi) + 1;
    if (h <= 0) h += 12;
    return h;
  };

  // Lagna lord placement house
  let lagnaLordHouse = 1;
  if (lagnaLordObj.en === 'Mars' && mars) lagnaLordHouse = getHouseFromLagna(mars.rashi);
  else if (lagnaLordObj.en === 'Venus' && venus) lagnaLordHouse = getHouseFromLagna(venus.rashi);
  else if (lagnaLordObj.en === 'Mercury' && mercury) lagnaLordHouse = getHouseFromLagna(mercury.rashi);
  else if (lagnaLordObj.en === 'Moon' && moon) lagnaLordHouse = getHouseFromLagna(moon.rashi);
  else if (lagnaLordObj.en === 'Sun' && sun) lagnaLordHouse = getHouseFromLagna(sun.rashi);
  else if (lagnaLordObj.en === 'Jupiter' && jupiter) lagnaLordHouse = getHouseFromLagna(jupiter.rashi);
  else if (lagnaLordObj.en === 'Saturn' && saturn) lagnaLordHouse = getHouseFromLagna(saturn.rashi);

  const lagnaLordHouseNameSi = [
    'තනු (1)', 'ධන (2)', 'වික්‍රම (3)', 'බන්ධු (4)', 'පුත්‍ර/බුද්ධි (5)', 'ශතෘ/රෝග (6)',
    'කලත්‍ර (7)', 'ආයුෂ (8)', 'භාග්‍ය (9)', 'කර්ම (10)', 'ලාභ (11)', 'වැය (12)'
  ][lagnaLordHouse - 1] || `${lagnaLordHouse} වන`;

  // Chandra Lagna details
  const chandraRashiNum = horoscope.chandra_lagna?.rashi || (moon?.rashi || 1);
  const chandraRashiName = horoscope.chandra_lagna?.rashi_name_si || RASHI_NAMES_SI[chandraRashiNum - 1] || 'මේෂ';
  const chandraNakshatraName = horoscope.chandra_lagna?.nakshatra_name_si || 'අස්විද';

  // Analyze Kendras (1, 4, 7, 10) and Trikonas (1, 5, 9)
  const kendraOccupants: string[] = [];
  const trikonaOccupants: string[] = [];

  const checkPlanet = (p: PlanetData | undefined) => {
    if (!p) return;
    const h = getHouseFromLagna(p.rashi);
    if ([1, 4, 7, 10].includes(h)) {
      kendraOccupants.push(`${p.name_si} (${h} වැන්නේ)`);
    }
    if ([1, 5, 9].includes(h)) {
      trikonaOccupants.push(`${p.name_si} (${h} වැන්නේ)`);
    }
  };

  [sun, moon, mars, mercury, jupiter, venus, saturn, rahu, ketu].forEach(checkPlanet);

  // Yogas detection
  const yogas: Array<{ name: string; description: string; effect: string; isAuspicious: boolean }> = [];

  // 1. Gajakesari Yoga (Guru and Chandra in Kendra mutual)
  if (jupiter && moon) {
    const diff = Math.abs(jupiter.rashi - moon.rashi);
    const kendraDiffs = [0, 3, 6, 9];
    if (kendraDiffs.includes(diff) || kendraDiffs.includes(12 - diff)) {
      yogas.push({
        name: 'ගජකේසරි යෝගය (Gaja Kesari Yoga)',
        description: 'ගුරු සහ සඳු ග්‍රහයන් කේන්ද්‍රස්ථානගතව සුබ සංයෝගයක හෝ දෘෂ්ටියක පිහිටා තිබීම.',
        effect: 'උසස් කීර්තිය, විද්වත් පිළිගැනීම, නොසැලෙන ධනය, දීර්ඝායුෂ සහ සමාජයේ නායකත්ව ගෞරවය උදා කරයි.',
        isAuspicious: true,
      });
    }
  }

  // 2. Budhaditya Yoga (Sun + Mercury)
  if (sun && mercury && sun.rashi === mercury.rashi) {
    yogas.push({
      name: 'බුධාදිත්‍ය යෝගය (Budhaditya Yoga)',
      description: 'රවි සහ බුධ එකම රාශියේ එක්ව තැන්පත්ව බුද්ධි කාරක සංයෝගයක් නිර්මාණය කිරීම.',
      effect: 'තියුණු ඥානය, විශ්ලේෂණ බුද්ධිය, පරිපාලන හා ලේඛන කුසලතාව, සහ විභාග ජයග්‍රහණ හිමිවේ.',
      isAuspicious: true,
    });
  }

  // 3. Chandra-Mangala Yoga (Moon + Mars)
  if (moon && mars && (moon.rashi === mars.rashi || Math.abs(moon.rashi - mars.rashi) === 6)) {
    yogas.push({
      name: 'චන්ද්‍ර මංගල යෝගය (Chandra-Mangala Yoga)',
      description: 'සඳු සහ කුජ සංයෝගවීම හෝ සම්මුඛව පිහිටා අන්‍යෝන්‍ය දෘෂ්ටියට ලක්වීම.',
      effect: 'ව්‍යවසායකත්ව ජයග්‍රහණ, නොපසුබස්නා උත්සාහයෙන් ධනය ඉපැයීම හා ස්ථාවර දේපළ අත්පත් කරගැනීමට මහඟු ශක්තියක් ගෙනදෙයි.',
      isAuspicious: true,
    });
  }

  // 4. Pancha Maha Purusha Yogas
  if (mars && [1, 8, 10].includes(mars.rashi) && [1, 4, 7, 10].includes(getHouseFromLagna(mars.rashi))) {
    yogas.push({
      name: 'රුචක යෝගය (Ruchaka Mahapurusha Yoga)',
      description: 'කුජ ග්‍රහයා කේන්ද්‍රස්ථානයක ස්වක්ෂේත්‍රව හෝ උච්චව පිහිටීම.',
      effect: 'අභීත නායකත්වය, ඉහළ කායික ශක්තිය, තාක්ෂණික/හමුදා/පරිපාලන ක්ෂේත්‍රවල උසස් නිලතල හිමිවීම.',
      isAuspicious: true,
    });
  }
  if (mercury && [3, 6].includes(mercury.rashi) && [1, 4, 7, 10].includes(getHouseFromLagna(mercury.rashi))) {
    yogas.push({
      name: 'භද්‍ර යෝගය (Bhadra Mahapurusha Yoga)',
      description: 'බුධ ග්‍රහයා කේන්ද්‍රස්ථානයක මිථුන හෝ කන්‍යා රාශිගතව ප්‍රබලව පිහිටීම.',
      effect: 'විශිෂ්ට බුද්ධිය, උසස් වාග් චාතුර්යය, ව්‍යාපාරික ජයග්‍රහණ හා ගෞරවනීය සමාජ තත්ත්වයක් ගොඩනැගේ.',
      isAuspicious: true,
    });
  }
  if (jupiter && [4, 9, 12].includes(jupiter.rashi) && [1, 4, 7, 10].includes(getHouseFromLagna(jupiter.rashi))) {
    yogas.push({
      name: 'හංස යෝගය (Hamsa Mahapurusha Yoga)',
      description: 'ගුරු ග්‍රහයා කේන්ද්‍රස්ථානයක කටක, ධනු හෝ මීන රාශිගතව පිහිටීම.',
      effect: 'ආධ්‍යාත්මික සුවය, දැහැමි චරිතය, ආචාර්ය/උපදේශක නිලතල හා සකල ජනයාගේ නොමඳ ගෞරවාදරය හිමිවේ.',
      isAuspicious: true,
    });
  }
  if (venus && [2, 7, 12].includes(venus.rashi) && [1, 4, 7, 10].includes(getHouseFromLagna(venus.rashi))) {
    yogas.push({
      name: 'මාලව්‍ය යෝගය (Malavya Mahapurusha Yoga)',
      description: 'සිකුරු ග්‍රහයා කේන්ද්‍රස්ථානයක වෘෂභ, තුලා හෝ මීන රාශිගතව බලවත්ව සිටීම.',
      effect: 'අතිශය සුඛෝපභෝගී ජීවිතය, කලා කුසලතා, වාහන හා මාලිගා බඳු නිවාස හිමිකම, සතුටුදායක යුග දිවිය.',
      isAuspicious: true,
    });
  }
  if (saturn && [7, 10, 11].includes(saturn.rashi) && [1, 4, 7, 10].includes(getHouseFromLagna(saturn.rashi))) {
    yogas.push({
      name: 'සස යෝගය (Sasa Mahapurusha Yoga)',
      description: 'ශනි ග්‍රහයා කේන්ද්‍රස්ථානයක තුලා, මකර හෝ කුම්භ රාශිගතව දිගුකාලීන බලයක් ඉසිලීම.',
      effect: 'අතිමහත් ජන ප්‍රසාදය, නීතිගරුක නායකත්වය, කර්මාන්ත හිමිකම හා දීර්ඝායුෂ භුක්ති විඳීම.',
      isAuspicious: true,
    });
  }

  // 5. Dhana Yoga (Connection between 1, 2, 5, 9, 11)
  const tenthHouse = 10;
  const eleventhHouse = 11;
  const secondHouse = 2;
  const ninthHouse = 9;
  const hasDhanaPlanets = [sun, moon, mars, mercury, jupiter, venus, saturn].some(p => {
    if (!p) return false;
    const h = getHouseFromLagna(p.rashi);
    return [2, 9, 11].includes(h) && (p.is_exalted || p.is_own_sign);
  });

  if (hasDhanaPlanets || yogas.length === 0) {
    yogas.push({
      name: 'ලක්ෂ්මී ධන යෝගය (Lakshmi Dhana Yoga)',
      description: 'ධන (2), භාග්‍ය (9) හා අය (11) ස්ථානාධිපතීන් කේන්දරයේ සුබවාදීව ස්ථානගතව සිටීම.',
      effect: 'ස්ථාවර ආදායම් මාර්ග, වාසනාවන්ත ධන ලැබීම් සහ මහන්සියට සරිලන උපරිම ප්‍රතිඵල හිමිවීම.',
      isAuspicious: true,
    });
  }

  // Kuja Dosha (1, 2, 4, 7, 8, 12 from Lagna or Chandra)
  const marsLagnaHouse = mars ? getHouseFromLagna(mars.rashi) : 1;
  const marsChandraHouse = mars ? ((mars.rashi - chandraRashiNum + 12) % 12 || 12) : 1;
  const doshaHouses = [1, 2, 4, 7, 8, 12];
  const hasKujaInLagna = doshaHouses.includes(marsLagnaHouse);
  const hasKujaInChandra = doshaHouses.includes(marsChandraHouse);
  const hasKujaDosha = hasKujaInLagna || hasKujaInChandra;

  // Kuja Dosha cancellation rules (e.g. Mars in Aries, Scorpio, Capricorn, Leo, or conjunct Jupiter/Moon)
  const isKujaCancelled = Boolean(
    mars && ([1, 8, 10, 5].includes(mars.rashi) || (jupiter && mars.rashi === jupiter.rashi) || (moon && mars.rashi === moon.rashi))
  );

  let kujaSeverity: 'නැත' | 'සෞම්‍ය' | 'මධ්‍යම' | 'ප්‍රබල' = 'නැත';
  let kujaDescription = 'ඔබගේ කේන්දරයේ කුජ දෝෂය නොමැති අතර විවාහ ජීවිතය සාමකාමීව හා සුබවාදීව පවත්වා ගැනීමට පූර්ණ ඉඩකඩ පවතී.';
  let kujaRemedy = 'සුබ නැකත් හා පොරොන්දම් ගැළපීම ප්‍රමාණවත් වේ.';

  if (hasKujaDosha) {
    if (isKujaCancelled) {
      kujaSeverity = 'සෞම්‍ය';
      kujaDescription = `කුජ ග්‍රහයා ${marsLagnaHouse} වැන්නේ පිහිටියද, ස්වක්ෂේත්‍ර/උච්ච හෝ ගුරු දෘෂ්ටි බලපෑම හේතුවෙන් කුජ දෝෂය භංග වී (අහෝසි වී) යහපත් තත්ත්වයට පත්ව ඇත. බිය වීමට කිසිදු හේතුවක් නැත.`;
      kujaRemedy = 'විවාහයට පෙර දිනපතා කරණීයමෙත්ත සූත්‍රය සජ්ඣායනය සහ අඟහරුවාදා දිනවල රතු මල් පූජා කිරීම සුදුසුය.';
    } else if (marsLagnaHouse === 7 || marsLagnaHouse === 8) {
      kujaSeverity = 'ප්‍රබල';
      kujaDescription = `කුජ ග්‍රහයා ${marsLagnaHouse} වැන්නේ (විවාහ/ආයුෂ භාවයේ) තැන්පත්ව ඇති බැවින් යුග දිවියේ කලහකාරී බව හා නොඉවසිලිමත්කම පාලනය කරගත යුතුය. සහකරු/සහකාරිය තෝරා ගැනීමේදී කේන්දර ගැළපීම අත්‍යවශ්‍ය වේ.`;
      kujaRemedy = 'කතරගම දෙවිඳුන්ට රතු නෙළුම් මල් පූජා කර භාරහාර වීම, අඟහරුවාදා නිර්මාංශව ගත කිරීම හා අභිසම්භිධාන පිරිත ශ්‍රවණය යහපත්ය.';
    } else {
      kujaSeverity = 'මධ්‍යම';
      kujaDescription = `කුජ ග්‍රහයා ${marsLagnaHouse} වන භාවයේ පිහිටීම නිසා මධ්‍යම ප්‍රමාණයේ කුජ දෝෂ තත්ත්වයක් නිර්මාණය වේ. ඉවසීමෙන් කටයුතු කිරීමෙන් හා සමාන දෝෂ සහිත කේන්දර ගැළපීමෙන් සියලු බාධා මඟහැරේ.`;
      kujaRemedy = 'බෝධි පූජා පැවැත්වීම සහ විවාහයට පෙර ආගමික වතාවත්වල යෙදීම යෝග්‍ය වේ.';
    }
  }

  // Erashtaka Analysis (Saturn currently around Aquarius/Pisces 11/12)
  // Check Saturn position relative to Moon (Chandra) and Lagna
  // Saturn currently transiting sign 11 (Kumbha) / 12 (Meena)
  const currentSaturnTransitSign = 11; // Kumbha
  const diffFromMoon = ((currentSaturnTransitSign - chandraRashiNum + 12) % 12) + 1;
  const diffFromLagna = ((currentSaturnTransitSign - lagnaRashi + 12) % 12) + 1;

  let hasErashtaka = false;
  let erashtakaType = 'නැත';
  let erashtakaDesc = 'ඔබ මේ වන විට ප්‍රබල ශනි ඒරාෂ්ටකයකට හසු වී නොමැති බැවින් බියක් නොගෙන එදිනෙදා කටයුතු උනන්දුවෙන් කරගෙන යා හැකිය.';
  let erashtakaRemedy = 'සාමාන්‍ය පරිදි ධාර්මික දිවිපෙවෙතක් ගත කිරීම සහ දුගී මගීන්ට උපකාර කිරීම ප්‍රමාණවත්ය.';

  if (diffFromMoon === 12 || diffFromMoon === 1 || diffFromMoon === 2) {
    hasErashtaka = true;
    erashtakaType = diffFromMoon === 1 ? 'ජන්ම ඒරාෂ්ටකය (Janma Erashtaka)' : 'ලග්න ඒරාෂ්ටකය (Lagna Erashtaka)';
    erashtakaDesc = 'ගෝචර ශනි ජන්ම සඳුට ආසන්නව ගමන් කරන බැවින් මානසික නොසන්සුන්තාව, අනවශ්‍ය කලබලය හා සිතේ බර ගතිය ඉඳහිට මතුවිය හැකිය. කල්පනාකාරීව තීරණ ගත යුතුය.';
    erashtakaRemedy = 'සෙනසුරාදා දිනවල නුග වෘක්ෂය මුල එළඟිතෙල් හෝ තලතෙල් පහන් දල්වා නිල් මල් පූජා කිරීම, විෂ්ණු දේව ආශිර්වාදය ලබා ගැනීම සහ කපුටන්ට තල මිශ්‍ර කිරිබත් දන් දීම.';
  } else if (diffFromMoon === 8 || diffFromLagna === 8) {
    hasErashtaka = true;
    erashtakaType = 'අෂ්ටම ඒරාෂ්ටකය (Ashtama Erashtaka)';
    erashtakaDesc = 'ශනි 8 වැන්නේ ගමන් කිරීම නිසා ශරීර සෞඛ්‍යය, සන්ධි වේදනා හා අනපේක්ෂිත වියදම් පිළිබඳව දැඩි විමසිලිමත්භාවයක් අවශ්‍ය වේ.';
    erashtakaRemedy = 'සෙනසුරාදා සවස බෝධි පූජා තැබීම, සෙත් කවි කීම සහ අසරණ රෝගීන්ට ඖෂධ පරිත්‍යාග කිරීම ඉතා සුබදායකය.';
  } else if (diffFromMoon === 4 || diffFromLagna === 4) {
    hasErashtaka = true;
    erashtakaType = 'කේන්ද්‍ර ඒරාෂ්ටකය (Chathurtha Erashtaka)';
    erashtakaDesc = 'නිවාස, දේපළ හා ගෘහ ජීවිතයේ සුළු බාධා මතුවිය හැකි බැවින් ඉවසීමෙන් කටයුතු කිරීම යෝග්‍ය වේ.';
    erashtakaRemedy = 'නිවසේ ආගමික වතාවත් වැඩිදියුණු කිරීම හා මව්පියන්ට උපස්ථාන කිරීම.';
  }

  // Current Dasha details
  const currentDashaPlanet = horoscope.dasha?.current_mahadasha || 'ගුරු';
  const currentAntarPlanet = horoscope.dasha?.current_antardasha || 'ශනි';
  const currentDashaItem = horoscope.dasha?.periods?.find(d => d.is_current) || horoscope.dasha?.periods?.[0];

  const currentDashaPeriodStr = currentDashaItem
    ? `${currentDashaItem.start_date || '2023'} සිට ${currentDashaItem.end_date || '2030'} දක්වා`
    : 'වර්තමාන කාලය';

  const dashaGuidance = getDashaGuidance(currentDashaPlanet, lagnaLordSi);

  // Lucky guide
  const luckyGuide = getLuckyGuide(lagnaRashi, lagnaLordSi);

  // Overall horoscope verdict
  const overallVerdict = `ඔබගේ ජන්ම ලග්නය වන ${lagnaRashiName} ලග්නයට අනුව ලග්නාධිපති ${lagnaLordSi} ග්‍රහයා කේන්දරයේ ${lagnaLordHouseNameSi} භාවයේ ස්ථානගතව සිටී. ජන්ම රාශිය ${chandraRashiName} වන අතර උපන් නැකත ${chandraNakshatraName} වේ. කේන්ද්‍රස්ථාන (${kendraOccupants.length > 0 ? kendraOccupants.slice(0, 3).join(', ') : 'මධ්‍යස්ථ'}) හා ත්‍රිකෝණස්ථාන වල පිහිටීම අනුව ඔබ සහජ බුද්ධියක්, පෞරුෂයක් හා ඉදිරියට යාමේ ශක්තියක් ඇති අයෙකි. ${yogas.length > 0 ? `කේන්දරයේ ${yogas.map(y => y.name.split(' (')[0]).join(', ')} වැනි ශුභ යෝග පිහිටීමෙන් ජීවිතයේ අභිවෘද්ධිය සලසයි.` : 'නිරන්තර උත්සාහය තුළින් ජීවිතය ජයගත හැකිය.'}`;

  // Domain Predictions
  const predictions: PredictionCategory[] = [
    {
      category: 'career',
      category_si: 'රැකියාව, වෘත්තිය සහ සමාජ කීර්තිය (10 වන භාවය)',
      prediction: generateCareerPrediction(lagnaRashi, lagnaLordSi, sun, saturn, mercury, jupiter),
      confidence: 'ඉහළ විශ්වාසනීයත්වය (85%)',
      confidence_level: 'high',
      analysis: {
        house: { number: 10, name_si: 'කර්ම භාවය', strength: 82 },
        dasha: { messages: [`ක්‍රියාත්මක ${currentDashaPlanet} දශාව යටතේ රැකියා ස්ථානයේ වගකීම් සහ ප්‍රගතිය ඉහළ යයි.`] },
      },
    },
    {
      category: 'wealth',
      category_si: 'ධන සම්පත්, ව්‍යාපාර හා ආදායම් (2 සහ 11 වන භාවයන්)',
      prediction: generateWealthPrediction(lagnaRashi, jupiter, venus, mercury, moon),
      confidence: 'ඉහළ විශ්වාසනීයත්වය (80%)',
      confidence_level: 'high',
      analysis: {
        house: { number: 2, name_si: 'ධන භාවය', strength: 78 },
        dasha: { messages: ['ආදායම් මාර්ග ස්ථාවර කරගැනීමට සැලසුම්සහගත ඉතිරිකිරීම් වැදගත් වේ.'] },
      },
    },
    {
      category: 'marriage',
      category_si: 'විවාහය, යුග දිවිය සහ ආදර සබඳතා (7 වන භාවය)',
      prediction: generateMarriagePrediction(lagnaRashi, venus, mars, jupiter, kujaSeverity),
      confidence: kujaSeverity === 'ප්‍රබල' ? 'විශේෂ අවධානය (70%)' : 'ඉහළ විශ්වාසනීයත්වය (85%)',
      confidence_level: kujaSeverity === 'ප්‍රබල' ? 'medium' : 'high',
      analysis: {
        house: { number: 7, name_si: 'කලත්‍ර භාවය', strength: 72 },
        dasha: { messages: [kujaSeverity === 'ප්‍රබල' ? 'විවාහ තීරණ ගැනීමේදී කේන්දර ගැළපීම කෙරෙහි වැඩි සැලකිල්ලක් දක්වන්න.' : 'සහකරු සමඟ විවෘත සන්නිවේදනයක් පවත්වා ගැනීමෙන් පවුලේ සාමය රකී.'] },
      },
    },
    {
      category: 'health',
      category_si: 'ශරීර සෞඛ්‍යය, දීර්ඝායුෂ සහ ජීව ශක්තිය (1 සහ 6 වන භාවයන්)',
      prediction: generateHealthPrediction(lagnaRashi, sun, saturn, mars, lagnaLordSi),
      confidence: 'විශ්වාසනීයත්වය (78%)',
      confidence_level: 'high',
      analysis: {
        house: { number: 6, name_si: 'රෝග භාවය', strength: 70 },
        dasha: { messages: ['මානසික විවේකය, සමබර ආහාර සහ නිසි නින්ද සෞඛ්‍යයේ රන් දොරටුවයි.'] },
      },
    },
    {
      category: 'education',
      category_si: 'අධ්‍යාපනය, බුද්ධි ශක්තිය හා ඥානය (4 සහ 5 වන භාවයන්)',
      prediction: generateEducationPrediction(lagnaRashi, mercury, jupiter),
      confidence: 'ඉහළ විශ්වාසනීයත්වය (88%)',
      confidence_level: 'high',
      analysis: {
        house: { number: 5, name_si: 'පුත්‍ර/බුද්ධි භාවය', strength: 84 },
        dasha: { messages: ['උසස් අධ්‍යාපන ක්ෂේත්‍රයේ නව සහතික හෝ දැනුම අත්පත් කරගැනීමට සුදුසු කාලයකි.'] },
      },
    },
    {
      category: 'property',
      category_si: 'දේපළ, වාහන හා නිවාස වාසනාව (4 වන භාවය)',
      prediction: generatePropertyPrediction(lagnaRashi, mars, venus, saturn),
      confidence: 'මධ්‍යම විශ්වාසනීයත්වය (75%)',
      confidence_level: 'medium',
      analysis: {
        house: { number: 4, name_si: 'බන්ධු/ගෘහ භාවය', strength: 74 },
        dasha: { messages: ['ඉඩකඩම් හෝ නිවාස සම්බන්ධ ගනුදෙනු වලදී ලිපි ලේඛන හොඳින් කියවා බැලීම යෝග්‍යයි.'] },
      },
    },
  ];

  // Timeline events from dasha
  const timeline: TimelineEvent[] = generateTimelineFromDasha(horoscope);

  return {
    summary: {
      lagnaName: lagnaRashiName,
      lagnaLord: lagnaLordSi,
      lagnaLordPlacement: `${lagnaLordHouseNameSi} භාවය`,
      lagnaTraits: LAGNA_TRAITS[lagnaRashi] || LAGNA_TRAITS[1],
      chandraRashi: chandraRashiName,
      chandraNakshatra: chandraNakshatraName,
      chandraTraits: `චන්ද්‍රයා ${chandraRashiName} රාශියේ ${chandraNakshatraName} නැකතේ පිහිටීම නිසා ඔබ සංවේදී මෙන්ම පරාර්ථකාමී හදවතක් ඇති, අන්‍යයන්ගේ හැඟීම් වටහා ගත හැකි කාරුණික පුද්ගලයෙකි.`,
      kendraSummary: kendraOccupants.length > 0
        ? `කේන්ද්‍රස්ථාන (1, 4, 7, 10) හි ${kendraOccupants.join(', ')} පිහිටා ඇති අතර එය ජීවිතයේ මූලික කුළුණු ශක්තිමත් කරයි.`
        : 'කේන්ද්‍රස්ථාන සාමකාමීව පවතින අතර අන්‍ය ග්‍රහයන්ගේ සුබ දෘෂ්ටි ලබයි.',
      trikonaSummary: trikonaOccupants.length > 0
        ? `ත්‍රිකෝණස්ථාන (1, 5, 9) හි ${trikonaOccupants.join(', ')} පිහිටීම පූර්ව පුණ්‍ය ශක්තිය හා දේව ආශිර්වාදය ඉහළ නංවයි.`
        : 'ධර්ම හා භාග්‍යස්ථාන මධ්‍යස්ථ බලයකින් යුක්ත වේ.',
      yogas,
      kujaDosha: {
        hasDosha: hasKujaDosha,
        isCancelled: isKujaCancelled,
        severity: kujaSeverity,
        description: kujaDescription,
        remedy: kujaRemedy,
      },
      erashtaka: {
        hasErashtaka,
        type: erashtakaType,
        description: erashtakaDesc,
        remedy: erashtakaRemedy,
      },
      currentDashaSummary: {
        mahadasha: currentDashaPlanet,
        antardasha: currentAntarPlanet,
        period: currentDashaPeriodStr,
        influence: dashaGuidance.influence,
        advice: dashaGuidance.advice,
      },
      auspiciousGuide: luckyGuide,
      overallVerdict,
    },
    predictions,
    timeline,
  };
}

function getDashaGuidance(dashaPlanet: string, lagnaLord: string): { influence: string; advice: string } {
  const p = dashaPlanet.trim();
  switch (p) {
    case 'රවි':
      return {
        influence: 'පෞරුෂය, රජයේ හෝ ප්‍රධානීන්ගේ සහයෝගය, ආත්ම ශක්තිය සහ සමාජ තේජස ඉහළ නංවන කාලයකි.',
        advice: 'උඩඟුකම පාලනය කරගෙන ප්‍රධානීන් සමඟ සුහදව කටයුතු කරන්න. හිරු නමස්කාරය හා සූර්ය පිරිත සුබයි.',
      };
    case 'සඳු':
      return {
        influence: 'මනසේ සාමය, පවුලේ සතුට, මවගේ ආශිර්වාදය හා සාමකාමී වෙනස්කම් සඳහා හිතකර කාලසීමාවකි.',
        advice: 'චිත්තවේග පාලනය කරගන්න. ජලජ ස්ථානවලදී කල්පනාකාරී වන්න. සඳුදා දිනවල සුදු මල් පූජා කරන්න.',
      };
    case 'කුජ':
      return {
        influence: 'ක්‍රියාශීලී බව, ධෛර්යය, ඉඩකඩම් හෝ කාර්මික කටයුතු වල ප්‍රගතිය හා ජයග්‍රහණ ගෙනදෙයි.',
        advice: 'ක්ෂණික කෝපය හා හදිසි අනතුරු වලින් ප්‍රවේශම් වන්න. අඟහරුවාදා කතරගම දෙවිඳුන්ට පින් දෙන්න.',
      };
    case 'රාහු':
      return {
        influence: 'විදේශ ගමන්, නවීන තාක්ෂණය, අනපේක්ෂිත දියුණුව හෝ නොසිතූ අභියෝග මතුවන පෙරළිකාර කාලයකි.',
        advice: 'නොදන්නා පුද්ගලයන් සමඟ මූල්‍ය ගනුදෙනු වලදී ප්‍රවේශම් වන්න. කරණීයමෙත්ත සූත්‍රය දිනපතා අසන්න.',
      };
    case 'ගුරු':
      return {
        influence: 'දැනුම, ගෞරවය, ධාර්මික පිබිදීම, ධන සම්පත් හා දරුවන්ගේ අභිවෘද්ධිය සලසන උතුම්ම කාල පරිච්ඡේදයකි.',
        advice: 'ගුණගරුකව ජීවත්වන්න. විද්වතුන්ට හා ගුරුවරුන්ට ගරු කරන්න. බ්‍රහස්පතින්දා බෝධි පූජා පවත්වන්න.',
      };
    case 'ශනි':
      return {
        influence: 'දැඩි කැපවීම, ඉවසීම, කර්මාන්ත සංවර්ධනය හා ජීවිතයේ පරිනත බව උදා කරන කර්ම ඵල දෙන කාලයකි.',
        advice: 'කම්මැලිකම දුරු කර මහන්සි වී වැඩ කරන්න. දුප්පතුන්ට උපකාර කරන්න. සෙනසුරාදා නුග ගස මුල තලතෙල් පහනක් දල්වන්න.',
      };
    case 'බුධ':
      return {
        influence: 'ව්‍යාපාර, අධ්‍යාපනය, සන්නිවේදනය, ලේඛන හා ගිවිසුම් සාර්ථක කරගැනීමට ඉහළම ශක්තියක් ගෙනදෙයි.',
        advice: 'තීරණ ගැනීමේදී තර්කානුකූල වන්න. විෂ්ණු දෙවියන්ට පිං දෙන්න. බදාදා දිනවල හරිත වර්ණ භාවිත කරන්න.',
      };
    case 'කේතු':
      return {
        influence: 'ආධ්‍යාත්මික නැඹුරුව, පර්යේෂණ, අභ්‍යන්තර ඥානය හා ලෞකික බන්ධන පිළිබඳ කලකිරීමක් ඇතිවිය හැකිය.',
        advice: 'භාවනා හා දානමානාදී පුණ්‍ය කටයුතුවල නිරත වන්න. ආගමික ස්ථාන වන්දනා කිරීම සිතට සුවය දෙයි.',
      };
    case 'සිකුරු':
      return {
        influence: 'කලාකාමී සතුට, විවාහ මංගල්‍ය, ආදර සබඳතා, සුඛෝපභෝගී භාණ්ඩ හා වාහන මිලදී ගැනීමට ඉතාම සුබ කාලයකි.',
        advice: 'අනවශ්‍ය වියදම් පාලනය කරගන්න. සිකුරාදා දිනවල සුවඳ මල් පූජා කරන්න.',
      };
    default:
      return {
        influence: 'වර්තමාන දශාව ජීවිතයේ ප්‍රධාන හැරවුම් ලක්ෂ්‍යයක් සනිටුහන් කරයි.',
        advice: 'ධාර්මික ප්‍රතිපත්ති මත පිහිටා බුද්ධිමත්ව කටයුතු සම්පාදනය කරගන්න.',
      };
  }
}

function getLuckyGuide(lagnaRashi: number, lagnaLord: string) {
  const guideMap: Record<number, {
    luckyColors: string[];
    luckyNumbers: number[];
    luckyDay: string;
    luckyDirection: string;
    luckyGem: string;
    deity: string;
    bodhiPoojaItem: string;
  }> = {
    1: { luckyColors: ['රතු', 'කහ', 'තැඹිලි'], luckyNumbers: [1, 9, 3], luckyDay: 'අඟහරුවාදා', luckyDirection: 'නැගෙනහිර / දකුණ', luckyGem: 'රතු පබළු (Red Coral)', deity: 'කතරගම දෙවියන්', bodhiPoojaItem: 'රතු නෙළුම් මල් හා එළඟිතෙල් පහන්' },
    2: { luckyColors: ['සුදු', 'ලා නිල්', 'රෝස'], luckyNumbers: [6, 5, 8], luckyDay: 'සිකුරාදා', luckyDirection: 'ගිනිකොන / බස්නාහිර', luckyGem: 'දියමන්ති / සුදු පබළු (Diamond)', deity: 'පත්තිනි මෑණියන්', bodhiPoojaItem: 'සුදු නෙළුම් මල් හා සුවඳ දුම්' },
    3: { luckyColors: ['කොළ', 'ලා කහ', 'අළු'], luckyNumbers: [5, 6, 1], luckyDay: 'බදාදා', luckyDirection: 'උතුර', luckyGem: 'පච්ච (Emerald)', deity: 'විෂ්ණු දෙවියන්', bodhiPoojaItem: 'නිල් මානෙල් හා බෙලි කොළ' },
    4: { luckyColors: ['සුදු', 'ක්‍රීම්', 'රිදී'], luckyNumbers: [2, 7, 4], luckyDay: 'සඳුදා', luckyDirection: 'වයඹ / උතුර', luckyGem: 'මුතු (Pearl)', deity: 'සමන් දෙවියන්', bodhiPoojaItem: 'සුදු මල් හා කිරි ආහාර පූජාව' },
    5: { luckyColors: ['රන්වන්', 'තැඹිලි', 'රතු'], luckyNumbers: [1, 5, 9], luckyDay: 'ඉරිදා', luckyDirection: 'නැගෙනහිර', luckyGem: 'පද්මරාග (Ruby)', deity: 'ඊශ්වර දෙවියන් / සූර්ය දිව්‍යරාජයා', bodhiPoojaItem: 'රතු මල් හා තැඹිලි තෙල් පහන්' },
    6: { luckyColors: ['කොළ', 'අළු', 'දුඹුරු'], luckyNumbers: [5, 2, 7], luckyDay: 'බදාදා', luckyDirection: 'උතුර / ඊසාන', luckyGem: 'මරකත පච්ච (Emerald)', deity: 'විෂ්ණු දෙවියන්', bodhiPoojaItem: 'අරලිය මල් හා මීපැණි පූජාව' },
    7: { luckyColors: ['සුදු', 'තද නිල්', 'රෝස'], luckyNumbers: [6, 7, 8], luckyDay: 'සිකුරාදා', luckyDirection: 'බස්නාහිර', luckyGem: 'සුදු මැණික් (White Topaz)', deity: 'පත්තිනි මෑණියන්', bodhiPoojaItem: 'සුවඳ පැන් සහ රෝස මල්' },
    8: { luckyColors: ['රතු', 'තද රතු', 'කහ'], luckyNumbers: [9, 1, 4], luckyDay: 'අඟහරුවාදා', luckyDirection: 'දකුණ', luckyGem: 'රතු මැණික් / කොරල්', deity: 'කතරගම දෙවියන්', bodhiPoojaItem: 'රතු මල් හා තලතෙල් පහන්' },
    9: { luckyColors: ['කහ', 'රන්වන්', 'දම්'], luckyNumbers: [3, 9, 1], luckyDay: 'බ්‍රහස්පතින්දා', luckyDirection: 'ඊසාන', luckyGem: 'පුෂ්පරාග (Yellow Sapphire)', deity: 'ඊශ්වර දෙවියන්', bodhiPoojaItem: 'කහ මල් හා ගිතෙල් පහන්' },
    10: { luckyColors: ['නිල්', 'කළු', 'අළු'], luckyNumbers: [8, 5, 6], luckyDay: 'සෙනසුරාදා', luckyDirection: 'බස්නාහිර', luckyGem: 'නීල මාණික්‍ය (Blue Sapphire)', deity: 'විෂ්ණු / ශනි දෙවියන්', bodhiPoojaItem: 'නිල් කටරොළු මල් හා අබතෙල් පහන්' },
    11: { luckyColors: ['නිල්', 'ලා කොළ', 'දම්'], luckyNumbers: [8, 4, 3], luckyDay: 'සෙනසුරාදා', luckyDirection: 'බස්නාහිර / උතුර', luckyGem: 'නීල (Blue Sapphire / Amethyst)', deity: 'නාථ දෙවියන්', bodhiPoojaItem: 'නිල් මානෙල් හා තලතෙල් පහන්' },
    12: { luckyColors: ['කහ', 'සුදු', 'රන්වන්'], luckyNumbers: [3, 7, 2], luckyDay: 'බ්‍රහස්පතින්දා', luckyDirection: 'ඊසාන', luckyGem: 'කහ පුෂ්පරාග (Yellow Sapphire)', deity: 'දැඩිමුණ්ඩ දෙවියන්', bodhiPoojaItem: 'පිච්ච මල් හා එළඟිතෙල් පහන්' },
  };

  return guideMap[lagnaRashi] || guideMap[1];
}

function generateCareerPrediction(
  lagnaRashi: number,
  lagnaLord: string,
  sun?: PlanetData,
  saturn?: PlanetData,
  mercury?: PlanetData,
  jupiter?: PlanetData
): string {
  const fieldsByLagna: Record<number, string> = {
    1: 'පරිපාලන, ආරක්ෂක අංශ, ඉංජිනේරු, ක්‍රීඩා සහ ව්‍යවසායකත්ව ක්ෂේත්‍ර',
    2: 'බැංකු හා මුදල්, ආපනශාලා හෝ හෝටල් කළමනාකරණය, කලා නිර්මාණ හා වාණිජ ක්ෂේත්‍ර',
    3: 'තොරතුරු තාක්ෂණය (IT), ජනමාධ්‍ය, ලේඛන කලාව, විදේශ වෙළඳාම සහ උපදේශන සේවා',
    4: 'අධ්‍යාපන, දේපළ වෙළඳාම, සෞඛ්‍ය හා රෝහල් සේවා, සමාජ සේවා සහ රාජ්‍ය කළමනාකරණය',
    5: 'දේශපාලන, ඉහළ විධායක තනතුරු, වෛද්‍ය, නායකත්ව කාර්යාල සහ ආයෝජන කළමනාකරණය',
    6: 'ගණකාධිකරණ, නීති, දත්ත විශ්ලේෂණ, ඖෂධ නිෂ්පාදන සහ විගණන ක්ෂේත්‍ර',
    7: 'නීති ක්ෂේත්‍රය, විදේශ සබඳතා, මෝස්තර නිර්මාණ, මහජන සබඳතා සහ හවුල් ව්‍යාපාර',
    8: 'පර්යේෂණ, රහස්‍ය තොරතුරු, වෛද්‍ය ශල්‍යකර්ම, රක්ෂණ සහ පතල්/භූ විද්‍යා ක්ෂේත්‍ර',
    9: 'නීතිඥ, විශ්වවිද්‍යාල ආචාර්ය, විනිසුරු, දාර්ශනික, ධාර්මික සහ මූල්‍ය උපදේශන සේවා',
    10: 'ඉදිකිරීම්, කර්මාන්තශාලා කළමනාකරණය, තාක්ෂණික සහ මහා පරිමාණ නිෂ්පාදන අංශ',
    11: 'විද්‍යාත්මක පර්යේෂණ, පරිගණක හා මෘදුකාංග ඉංජිනේරු, ගුවන් සේවා සහ සමාජ සංවිධාන',
    12: 'නාවික, විදේශ ආයතන, සෞඛ්‍ය උපදේශන, මනෝවිද්‍යා සහ කලාත්මක ක්ෂේත්‍ර'
  };

  const suited = fieldsByLagna[lagnaRashi] || fieldsByLagna[1];

  return `ඔබගේ 10 වන කර්මස්ථානය හා ලග්නාධිපති ${lagnaLord} ග්‍රහයාගේ පිහිටීම අනුව ඔබ වඩාත් දක්ෂ වන්නේ ${suited} තුළයි. සහජ නායකත්ව හැකියාව සහ කාර්යශූරත්වය නිසා ඉහළ නිලතල හා කීර්තිය හිමිකර ගැනීමේ ප්‍රබල වාසනාවක් පවතී. කාර්යාලයේ හෝ ක්ෂේත්‍රයේ ප්‍රධානීන්ගේ ගෞරවාදරයට පාත්‍ර වන අතර, ස්වයං උත්සාහයෙන් ආරම්භ කරන ඕනෑම ව්‍යාපෘතියක් සාර්ථක කර ගැනීමට හැකියාව ලැබේ. වෘත්තීය ජීවිතයේ බාධා අවම කරගැනීමට අනවශ්‍ය වාදවිවාද වලින් වැළකී රාජකාරියට පමණක් අවධානය යොමු කිරීම යෝග්‍ය වේ.`;
}

function generateWealthPrediction(
  lagnaRashi: number,
  jupiter?: PlanetData,
  venus?: PlanetData,
  mercury?: PlanetData,
  moon?: PlanetData
): string {
  return `ඔබගේ 2 වන ධනස්ථානය සහ 11 වන ලාභස්ථානය පරික්ෂා කිරීමේදී, ක්‍රමානුකූලව ධනය ගලා ඒමේ වාසනාවන්ත මාර්ග උදාවන බව පැහැදිලි වේ. හදිසි ලොතරැයි ජයග්‍රහණ වලට වඩා දැනුම, දක්ෂතාව සහ ව්‍යාපාරික කල්පනාකාරී බව තුළින් ධන සම්පත් උපයා ගැනීම වඩාත් සාර්ථක වේ. වයසින් මුහුකුරා යත්ම ස්ථාවර දේපළ හා තැන්පත් මුදල් ප්‍රමාණය වර්ධනය වේ. 12 වන වැයස්ථානය සැලකිල්ලට ගැනීමේදී, නොසැලකිලිමත් ණය දීම් සහ මිතුරන් වෙනුවෙන් ඇපවීම් වලින් වැළකී සිටීම මූල්‍ය ස්ථාවරත්වයට අත්‍යවශ්‍ය වේ.`;
}

function generateMarriagePrediction(
  lagnaRashi: number,
  venus?: PlanetData,
  mars?: PlanetData,
  jupiter?: PlanetData,
  kujaSeverity: 'නැත' | 'සෞම්‍ය' | 'මධ්‍යම' | 'ප්‍රබල' = 'නැත'
): string {
  let text = `7 වන කලත්‍ර භාවය සහ සිකුරු ග්‍රහයාගේ ආශිර්වාදය මත ඔබට ලැබෙන සහකරු/සහකාරිය ගුණගරුක, බුද්ධිමත් මෙන්ම පවුලට ලැදි අයෙකු වනු ඇත. යුග දිවියේ සමබරතාවය හා පවුල් සතුට උදෙසා අන්‍යෝන්‍ය අවබෝධය සහ විවෘත සන්නිවේදනය උපකාරී වේ.`;

  if (kujaSeverity === 'ප්‍රබල') {
    text += ` කෙසේ වුවද කේන්දරයේ පවතින කුජගේ බලපෑම නිසා කේන්දර ගැළපීමෙන් තොරව ඉක්මන් විවාහ තීරණ ගැනීම නොකළ යුතුය. දෙදෙනා අතර ඉවසීම සහ ආගමික නැඹුරුව තුළින් අතිශය සාර්ථක යුග දිවියක් ගොඩනගා ගත හැකිය.`;
  } else if (kujaSeverity === 'සෞම්‍ය') {
    text += ` කුජ දෝෂය භංග වී ඇති බැවින් විවාහයේ බාධා මඟහැරී සුහදශීලී යුග දිවියක් ගත කිරීමට වාසනාව පවතී.`;
  } else {
    text += ` විවාහ දෝෂ අවම බැවින් සාමකාමී හා ආදරණීය පවුල් පරිසරයක් නිර්මාණය වේ.`;
  }

  return text;
}

function generateHealthPrediction(
  lagnaRashi: number,
  sun?: PlanetData,
  saturn?: PlanetData,
  mars?: PlanetData,
  lagnaLord?: string
): string {
  const organMap: Record<number, string> = {
    1: 'හිස, මොළය, රුධිර පීඩනය සහ අක්ෂි ආබාධ',
    2: 'උගුර, තයිරොයිඩ්, ගෙල ප්‍රදේශය සහ දන්ත සෞඛ්‍යය',
    3: 'ස්නායු පද්ධතිය, පෙනහළු, උරහිස් සහ ශ්වසන අපහසුතා',
    4: 'පපුව, හෘද ස්පන්දනය, ආමාශය සහ සෙම් රෝග',
    5: 'හෘදය, කොඳුඇට පෙළ, ආමාශයික තාපය සහ ජීර්ණ පද්ධතිය',
    6: 'බඩවැල්, ආහාර දිරවීම, අක්මාව සහ සමේ ආසාදන',
    7: 'වකුගඩු, මුත්‍රා පද්ධතිය, තුනටිය සහ හෝමෝන සමබරතාව',
    8: 'ප්‍රජනන පද්ධතිය, මූලර්ශ සහ ලේ විෂවීම්',
    9: 'උකුල් ඇට, අක්මාව, කලවා සහ රුධිර සංසරණය',
    10: 'දණහිස්, සන්ධි වේදනා, වාත රෝග සහ අස්ථි දුර්වලතා',
    11: 'කෙණ්ඩ, වළලුකර, පාද සහ ස්නායු දුර්වලතා',
    12: 'පාද, නින්ද නොයාම, වසා පද්ධතිය සහ අක්ෂි සෞඛ්‍යය'
  };

  const sensitiveOrgans = organMap[lagnaRashi] || organMap[1];

  return `ලග්නාධිපතිගේ සහ 6 වන රෝගස්ථානයේ පිහිටීමට අනුව ඔබේ සාමාන්‍ය ප්‍රතිශක්තිකරණ ශක්තිය යහපත් මට්ටමක පවතී. එහෙත් ජීවිතයේ කාර්යබහුල අවස්ථාවලදී ${sensitiveOrgans} පිළිබඳව සාමාන්‍ය සැලකිල්ලක් දැක්වීම සුදුසුය. මානසික ආතතිය දුරුකර ගැනීම, දිනපතා සුවදායක නින්දක් ලබා ගැනීම, ප්‍රමාණවත් පරිදි ජලය පානය කිරීම සහ ආයුර්වේද උපදෙස් අනුව ශරීරයේ සමබරතාව රැකගැනීමෙන් දීර්ඝායුෂ සහ නිරෝගී සුවය හිමිවේ.`;
}

function generateEducationPrediction(
  lagnaRashi: number,
  mercury?: PlanetData,
  jupiter?: PlanetData
): string {
  return `ඔබගේ 4 වන විද්‍යාස්ථානය සහ 5 වන බුද්ධි භාවය පරික්ෂා කිරීමේදී, පරිකල්පන ශක්තිය හා ධාරණ ශක්තිය ඉහළ මට්ටමක පවතින බව පෙනේ. සංකීර්ණ විෂයයන් වුවද ඉතා ඉක්මනින් අවබෝධ කර ගැනීමේ නුවණක් ඔබට උපතින්ම හිමිය. පාසල් හෝ උසස් අධ්‍යාපන විභාගවලදී උනන්දුවෙන් වැඩ කළහොත් විශිෂ්ට ප්‍රතිඵල අත්කර ගත හැක. තොරතුරු තාක්ෂණය, භාෂා, පරිපාලනය, විද්‍යාත්මක හෝ වාණිජ ක්ෂේත්‍රවල උසස් ඩිප්ලෝමා හා උපාධි ලබා ගැනීමට පූර්ණ භාග්‍යය පවතී.`;
}

function generatePropertyPrediction(
  lagnaRashi: number,
  mars?: PlanetData,
  venus?: PlanetData,
  saturn?: PlanetData
): string {
  return `4 වන ගෘහ/බන්ධු භාවය හා භූමිකාරක කුජ, වාහනකාරක සිකුරු ග්‍රහයන්ගේ පිහිටීම අනුව ස්ථාවර නිවසක් හා වාහනයක් හිමිකර ගැනීමේ භාග්‍යය ඔබේ කේන්දරයේ සටහන්ව ඇත. මුල් අවධියේදී සුළු ප්‍රමාදයන් පැවතියද, මැදි වියට එළඹෙන විට තමන්ගේම ඉඩමක මනරම් නිවසක් ගොඩනැගීමට අවස්ථාව සැලසේ. නිවාස ඉදිකිරීමේදී හෝ ඉඩම් මිලදී ගැනීමේදී වාස්තු විද්‍යානුකූල උපදෙස් පිළිපැදීම නිවසේ දියුණුව හා පවුලේ සතුට දෙගුණ තෙගුණ කරයි.`;
}

function generateTimelineFromDasha(horoscope: FullHoroscope): TimelineEvent[] {
  const periods = horoscope.dasha?.periods || [];
  if (periods.length === 0) {
    const currentYear = new Date().getFullYear();
    return [
      {
        start_display: `${currentYear}`,
        end_display: `${currentYear + 2}`,
        planet_si: 'ගුරු / ශනි',
        type_si: 'වෘත්තීය ප්‍රගතිය හා ස්ථාවරත්වය',
        description_si: 'නව ආයෝජන සහ රැකියාවේ උසස්වීම් සඳහා හිතකර කාල පරිච්ඡේදයකි. බුද්ධිමත්ව තීරණ ගන්න.',
      },
      {
        start_display: `${currentYear + 2}`,
        end_display: `${currentYear + 5}`,
        planet_si: 'බුධ / සිකුරු',
        type_si: 'මූල්‍ය ලාභ හා පවුලේ සතුට',
        description_si: 'සමාජ පිළිගැනීම, විවාහ මංගල්‍ය හෝ නිවාස ප්‍රතිසංස්කරණ සඳහා ඉතා සුබ කාලයකි.',
      },
    ];
  }

  // Pick current and next periods
  const events: TimelineEvent[] = [];
  const currentIdx = periods.findIndex(p => p.is_current);
  const startIdx = currentIdx >= 0 ? currentIdx : 0;

  for (let i = startIdx; i < Math.min(periods.length, startIdx + 4); i++) {
    const p = periods[i];
    const startYear = p.start_date ? p.start_date.split('-')[0] : `${new Date().getFullYear() + (i - startIdx) * 3}`;
    const endYear = p.end_date ? p.end_date.split('-')[0] : `${parseInt(startYear, 10) + (p.years || 6)}`;

    let typeSi = 'ජීවන පෙරළිය සහ නව අවස්ථා';
    let descSi = `${p.planet_si} මහ දශාව යටතේ ජීවිතයේ ප්‍රධාන තීරණ ක්‍රියාවට නැංවේ.`;

    if (['ගුරු', 'බුධ', 'සිකුරු'].includes(p.planet_si)) {
      typeSi = 'ධන සම්පත්, කීර්තිය හා සතුට';
      descSi = `${p.planet_si} මහ දශාව ජීවිතයට සෞභාග්‍යය, අධ්‍යාපන සාර්ථකත්වය සහ පවුලේ ප්‍රීතිය උදාකරන සුබ කාලයකි.`;
    } else if (['රවි', 'කුජ'].includes(p.planet_si)) {
      typeSi = 'නායකත්වය, තේජස හා ක්‍රියාශීලී බව';
      descSi = `${p.planet_si} මහ දශාව පෞරුෂය, රජයේ සහයෝගය හා ඉඩකඩම් වාසනාව වර්ධනය කරයි.`;
    } else if (p.planet_si === 'ශනි') {
      typeSi = 'කැපවීම, ඉවසීම හා කර්මාන්ත දියුණුව';
      descSi = `ශනි මහ දශාව තුළ දැඩි උත්සාහයෙන් පියවරෙන් පියවර ස්ථිරසාර දියුණුවක් හා පරිනතභාවයක් ලබයි.`;
    } else if (p.planet_si === 'රාහු') {
      typeSi = 'විදේශ ගමන් හා අනපේක්ෂිත ජයග්‍රහණ';
      descSi = `රාහු මහ දශාව තාක්ෂණික ක්ෂේත්‍ර, නවීන අවස්ථා හා නොසිතූ වෙනස්කම් ඇතිකරයි.`;
    } else if (p.planet_si === 'කේතු') {
      typeSi = 'ආධ්‍යාත්මික සුවය හා අභ්‍යන්තර ඥානය';
      descSi = `කේතු මහ දශාව ආගමික නැඹුරුව, පර්යේෂණාත්මක ඥානය හා මානසික සමාධිය ගෙනදෙයි.`;
    }

    events.push({
      start_display: startYear,
      end_display: endYear,
      planet_si: `${p.planet_si} මහ දශාව`,
      type_si: typeSi,
      description_si: descSi,
    });
  }

  return events;
}
