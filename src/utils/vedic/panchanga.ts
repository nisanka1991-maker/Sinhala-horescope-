/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { normalize360, getNakshatraFromLongitude } from '../astrology';

const TITHI_BASE = [
  { name_si: 'පෑළවිය', name_en: 'Pratipada', deity_si: 'අග්නි', nature_si: 'නන්දා (ශුභ)', explanation_si: 'නව ආරම්භයන්, සැලසුම් සැකසීම සහ අධිෂ්ඨානශීලී කටයුතු සඳහා සුබදායක තිථියකි.' },
  { name_si: 'දියවක', name_en: 'Dwitiya', deity_si: 'බ්‍රහ්ම', nature_si: 'භද්‍රා (ශුභ)', explanation_si: 'අධ්‍යාපනය, විවාහ කටයුතු, නිවාස ගොඩනැඟීම සහ දිගුකාලීන කාර්යයන්ට යහපත්ය.' },
  { name_si: 'තියවක', name_en: 'Tritiya', deity_si: 'ගෞරි', nature_si: 'ජයා (ශුභ)', explanation_si: 'කලා, සංගීත, නිර්මාණශීලී වැඩ සහ ශක්තිය වැඩෙන සුබ තිථියකි.' },
  { name_si: 'ජලවක', name_en: 'Chaturthi', deity_si: 'ගණේශ', nature_si: 'රික්තා (මිශ්‍ර)', explanation_si: 'බාධා ඉවත් කරගැනීම, විවාද නිරාකරණය හා ගණේශ වන්දනාවට සුදුසුය; නව මංගල කටයුතු වලට මධ්‍යමයි.' },
  { name_si: 'විසේනිය (පඤ්චමී)', name_en: 'Panchami', deity_si: 'නාග', nature_si: 'පූර්ණා (ශුභ)', explanation_si: 'දැනුම, වෛද්‍ය කටයුතු, ආයෝජන සහ ධනය වැඩීමට අතිශය ශුභදායකය.' },
  { name_si: 'සැටවක', name_en: 'Shashthi', deity_si: 'කාර්තිකේය', nature_si: 'නන්දා (ශුභ)', explanation_si: 'ධෛර්යය, ජයග්‍රහණය, තරඟ හා කීර්තිය උදාකරන සුබ තිථියකි.' },
  { name_si: 'සතවක', name_en: 'Saptami', deity_si: 'සූර්ය', nature_si: 'භද්‍රා (ශුභ)', explanation_si: 'ගමන් බිමන්, වාහන මිලදී ගැනීම්, නායකත්ව හා සෞඛ්‍ය කටයුතුවලට හිතකරය.' },
  { name_si: 'අටවක', name_en: 'Ashtami', deity_si: 'ශිව', nature_si: 'ජයා (මිශ්‍ර)', explanation_si: 'ආධ්‍යාත්මික භාවනා, පර්යේෂණ හා ආරක්ෂක කටයුතු සඳහා සුදුසුය; සෞම්‍ය මංගල කටයුතු වලට සමබරයි.' },
  { name_si: 'නවවක', name_en: 'Navami', deity_si: 'දුර්ගා', nature_si: 'රික්තා (අභියෝග)', explanation_si: 'වීරත්වය හා අභියෝග ජයගැනීමේ ශක්තිය ලැබේ; සුබ මංගල කටයුතු වලදී ප්‍රවේශම් විය යුතුය.' },
  { name_si: 'දසවක', name_en: 'Dashami', deity_si: 'යම/ධර්ම', nature_si: 'පූර්ණා (ශුභ)', explanation_si: 'ධාර්මික කටයුතු, ව්‍යාපාර, ගිවිසුම් සහ සමාජ ගෞරවය සඳහා ඉතා සුබය.' },
  { name_si: 'එකොළොස්වක', name_en: 'Ekadashi', deity_si: 'විශ්වදේව/විෂ්ණු', nature_si: 'නන්දා (අති ශුභ)', explanation_si: 'පුණ්‍ය කටයුතු, උපවාස, දානමාන සහ ආධ්‍යාත්මික පිරිසිදුභාවයට උතුම් තිථියකි.' },
  { name_si: 'දොළොස්වක', name_en: 'Dwadashi', deity_si: 'විෂ්ණු', nature_si: 'භද්‍රා (ශුභ)', explanation_si: 'යහපත් ධනය, සතුට, අධ්‍යාපනය සහ සාමකාමී කාර්යයන්ට ශුභදායකය.' },
  { name_si: 'තෙළෙස්වක', name_en: 'Trayodashi', deity_si: 'කාමදේව/ශිව', nature_si: 'ජයා (ශුභ)', explanation_si: 'මිත්‍රත්වය, විවාහය, ජයග්‍රහණය සහ ප්‍රීතිමත් උත්සව වලට සුදුසුය.' },
  { name_si: 'තුදුස්වක', name_en: 'Chaturdashi', deity_si: 'ශිව', nature_si: 'රික්තා (අභියෝග)', explanation_si: 'ආත්ම දමනය, භාවනාව සහ දැඩි කැපවීමෙන් කරන කටයුතු වලට යෝග්‍ය වේ.' },
];

const YOGA_DATA = [
  { name_si: 'විෂ්කම්භ', name_en: 'Vishkambha', nature_si: 'මිශ්‍ර', explanation_si: 'ආරම්භයේදී සුළු බාධා ඇතිවුවද පසුව ශක්තිය හා ජයග්‍රහණය උදාකරන යෝගයකි.' },
  { name_si: 'ප්‍රීති', name_en: 'Priti', nature_si: 'ශුභ', explanation_si: 'සතුට, ආදරය, මිත්‍රත්වය සහ සමාජ ආකර්ෂණය වර්ධනය කරයි.' },
  { name_si: 'ආයුෂ්මාන්', name_en: 'Ayushman', nature_si: 'ශුභ', explanation_si: 'දීර්ඝායුෂ, යහපත් සෞඛ්‍යය සහ ජීවිතයේ ස්ථාවර දියුණුව පෙන්වයි.' },
  { name_si: 'සෞභාග්‍ය', name_en: 'Saubhagya', nature_si: 'ශුභ', explanation_si: 'වාසනාව, සැපසම්පත්, යහපත් පවුල් දිවිය සහ කීර්තිය උදාකරයි.' },
  { name_si: 'ශෝභන', name_en: 'Shobhana', nature_si: 'ශුභ', explanation_si: 'අලංකාරය, යහපත් චරිතය, ගුණවත් බව සහ ආකර්ෂණීය පෞරුෂය ලබාදෙයි.' },
  { name_si: 'අතිගණ්ඩ', name_en: 'Atiganda', nature_si: 'අශුභ', explanation_si: 'ඉවසීමෙන් හා විචාරයෙන් කටයුතු කළ යුතු, අභියෝග ජයගැනීමේ ශක්තිය දෙන යෝගයකි.' },
  { name_si: 'සුකර්ම', name_en: 'Sukarma', nature_si: 'ශුභ', explanation_si: 'යහපත් ක්‍රියා, උසස් සේවය, දානමාන සහ ප්‍රසිද්ධිය සඳහා හිතකරය.' },
  { name_si: 'ධෘති', name_en: 'Dhriti', nature_si: 'ශුභ', explanation_si: 'ධෛර්යය, නොසැලෙන අධිෂ්ඨානය සහ ඉවසීමේ ගුණය ප්‍රබල කරයි.' },
  { name_si: 'ශූල', name_en: 'Shula', nature_si: 'අශුභ', explanation_si: 'තියුණු බුද්ධියක් ලබාදෙන නමුත් සෞඛ්‍යය හා විවාද වලදී ප්‍රවේශම් විය යුතුය.' },
  { name_si: 'ගණ්ඩ', name_en: 'Ganda', nature_si: 'අශුභ', explanation_si: 'මුල් කාලයේදී අභියෝග මතුවිය හැකි නමුත් පසු කාලීනව පරිණත භාවය ලැබේ.' },
  { name_si: 'වෘද්ධි', name_en: 'Vriddhi', nature_si: 'ශුභ', explanation_si: 'ධනය, දැනුම, ව්‍යාපාර සහ පවුලේ සමෘද්ධිය ක්‍රමයෙන් වර්ධනය කරයි.' },
  { name_si: 'ධ්‍රැව', name_en: 'Dhruva', nature_si: 'ශුභ', explanation_si: 'ස්ථාවරත්වය, විශ්වාසනීයත්වය සහ දිගුකාලීන අරමුණු සාක්ෂාත් කරගැනීමට සුබය.' },
  { name_si: 'ව්‍යාඝාත', name_en: 'Vyaghata', nature_si: 'අශුභ', explanation_si: 'ක්ෂණික කෝපය පාලනය කරමින් සංයමයෙන් තීරණ ගැනීම වැදගත් වේ.' },
  { name_si: 'හර්ෂණ', name_en: 'Harshana', nature_si: 'ශුභ', explanation_si: 'ප්‍රීතිමත් මනස, බුද්ධිමත් බව, හාස්‍යය හා ජනප්‍රියත්වය වර්ධනය කරයි.' },
  { name_si: 'වජ්‍ර', name_en: 'Vajra', nature_si: 'මිශ්‍ර', explanation_si: 'වජ්‍රයක් මෙන් දැඩි ආත්ම ශක්තිය හා ධෛර්යය ලබාදෙන නමුත් මුරණ්ඩුකම පාලනය කළ යුතුය.' },
  { name_si: 'සිද්ධි', name_en: 'Siddhi', nature_si: 'ශුභ', explanation_si: 'කලා, ශිල්ප, වෘත්තීය දක්ෂතා සහ උත්සාහයන්හි විශිෂ්ට සාර්ථකත්වය උදාකරයි.' },
  { name_si: 'ව්‍යතීපාත', name_en: 'Vyatipata', nature_si: 'අශුභ', explanation_si: 'වෙනස්වීම් හා නොසිතූ බාධා ඇතිවිය හැකි බැවින් පුණ්‍ය කටයුතු හා ඉවසීම වැදගත්ය.' },
  { name_si: 'වරීයාන්', name_en: 'Variyan', nature_si: 'ශුභ', explanation_si: 'සැප පහසුව, ධනය, සමාජ ගෞරවය සහ සාමකාමී ජීවිතයක් පෙන්වයි.' },
  { name_si: 'පරිඝ', name_en: 'Parigha', nature_si: 'අශුභ', explanation_si: 'බාධා ජයගෙන උත්සාහයෙන් ඉහළට යාමට ශක්තිය ලැබෙන නමුත් ගැටුම් මඟහරවා ගත යුතුය.' },
  { name_si: 'ශිව', name_en: 'Shiva', nature_si: 'ශුභ', explanation_si: 'ආධ්‍යාත්මික සුවය, ගුණවත් බව, සමාජ ගෞරවය සහ සියලු කාර්යයන්හි ශුභ ඵල ගෙනදෙයි.' },
  { name_si: 'සිද්ධ', name_en: 'Siddha', nature_si: 'ශුභ', explanation_si: 'අරමුණු ඉටුවීම, ඥාන ශක්තිය සහ වෘත්තීය දියුණුව සඳහා අතිශය යහපත්ය.' },
  { name_si: 'සාධ්‍ය', name_en: 'Sadhya', nature_si: 'ශුභ', explanation_si: 'උත්සාහයෙන් සහ කැපවීමෙන් දුෂ්කර කටයුතු පවා සාර්ථක කරගත හැකිය.' },
  { name_si: 'ශුභ', name_en: 'Shubha', nature_si: 'ශුභ', explanation_si: 'වාසනාව, යහපත් චරිතය, සමෘද්ධිය සහ සාමකාමී සබඳතා ලබාදෙයි.' },
  { name_si: 'ශුක්ල', name_en: 'Shukla', nature_si: 'ශුභ', explanation_si: 'පිරිසිදු බුද්ධිය, දැනුම, අධ්‍යාපන ජයග්‍රහණ සහ නිවැරදි තීරණ ගැනීමේ ශක්තිය.' },
  { name_si: 'බ්‍රහ්ම', name_en: 'Brahma', nature_si: 'ශුභ', explanation_si: 'විද්වත් භාවය, නිර්මාණශීලී බව, ආධ්‍යාත්මික ඥානය සහ උසස් තනතුරු හිමිකර දෙයි.' },
  { name_si: 'ඓන්ද්‍ර', name_en: 'Indra', nature_si: 'ශුභ', explanation_si: 'නායකත්වය, උසස් සමාජ තත්ත්වය, ධනය සහ ජන ප්‍රසාදය වර්ධනය කරයි.' },
  { name_si: 'වෛධෘති', name_en: 'Vaidhriti', nature_si: 'අශුභ', explanation_si: 'ගැඹුරු චින්තනය හා විචාරය වැඩි කරයි; ප්‍රධාන තීරණ හා සුබ කටයුතු වලදී කල්පනාකාරී විය යුතුය.' },
];

// 7 Movable (Chara) Karanas cycling indices 1..56
const MOVABLE_KARANAS = [
  { num: 1, name_si: 'බව', name_en: 'Bava', explanation_si: 'නව ආරම්භයන්, සෞඛ්‍යය, ක්‍රියාශීලී වැඩ සහ ශක්තිය වර්ධනයට ඉතා සුබය.' },
  { num: 2, name_si: 'බාලව', name_en: 'Balava', explanation_si: 'ආගමික කටයුතු, අධ්‍යාපනය, ගුණවත් බව සහ දරු සම්පත් සඳහා හිතකරය.' },
  { num: 3, name_si: 'කෞලව', name_en: 'Kaulava', explanation_si: 'මිත්‍රත්වය, විවාහය, සමාජ සබඳතා සහ සාමකාමී ගිවිසුම් වලට යහපත්ය.' },
  { num: 4, name_si: 'තෛතිල', name_en: 'Taitila', explanation_si: 'ධනය, කීර්තිය, ඉඩකඩම්, ගොඩනැඟිලි සහ ස්ථාවර කටයුතු වලට ශුභදායකය.' },
  { num: 5, name_si: 'ගරජ', name_en: 'Gara', explanation_si: 'කෘෂිකර්මය, කර්මාන්ත, ප්‍රායෝගික ව්‍යාපාර සහ නිවාස වැඩ සඳහා සුදුසුය.' },
  { num: 6, name_si: 'වණිජ', name_en: 'Vanija', explanation_si: 'වෙළඳාම, ගනුදෙනු, ව්‍යාපාරික ලාභ සහ ගමන් බිමන් සඳහා ඉතා යෝග්‍ය වේ.' },
  { num: 7, name_si: 'විෂ්ටි (භද්‍රා)', name_en: 'Vishti (Bhadra)', explanation_si: 'සාම්ප්‍රදායිකව අභියෝගාත්මක කරණයකි; සුබ මංගල කටයුතු මඟහැර ආරක්ෂක හා දැඩි කාර්යයන්ට යෙදේ.' },
];

// 4 Fixed (Sthira) Karanas at exact half-tithi indices 0, 57, 58, 59
const FIXED_KARANAS: Record<number, { num: number; name_si: string; name_en: string; explanation_si: string }> = {
  0: { num: 11, name_si: 'කිංස්තුඝ්න', name_en: 'Kimstughna', explanation_si: 'ශුක්ල ප්‍රතිපදා පළමු අර්ධයයි. ආරම්භක කටයුතු, සෞභාග්‍යය සහ යහපත් උත්සාහයන්ට ශුභදායක ස්ථිර කරණයකි.' },
  57: { num: 8, name_si: 'ශකුනි', name_en: 'Shakuni', explanation_si: 'කෘෂ්ණ චතුර්දශී දෙවන අර්ධයයි. ඖෂධ, පර්යේෂණ හා ආරක්ෂක කටයුතු වලට යෙදෙන ස්ථිර කරණයකි.' },
  58: { num: 9, name_si: 'චතුෂ්පාද', name_en: 'Chatushpada', explanation_si: 'අමාවක පළමු අර්ධයයි. පශු සම්පත්, පුණ්‍ය කටයුතු හා ආගමික වතාවත් වලට සුදුසු ස්ථිර කරණයකි.' },
  59: { num: 10, name_si: 'නාග', name_en: 'Naga', explanation_si: 'අමාවක දෙවන අර්ධයයි. ස්ථිර වැඩ, භාවනාව, පර්යේෂණ හා ආධ්‍යාත්මික කටයුතු වලට සුදුසු ස්ථිර කරණයකි.' },
};

const WEEKDAYS_SI = [
  { name_si: 'ඉරිදා', name_en: 'Sunday', lord_si: 'සූර්ය' },
  { name_si: 'සඳුදා', name_en: 'Monday', lord_si: 'චන්ද්‍ර' },
  { name_si: 'අඟහරුවාදා', name_en: 'Tuesday', lord_si: 'කුජ' },
  { name_si: 'බදාදා', name_en: 'Wednesday', lord_si: 'බුධ' },
  { name_si: 'බ්‍රහස්පතින්දා', name_en: 'Thursday', lord_si: 'ගුරු' },
  { name_si: 'සිකුරාදා', name_en: 'Friday', lord_si: 'සිකුරු' },
  { name_si: 'සෙනසුරාදා', name_en: 'Saturday', lord_si: 'ශනි' },
];

const NAKSHATRA_GANA_SI = [
  'දේව', 'මනුෂ්‍ය', 'රාක්ෂ', 'මනුෂ්‍ය', 'දේව', 'මනුෂ්‍ය', 'දේව', 'දේව', 'රාක්ෂ',
  'රාක්ෂ', 'මනුෂ්‍ය', 'මනුෂ්‍ය', 'දේව', 'රාක්ෂ', 'දේව', 'රාක්ෂ', 'දේව', 'රාක්ෂ',
  'රාක්ෂ', 'මනුෂ්‍ය', 'මනුෂ්‍ය', 'දේව', 'රාක්ෂ', 'රාක්ෂ', 'මනුෂ්‍ය', 'මනුෂ්‍ය', 'දේව',
];

/**
 * Computes accurate Panchanga (Tithi, Nakshatra, Yoga, Karana, Vara) with true 60-half-tithi Karana mapping
 * and dynamic Sinhala explanations.
 */
export function calculateAccuratePanchanga(
  sunSiderealLon: number,
  moonSiderealLon: number,
  localBirthDateStr: string,
  localBirthTimeStr?: string
) {
  const sun = normalize360(sunSiderealLon);
  const moon = normalize360(moonSiderealLon);

  // 1. Tithi (1..30)
  const moonMinusSun = normalize360(moon - sun);
  const tithiIndex = Math.floor(moonMinusSun / 12); // 0..29
  const tithiNum = tithiIndex + 1;
  const tithiProgress = Math.round(((moonMinusSun % 12) / 12) * 100);
  const isShukla = tithiIndex < 15;
  const pakshaSi = isShukla ? 'ශුක්ල පක්ෂය (පුර)' : 'කෘෂ්ණ පක්ෂය (අව)';

  let tithiInfo: { name_si: string; name_en: string; deity_si: string; nature_si: string; explanation_si: string };
  if (tithiNum === 15) {
    tithiInfo = {
      name_si: 'පුර පසළොස්වක (පෝය)',
      name_en: 'Purnima',
      deity_si: 'චන්ද්‍ර',
      nature_si: 'පූර්ණා (අති ශුභ)',
      explanation_si: 'සඳු පූර්ණ ශක්තියෙන් යුක්ත දිනයයි. පුණ්‍ය කටයුතු, මනසේ සතුට සහ සාමකාමී කාර්යයන්ට අතිශය උතුම්ය.',
    };
  } else if (tithiNum === 30) {
    tithiInfo = {
      name_si: 'අමාවක',
      name_en: 'Amavasya',
      deity_si: 'පිතෘ',
      nature_si: 'පිතෘ තිථිය',
      explanation_si: 'සඳු හා හිරු සංයෝග වන දිනයයි. මියගිය ඥාතීන්ට පින් දීම, භාවනාව සහ අභ්‍යන්තර ස්වයං විමසීමට සුදුසුය.',
    };
  } else {
    tithiInfo = TITHI_BASE[tithiIndex % 15];
  }

  // 2. Nitya Yoga (1..27)
  const sunPlusMoon = normalize360(sun + moon);
  const yogaIndex = Math.floor(sunPlusMoon / (360 / 27)); // 0..26
  const yogaInfo = YOGA_DATA[yogaIndex % 27];

  // 3. True 60 half-tithi Karana sequence
  const halfTithiIdx = Math.floor(moonMinusSun / 6); // 0..59
  let karanaNum: number;
  let karanaNameSi: string;
  let karanaNameEn: string;
  let karanaTypeSi: 'ස්ථිර' | 'චර';
  let karanaExplanationSi: string;

  if (FIXED_KARANAS[halfTithiIdx]) {
    const f = FIXED_KARANAS[halfTithiIdx];
    karanaNum = f.num;
    karanaNameSi = f.name_si;
    karanaNameEn = f.name_en;
    karanaTypeSi = 'ස්ථිර';
    karanaExplanationSi = f.explanation_si;
  } else {
    const movableIdx = (halfTithiIdx - 1) % 7;
    const m = MOVABLE_KARANAS[movableIdx];
    karanaNum = m.num;
    karanaNameSi = m.name_si;
    karanaNameEn = m.name_en;
    karanaTypeSi = 'චර';
    karanaExplanationSi = m.explanation_si;
  }

  // 4. Nakshatra & Pada
  const nak = getNakshatraFromLongitude(moon);
  const ganaSi = NAKSHATRA_GANA_SI[nak.nakshatra - 1] || 'මනුෂ්‍ය';

  // 5. Vara (Local Civil Weekday — never affected by host server timezone)
  const [y, m, d] = (localBirthDateStr || '1990-05-15').split('-').map(Number);
  const civilDate = new Date(Date.UTC(y || 1990, (m || 5) - 1, d || 15, 12, 0, 0));
  const varaObj = WEEKDAYS_SI[civilDate.getUTCDay()];
  const isBeforeApproxSunrise = (() => {
    if (!localBirthTimeStr) return false;
    const hh = parseInt(localBirthTimeStr.split(':')[0] || '12', 10);
    return hh < 6;
  })();

  return {
    tithi: {
      tithi_num: tithiNum,
      name_si: tithiInfo.name_si,
      name_en: tithiInfo.name_en,
      paksha_si: pakshaSi,
      deity_si: tithiInfo.deity_si,
      nature_si: tithiInfo.nature_si,
      progress_percent: tithiProgress,
      explanation_si: tithiInfo.explanation_si,
    },
    yoga: {
      yoga_num: yogaIndex + 1,
      name_si: yogaInfo.name_si,
      name_en: yogaInfo.name_en,
      nature_si: yogaInfo.nature_si,
      explanation_si: yogaInfo.explanation_si,
    },
    karana: {
      karana_num: karanaNum,
      sequence_index: halfTithiIdx + 1,
      name_si: karanaNameSi,
      name_en: karanaNameEn,
      type_si: karanaTypeSi,
      explanation_si: karanaExplanationSi,
    },
    vara: {
      name_si: varaObj.name_si,
      name_en: varaObj.name_en,
      lord_si: varaObj.lord_si,
      note_si: isBeforeApproxSunrise
        ? 'සාම්ප්‍රදායිකව සූර්යෝදයට පෙර (පෙ.ව. 06:00 ට පෙර) උපන් බැවින් වෛදික දින වාරය පෙර දිනය ලෙසද සැලකේ.'
        : `දේශීය දිනය අනුව ${varaObj.name_si} — දින අධිපති ${varaObj.lord_si} ග්‍රහයායි.`,
    },
    nakshatra: {
      nakshatra_num: nak.nakshatra,
      name_si: nak.nakshatra_name_si,
      name_en: nak.nakshatra_name_en,
      lord_si: nak.lord_si,
      pada: nak.pada,
      gana_si: ganaSi,
      explanation_si: `${nak.nakshatra_name_si} නැකත (${nak.pada} වන පාදය), නැකැත් අධිපති ${nak.lord_si}, ගණය: ${ganaSi}.`,
    },
  };
}
