/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WorldCity {
  name: string;
  name_si?: string;
  lat: number;
  lng: number;
  tz_offset: number; // UTC offset in hours (e.g. 5.5, 0, 10, -5)
  tz_name: string;
  iana_tz?: string;
  has_dst?: boolean;
  dst_offset?: number;
}

export interface CountryOption {
  code: string;
  name_si: string;
  name_en: string;
  flag: string;
  default_tz: number;
  default_iana_tz?: string;
  cities: WorldCity[];
}

export interface TimezoneOption {
  offset: number;
  label: string;
  label_si: string;
}

export const COMMON_TIMEZONES: TimezoneOption[] = [
  { offset: -11, label: 'UTC -11:00 (Samoa, Niue)', label_si: 'UTC -11:00 (සැමෝවා)' },
  { offset: -10, label: 'UTC -10:00 (Hawaii, Honolulu)', label_si: 'UTC -10:00 (හවායි, හොනලුලු)' },
  { offset: -9, label: 'UTC -09:00 (Alaska)', label_si: 'UTC -09:00 (ඇලස්කාව)' },
  { offset: -8, label: 'UTC -08:00 (Pacific Time: Los Angeles, Vancouver)', label_si: 'UTC -08:00 (පැසිෆික්: ලොස් ඇන්ජලීස්, වැන්කුවර්)' },
  { offset: -7, label: 'UTC -07:00 (Mountain Time: Denver, Phoenix, Calgary)', label_si: 'UTC -07:00 (මවුන්ටන්: ඩෙන්වර්, ෆීනික්ස්, කැල්ගරි)' },
  { offset: -6, label: 'UTC -06:00 (Central Time: Chicago, Dallas, Mexico City)', label_si: 'UTC -06:00 (සෙන්ට්‍රල්: චිකාගෝ, ඩලස්, මෙක්සිකෝ)' },
  { offset: -5, label: 'UTC -05:00 (Eastern Time: New York, Toronto, Miami)', label_si: 'UTC -05:00 (ඊස්ටර්න්: නිව්යෝර්ක්, ටොරොන්ටෝ, මයාමි)' },
  { offset: -4, label: 'UTC -04:00 (Atlantic Time: Halifax, Santiago, EDT)', label_si: 'UTC -04:00 (ඇට්ලාන්ටික්: හැලිෆැක්ස්, සන්තියාගෝ)' },
  { offset: -3.5, label: 'UTC -03:30 (Newfoundland)', label_si: 'UTC -03:30 (නිව්ෆවුන්ඩ්ලන්ඩ්)' },
  { offset: -3, label: 'UTC -03:00 (Buenos Aires, São Paulo)', label_si: 'UTC -03:00 (බුවනෝස් අයර්ස්, සාඕ පවුලෝ)' },
  { offset: -2, label: 'UTC -02:00 (Mid-Atlantic)', label_si: 'UTC -02:00 (මධ්‍යම ඇට්ලාන්ටික්)' },
  { offset: -1, label: 'UTC -01:00 (Azores, Cape Verde)', label_si: 'UTC -01:00 (කේප් වර්ඩ්)' },
  { offset: 0, label: 'UTC +00:00 (Greenwich Mean Time / GMT: London, Dublin, Lisbon)', label_si: 'UTC +00:00 (ග්‍රිනිච් GMT: ලන්ඩන්, ඩබ්ලින්, ලිස්බන්)' },
  { offset: 1, label: 'UTC +01:00 (Central European Time: Rome, Paris, Berlin, BST)', label_si: 'UTC +01:00 (මධ්‍යම යුරෝපා: රෝමය, මිලාන්, පැරිස්, බර්ලින් / UK BST)' },
  { offset: 2, label: 'UTC +02:00 (Eastern European / CEST: Cyprus, Athens, Cairo, CEST)', label_si: 'UTC +02:00 (සයිප්‍රසය, ඇතැන්ස්, කයිරෝ / යුරෝපා ග්‍රීෂ්ම කාලය)' },
  { offset: 3, label: 'UTC +03:00 (Arabia Standard Time: Riyadh, Doha, Kuwait, Moscow)', label_si: 'UTC +03:00 (අරාබි සම්මත: රියාද්, දෝහා, කුවේට්, මොස්කව්)' },
  { offset: 3.5, label: 'UTC +03:30 (Iran: Tehran)', label_si: 'UTC +03:30 (ඉරානය: ටෙහෙරාන්)' },
  { offset: 4, label: 'UTC +04:00 (Gulf Standard Time: Dubai, Abu Dhabi, Muscat)', label_si: 'UTC +04:00 (ගල්ෆ්: ඩුබායි, අබුඩාබි, මස්කට්)' },
  { offset: 4.5, label: 'UTC +04:30 (Afghanistan: Kabul)', label_si: 'UTC +04:30 (ඇෆ්ගනිස්ථානය: කාබුල්)' },
  { offset: 5, label: 'UTC +05:00 (Pakistan, Maldives: Karachi, Malé, Tashkent)', label_si: 'UTC +05:00 (පාකිස්තානය, මාලදිවයින: කරච්චි, මාලේ)' },
  { offset: 5.5, label: 'UTC +05:30 (Sri Lanka & India: Colombo, New Delhi, Chennai)', label_si: 'UTC +05:30 (ශ්‍රී ලංකාව සහ ඉන්දියාව: කොළඹ, නවදිල්ලි, චෙන්නායි)' },
  { offset: 5.75, label: 'UTC +05:45 (Nepal: Kathmandu)', label_si: 'UTC +05:45 (නේපාලය: කත්මන්ඩු)' },
  { offset: 6, label: 'UTC +06:00 (Bangladesh: Dhaka, Almaty)', label_si: 'UTC +06:00 (බංග්ලාදේශය: ඩකා, අල්මාටි)' },
  { offset: 6.5, label: 'UTC +06:30 (Myanmar: Yangon, Cocos)', label_si: 'UTC +06:30 (මියැන්මාරය: යැංගොන්)' },
  { offset: 7, label: 'UTC +07:00 (Indochina: Bangkok, Jakarta, Hanoi)', label_si: 'UTC +07:00 (ඉන්දුචීන: බැංකොක්, ජකර්තා, හැනෝයි)' },
  { offset: 8, label: 'UTC +08:00 (Singapore, Malaysia, Perth, Hong Kong, Beijing)', label_si: 'UTC +08:00 (සිංගප්පූරුව, මැලේසියාව, පර්ත්, හොංකොං, බීජිං)' },
  { offset: 8.75, label: 'UTC +08:45 (Eucla, Australia)', label_si: 'UTC +08:45 (යුක්ලා, ඕස්ට්‍රේලියාව)' },
  { offset: 9, label: 'UTC +09:00 (Japan & Korea: Tokyo, Seoul)', label_si: 'UTC +09:00 (ජපානය සහ කොරියාව: ටෝකියෝ, සෝල්)' },
  { offset: 9.5, label: 'UTC +09:30 (Central Australia: Adelaide, Darwin)', label_si: 'UTC +09:30 (මධ්‍යම ඕස්ට්‍රේලියාව: ඇඩිලේඩ්, ඩාර්වින්)' },
  { offset: 10, label: 'UTC +10:00 (Eastern Australia: Melbourne, Sydney, Brisbane)', label_si: 'UTC +10:00 (නැගෙනහිර ඕස්ට්‍රේලියාව: මෙල්බන්, සිඩ්නි, බ්‍රිස්බේන්)' },
  { offset: 10.5, label: 'UTC +10:30 (Lord Howe Island)', label_si: 'UTC +10:30 (ලෝඩ් හෝව් දූපත)' },
  { offset: 11, label: 'UTC +11:00 (AEDT Daylight Time: Sydney/Melb DST, Solomon Islands)', label_si: 'UTC +11:00 (ඕස්ට්‍රේලියානු ග්‍රීෂ්ම කාලය AEDT, සොලමන්)' },
  { offset: 12, label: 'UTC +12:00 (New Zealand: Auckland, Wellington, Fiji)', label_si: 'UTC +12:00 (නවසීලන්තය: ඕක්ලන්ඩ්, වෙලින්ටන්, ෆීජි)' },
  { offset: 13, label: 'UTC +13:00 (New Zealand DST / NZDT, Tonga, Samoa)', label_si: 'UTC +13:00 (නවසීලන්ත ග්‍රීෂ්ම කාලය NZDT, ටොංගා)' },
];

export const WORLD_COUNTRIES: CountryOption[] = [
  {
    code: 'LK',
    name_si: 'ශ්‍රී ලංකාව',
    name_en: 'Sri Lanka',
    flag: '🇱🇰',
    default_tz: 5.5,
    cities: [
      { name: 'Colombo (කොළඹ)', name_si: 'කොළඹ', lat: 6.9271, lng: 79.8612, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Kandy (මහනුවර)', name_si: 'මහනුවර', lat: 7.2906, lng: 80.6337, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Galle (ගාල්ල)', name_si: 'ගාල්ල', lat: 6.0535, lng: 80.2210, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Jaffna (යාපනය)', name_si: 'යාපනය', lat: 9.6615, lng: 80.0255, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Kurunegala (කුරුණෑගල)', name_si: 'කුරුණෑගල', lat: 7.4863, lng: 80.3623, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Anuradhapura (අනුරාධපුරය)', name_si: 'අනුරාධපුරය', lat: 8.3114, lng: 80.4037, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Gampaha (ගම්පහ)', name_si: 'ගම්පහ', lat: 7.0840, lng: 79.9939, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Matara (මාතර)', name_si: 'මාතර', lat: 5.9549, lng: 80.5550, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Ratnapura (රත්නපුර)', name_si: 'රත්නපුර', lat: 6.6828, lng: 80.4034, tz_offset: 5.5, tz_name: 'UTC+5:30' },
      { name: 'Badulla (බදුල්ල)', name_si: 'බදුල්ල', lat: 6.9934, lng: 81.0550, tz_offset: 5.5, tz_name: 'UTC+5:30' },
    ],
  },
  {
    code: 'GB',
    name_si: 'එක්සත් රාජධානිය (UK)',
    name_en: 'United Kingdom',
    flag: '🇬🇧',
    default_tz: 0,
    cities: [
      { name: 'London (ලන්ඩන්)', name_si: 'ලන්ඩන්', lat: 51.5074, lng: -0.1278, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Manchester (මැන්චෙස්ටර්)', name_si: 'මැන්චෙස්ටර්', lat: 53.4808, lng: -2.2426, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Birmingham (බර්මිංහැම්)', name_si: 'බර්මිංහැම්', lat: 52.4862, lng: -1.8904, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Leeds (ලීඩ්ස්)', name_si: 'ලීඩ්ස්', lat: 53.8008, lng: -1.5491, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Glasgow (ග්ලාස්ගෝ)', name_si: 'ග්ලාස්ගෝ', lat: 55.8642, lng: -4.2518, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Edinburgh (එඩින්බරෝ)', name_si: 'එඩින්බරෝ', lat: 55.9533, lng: -3.1883, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Liverpool (ලිවර්පූල්)', name_si: 'ලිවර්පූල්', lat: 53.4084, lng: -2.9916, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Bristol (බ්‍රිස්ටල්)', name_si: 'බ්‍රිස්ටල්', lat: 51.4545, lng: -2.5879, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Cardiff (කාර්ඩිෆ්)', name_si: 'කාර්ඩිෆ්', lat: 51.4816, lng: -3.1791, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Belfast (බෙල්ෆාස්ට්)', name_si: 'බෙල්ෆාස්ට්', lat: 54.5973, lng: -5.9301, tz_offset: 0, tz_name: 'UTC+0:00 (GMT)', has_dst: true, dst_offset: 1 },
    ],
  },
  {
    code: 'AU',
    name_si: 'ඕස්ට්‍රේලියාව (Australia)',
    name_en: 'Australia',
    flag: '🇦🇺',
    default_tz: 10,
    cities: [
      { name: 'Melbourne (Victoria)', name_si: 'මෙල්බන්', lat: -37.8136, lng: 144.9631, tz_offset: 10, tz_name: 'UTC+10:00 (AEST)', has_dst: true, dst_offset: 11 },
      { name: 'Sydney (New South Wales)', name_si: 'සිඩ්නි', lat: -33.8688, lng: 151.2093, tz_offset: 10, tz_name: 'UTC+10:00 (AEST)', has_dst: true, dst_offset: 11 },
      { name: 'Brisbane (Queensland)', name_si: 'බ්‍රිස්බේන්', lat: -27.4698, lng: 153.0251, tz_offset: 10, tz_name: 'UTC+10:00 (AEST - No DST)', has_dst: false },
      { name: 'Perth (Western Australia)', name_si: 'පර්ත්', lat: -31.9505, lng: 115.8605, tz_offset: 8, tz_name: 'UTC+08:00 (AWST)', has_dst: false },
      { name: 'Adelaide (South Australia)', name_si: 'ඇඩිලේඩ්', lat: -34.9285, lng: 138.6007, tz_offset: 9.5, tz_name: 'UTC+09:30 (ACST)', has_dst: true, dst_offset: 10.5 },
      { name: 'Canberra (ACT)', name_si: 'කැන්බරා', lat: -35.2809, lng: 149.1300, tz_offset: 10, tz_name: 'UTC+10:00 (AEST)', has_dst: true, dst_offset: 11 },
      { name: 'Hobart (Tasmania)', name_si: 'හෝබාර්ට්', lat: -42.8821, lng: 147.3272, tz_offset: 10, tz_name: 'UTC+10:00 (AEST)', has_dst: true, dst_offset: 11 },
      { name: 'Darwin (Northern Territory)', name_si: 'ඩාර්වින්', lat: -12.4634, lng: 130.8456, tz_offset: 9.5, tz_name: 'UTC+09:30 (ACST)', has_dst: false },
      { name: 'Gold Coast (Queensland)', name_si: 'ගෝල්ඩ් කෝස්ට්', lat: -28.0167, lng: 153.4000, tz_offset: 10, tz_name: 'UTC+10:00 (AEST)', has_dst: false },
    ],
  },
  {
    code: 'US',
    name_si: 'ඇමරිකා එක්සත් ජනපදය (USA)',
    name_en: 'United States',
    flag: '🇺🇸',
    default_tz: -5,
    cities: [
      { name: 'New York, NY', name_si: 'නිව්යෝර්ක්', lat: 40.7128, lng: -74.0060, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Los Angeles, CA', name_si: 'ලොස් ඇන්ජලීස්', lat: 34.0522, lng: -118.2437, tz_offset: -8, tz_name: 'UTC-08:00 (PST)', has_dst: true, dst_offset: -7 },
      { name: 'Chicago, IL', name_si: 'චිකාගෝ', lat: 41.8781, lng: -87.6298, tz_offset: -6, tz_name: 'UTC-06:00 (CST)', has_dst: true, dst_offset: -5 },
      { name: 'Houston, TX', name_si: 'හියුස්ටන්', lat: 29.7604, lng: -95.3698, tz_offset: -6, tz_name: 'UTC-06:00 (CST)', has_dst: true, dst_offset: -5 },
      { name: 'Phoenix, AZ', name_si: 'ෆීනික්ස්', lat: 33.4484, lng: -112.0740, tz_offset: -7, tz_name: 'UTC-07:00 (MST - No DST)', has_dst: false },
      { name: 'Philadelphia, PA', name_si: 'ෆිලඩෙල්ෆියා', lat: 39.9526, lng: -75.1652, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'San Francisco / Silicon Valley, CA', name_si: 'සැන් ෆ්‍රැන්සිස්කෝ', lat: 37.7749, lng: -122.4194, tz_offset: -8, tz_name: 'UTC-08:00 (PST)', has_dst: true, dst_offset: -7 },
      { name: 'Seattle, WA', name_si: 'සියැටල්', lat: 47.6062, lng: -122.3321, tz_offset: -8, tz_name: 'UTC-08:00 (PST)', has_dst: true, dst_offset: -7 },
      { name: 'Washington, D.C.', name_si: 'වොෂින්ටන් ඩී.සී.', lat: 38.9072, lng: -77.0369, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Boston, MA', name_si: 'බොස්ටන්', lat: 42.3601, lng: -71.0589, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Miami, FL', name_si: 'මයාමි', lat: 25.7617, lng: -80.1918, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Dallas, TX', name_si: 'ඩලස්', lat: 32.7767, lng: -96.7970, tz_offset: -6, tz_name: 'UTC-06:00 (CST)', has_dst: true, dst_offset: -5 },
      { name: 'Atlanta, GA', name_si: 'ඇට්ලන්ටා', lat: 33.7490, lng: -84.3880, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
    ],
  },
  {
    code: 'CA',
    name_si: 'කැනඩාව (Canada)',
    name_en: 'Canada',
    flag: '🇨🇦',
    default_tz: -5,
    cities: [
      { name: 'Toronto, ON', name_si: 'ටොරොන්ටෝ', lat: 43.6532, lng: -79.3832, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Montreal, QC', name_si: 'මොන්ට්‍රියල්', lat: 45.5017, lng: -73.5673, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Vancouver, BC', name_si: 'වැන්කුවර්', lat: 49.2827, lng: -123.1207, tz_offset: -8, tz_name: 'UTC-08:00 (PST)', has_dst: true, dst_offset: -7 },
      { name: 'Calgary, AB', name_si: 'කැල්ගරි', lat: 51.0447, lng: -114.0719, tz_offset: -7, tz_name: 'UTC-07:00 (MST)', has_dst: true, dst_offset: -6 },
      { name: 'Edmonton, AB', name_si: 'එඩ්මන්ටන්', lat: 53.5461, lng: -113.4938, tz_offset: -7, tz_name: 'UTC-07:00 (MST)', has_dst: true, dst_offset: -6 },
      { name: 'Ottawa, ON', name_si: 'ඔටාවා', lat: 45.4215, lng: -75.6972, tz_offset: -5, tz_name: 'UTC-05:00 (EST)', has_dst: true, dst_offset: -4 },
      { name: 'Winnipeg, MB', name_si: 'විනිපෙග්', lat: 49.8951, lng: -97.1384, tz_offset: -6, tz_name: 'UTC-06:00 (CST)', has_dst: true, dst_offset: -5 },
    ],
  },
  {
    code: 'IT',
    name_si: 'ඉතාලිය (Italy)',
    name_en: 'Italy',
    flag: '🇮🇹',
    default_tz: 1,
    cities: [
      { name: 'Milan (Milano)', name_si: 'මිලාන්', lat: 45.4642, lng: 9.1900, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Rome (Roma)', name_si: 'රෝමය', lat: 41.9028, lng: 12.4964, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Naples (Napoli)', name_si: 'නේපල්ස්', lat: 40.8518, lng: 14.2681, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Verona', name_si: 'වෙරෝනා', lat: 45.4384, lng: 10.9916, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Bologna', name_si: 'බොලොග්නා', lat: 44.4949, lng: 11.3426, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Florence (Firenze)', name_si: 'ෆ්ලෝරන්ස්', lat: 43.7696, lng: 11.2558, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Turin (Torino)', name_si: 'ටියුරින්', lat: 45.0703, lng: 7.6869, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Catania (Sicily)', name_si: 'කටානියා (සිසිලි)', lat: 37.5079, lng: 15.0830, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Palermo (Sicily)', name_si: 'පලර්මෝ', lat: 38.1157, lng: 13.3615, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Venice (Venezia)', name_si: 'වැනීසිය', lat: 45.4408, lng: 12.3155, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'AE',
    name_si: 'එක්සත් අරාබි එමීර් (UAE)',
    name_en: 'United Arab Emirates',
    flag: '🇦🇪',
    default_tz: 4,
    cities: [
      { name: 'Dubai (ඩුබායි)', name_si: 'ඩුබායි', lat: 25.2048, lng: 55.2708, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Abu Dhabi (අබුඩාබි)', name_si: 'අබුඩාබි', lat: 24.4539, lng: 54.3773, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Sharjah (සාජා)', name_si: 'සාජා', lat: 25.3463, lng: 55.4209, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Ajman (අජ්මාන්)', name_si: 'අජ්මාන්', lat: 25.4052, lng: 55.5136, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Ras Al Khaimah', name_si: 'රාස් අල් කයිමා', lat: 25.7895, lng: 55.9432, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
    ],
  },
  {
    code: 'QA',
    name_si: 'කටාර් (Qatar)',
    name_en: 'Qatar',
    flag: '🇶🇦',
    default_tz: 3,
    cities: [
      { name: 'Doha (දෝහා)', name_si: 'දෝහා', lat: 25.2854, lng: 51.5310, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Al Wakrah', name_si: 'අල් වක්රා', lat: 25.1768, lng: 51.6048, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Al Rayyan', name_si: 'අල් රයාන්', lat: 25.2919, lng: 51.4244, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
    ],
  },
  {
    code: 'SA',
    name_si: 'සෞදි අරාබිය (Saudi Arabia)',
    name_en: 'Saudi Arabia',
    flag: '🇸🇦',
    default_tz: 3,
    cities: [
      { name: 'Riyadh (රියාද්)', name_si: 'රියාද්', lat: 24.7136, lng: 46.6753, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Jeddah (ජෙඩා)', name_si: 'ජෙඩා', lat: 21.4858, lng: 39.1925, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Dammam (දමාම්)', name_si: 'දමාම්', lat: 26.4207, lng: 50.0888, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Mecca (මක්කම)', name_si: 'මක්කම', lat: 21.3891, lng: 39.8579, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Medina (මදීනා)', name_si: 'මදීනා', lat: 24.5247, lng: 39.5692, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
    ],
  },
  {
    code: 'KW',
    name_si: 'කුවේට් (Kuwait)',
    name_en: 'Kuwait',
    flag: '🇰🇼',
    default_tz: 3,
    cities: [
      { name: 'Kuwait City (කුවේට් සිටි)', name_si: 'කුවේට් සිටි', lat: 29.3759, lng: 47.9774, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Hawalli', name_si: 'හවාලි', lat: 29.3328, lng: 48.0289, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
      { name: 'Salmiya', name_si: 'සල්මියා', lat: 29.3344, lng: 48.0772, tz_offset: 3, tz_name: 'UTC+03:00 (AST)' },
    ],
  },
  {
    code: 'OM',
    name_si: 'ඕමානය (Oman)',
    name_en: 'Oman',
    flag: '🇴🇲',
    default_tz: 4,
    cities: [
      { name: 'Muscat (මස්කට්)', name_si: 'මස්කට්', lat: 23.5859, lng: 58.4059, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Salalah (සලාලා)', name_si: 'සලාලා', lat: 17.0151, lng: 54.0924, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
      { name: 'Sohar', name_si: 'සොහාර්', lat: 24.3642, lng: 56.7468, tz_offset: 4, tz_name: 'UTC+04:00 (GST)' },
    ],
  },
  {
    code: 'NZ',
    name_si: 'නවසීලන්තය (New Zealand)',
    name_en: 'New Zealand',
    flag: '🇳🇿',
    default_tz: 12,
    cities: [
      { name: 'Auckland (ඕක්ලන්ඩ්)', name_si: 'ඕක්ලන්ඩ්', lat: -36.8485, lng: 174.7633, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
      { name: 'Wellington (වෙලින්ටන්)', name_si: 'වෙලින්ටන්', lat: -41.2865, lng: 174.7762, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
      { name: 'Christchurch (ක්‍රයිස්ට්චර්ච්)', name_si: 'ක්‍රයිස්ට්චර්ච්', lat: -43.5321, lng: 172.6362, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
      { name: 'Hamilton (හැමිල්ටන්)', name_si: 'හැමිල්ටන්', lat: -37.7870, lng: 175.2793, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
      { name: 'Tauranga', name_si: 'ටෝරංගා', lat: -37.6878, lng: 176.1651, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
      { name: 'Dunedin', name_si: 'ඩුනෙඩින්', lat: -45.8788, lng: 170.5028, tz_offset: 12, tz_name: 'UTC+12:00 (NZST)', has_dst: true, dst_offset: 13 },
    ],
  },
  {
    code: 'JP',
    name_si: 'ජපානය (Japan)',
    name_en: 'Japan',
    flag: '🇯🇵',
    default_tz: 9,
    cities: [
      { name: 'Tokyo (ටෝකියෝ)', name_si: 'ටෝකියෝ', lat: 35.6762, lng: 139.6503, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Osaka (ඔසාකා)', name_si: 'ඔසාකා', lat: 34.6937, lng: 135.5023, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Nagoya (නගෝයා)', name_si: 'නගෝයා', lat: 35.1815, lng: 136.9066, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Yokohama (යොකොහාමා)', name_si: 'යොකොහාමා', lat: 35.4437, lng: 139.6380, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Kyoto (කියෝටෝ)', name_si: 'කියෝටෝ', lat: 35.0116, lng: 135.7681, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Fukuoka (ෆුකුඕකා)', name_si: 'ෆුකුඕකා', lat: 33.5904, lng: 130.4017, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
      { name: 'Sapporo (සප්පෝරෝ)', name_si: 'සප්පෝරෝ', lat: 43.0618, lng: 141.3545, tz_offset: 9, tz_name: 'UTC+09:00 (JST)' },
    ],
  },
  {
    code: 'KR',
    name_si: 'දකුණු කොරියාව (South Korea)',
    name_en: 'South Korea',
    flag: '🇰🇷',
    default_tz: 9,
    cities: [
      { name: 'Seoul (සෝල්)', name_si: 'සෝල්', lat: 37.5665, lng: 126.9780, tz_offset: 9, tz_name: 'UTC+09:00 (KST)' },
      { name: 'Busan (බුසාන්)', name_si: 'බුසාන්', lat: 35.1796, lng: 129.0756, tz_offset: 9, tz_name: 'UTC+09:00 (KST)' },
      { name: 'Incheon (ඉන්චොන්)', name_si: 'ඉන්චොන්', lat: 37.4563, lng: 126.7052, tz_offset: 9, tz_name: 'UTC+09:00 (KST)' },
      { name: 'Daegu (දේගු)', name_si: 'දේගු', lat: 35.8714, lng: 128.6014, tz_offset: 9, tz_name: 'UTC+09:00 (KST)' },
      { name: 'Daejeon (දේජොන්)', name_si: 'දේජොන්', lat: 36.3504, lng: 127.3845, tz_offset: 9, tz_name: 'UTC+09:00 (KST)' },
    ],
  },
  {
    code: 'SG',
    name_si: 'සිංගප්පූරුව (Singapore)',
    name_en: 'Singapore',
    flag: '🇸🇬',
    default_tz: 8,
    cities: [
      { name: 'Singapore (සිංගප්පූරුව)', name_si: 'සිංගප්පූරුව', lat: 1.3521, lng: 103.8198, tz_offset: 8, tz_name: 'UTC+08:00 (SGT)' },
    ],
  },
  {
    code: 'MY',
    name_si: 'මැලේසියාව (Malaysia)',
    name_en: 'Malaysia',
    flag: '🇲🇾',
    default_tz: 8,
    cities: [
      { name: 'Kuala Lumpur (ක්වාලාලම්පූර්)', name_si: 'ක්වාලාලම්පූර්', lat: 3.1390, lng: 101.6869, tz_offset: 8, tz_name: 'UTC+08:00 (MYT)' },
      { name: 'George Town, Penang (පිනෑන්ග්)', name_si: 'පිනෑන්ග්', lat: 5.4141, lng: 100.3288, tz_offset: 8, tz_name: 'UTC+08:00 (MYT)' },
      { name: 'Johor Bahru (ජොහෝර් බාරු)', name_si: 'ජොහෝර් බාරු', lat: 1.4927, lng: 103.7414, tz_offset: 8, tz_name: 'UTC+08:00 (MYT)' },
    ],
  },
  {
    code: 'IN',
    name_si: 'ඉන්දියාව (India)',
    name_en: 'India',
    flag: '🇮🇳',
    default_tz: 5.5,
    cities: [
      { name: 'Chennai (චෙන්නායි)', name_si: 'චෙන්නායි', lat: 13.0827, lng: 80.2707, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'New Delhi (නවදිල්ලි)', name_si: 'නවදිල්ලි', lat: 28.6139, lng: 77.2090, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Mumbai (මුම්බායි)', name_si: 'මුම්බායි', lat: 19.0760, lng: 72.8777, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Bengaluru (බැංගලෝර්)', name_si: 'බැංගලෝර්', lat: 12.9716, lng: 77.5946, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Hyderabad (හයිද්‍රාබාද්)', name_si: 'හයිද්‍රාබාද්', lat: 17.3850, lng: 78.4867, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Kolkata (කොල්කටා)', name_si: 'කොල්කටා', lat: 22.5726, lng: 88.3639, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Madurai (මදුරෙයි)', name_si: 'මදුරෙයි', lat: 9.9252, lng: 78.1198, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Thiruvananthapuram (කේරළය)', name_si: 'තිරුවනන්තපුරම්', lat: 8.5241, lng: 76.9366, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
      { name: 'Kochi (කොචින්)', name_si: 'කොචින්', lat: 9.9312, lng: 76.2673, tz_offset: 5.5, tz_name: 'UTC+05:30 (IST)' },
    ],
  },
  {
    code: 'DE',
    name_si: 'ජර්මනිය (Germany)',
    name_en: 'Germany',
    flag: '🇩🇪',
    default_tz: 1,
    cities: [
      { name: 'Berlin (බර්ලින්)', name_si: 'බර්ලින්', lat: 52.5200, lng: 13.4050, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Frankfurt (ෆ්‍රැන්ක්ෆර්ට්)', name_si: 'ෆ්‍රැන්ක්ෆර්ට්', lat: 50.1109, lng: 8.6821, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Munich (München)', name_si: 'මියුනික්', lat: 48.1351, lng: 11.5820, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Hamburg (හැම්බර්ග්)', name_si: 'හැම්බර්ග්', lat: 53.5511, lng: 9.9937, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Cologne (කෝල්න්)', name_si: 'කොලෝන්', lat: 50.9375, lng: 6.9603, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Stuttgart (ස්ටුට්ගාර්ට්)', name_si: 'ස්ටුට්ගාර්ට්', lat: 48.7758, lng: 9.1829, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'FR',
    name_si: 'ප්‍රංශය (France)',
    name_en: 'France',
    flag: '🇫🇷',
    default_tz: 1,
    cities: [
      { name: 'Paris (පැරිස්)', name_si: 'පැරිස්', lat: 48.8566, lng: 2.3522, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Lyon (ලියොන්)', name_si: 'ලියොන්', lat: 45.7640, lng: 4.8357, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Marseille (මාර්සෙයි)', name_si: 'මාර්සෙයි', lat: 43.2965, lng: 5.3698, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Toulouse (ටූලුස්)', name_si: 'ටූලුස්', lat: 43.6047, lng: 1.4442, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Nice (නීස්)', name_si: 'නීස්', lat: 43.7102, lng: 7.2620, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'CY',
    name_si: 'සයිප්‍රසය (Cyprus)',
    name_en: 'Cyprus',
    flag: '🇨🇾',
    default_tz: 2,
    cities: [
      { name: 'Nicosia (නිකෝසියා)', name_si: 'නිකෝසියා', lat: 35.1856, lng: 33.3823, tz_offset: 2, tz_name: 'UTC+02:00 (EET)', has_dst: true, dst_offset: 3 },
      { name: 'Limassol (ලිමසෝල්)', name_si: 'ලිමසෝල්', lat: 34.6786, lng: 33.0413, tz_offset: 2, tz_name: 'UTC+02:00 (EET)', has_dst: true, dst_offset: 3 },
      { name: 'Larnaca (ලාර්නකා)', name_si: 'ලාර්නකා', lat: 34.9167, lng: 33.6292, tz_offset: 2, tz_name: 'UTC+02:00 (EET)', has_dst: true, dst_offset: 3 },
      { name: 'Paphos (පැෆොස්)', name_si: 'පැෆොස්', lat: 34.7754, lng: 32.4218, tz_offset: 2, tz_name: 'UTC+02:00 (EET)', has_dst: true, dst_offset: 3 },
    ],
  },
  {
    code: 'MV',
    name_si: 'මාලදිවයින (Maldives)',
    name_en: 'Maldives',
    flag: '🇲🇻',
    default_tz: 5,
    cities: [
      { name: 'Malé (මාලේ)', name_si: 'මාලේ', lat: 4.1755, lng: 73.5093, tz_offset: 5, tz_name: 'UTC+05:00 (MVT)' },
      { name: 'Addu City (අඩ්ඩු)', name_si: 'අඩ්ඩු', lat: -0.6300, lng: 73.1585, tz_offset: 5, tz_name: 'UTC+05:00 (MVT)' },
    ],
  },
  {
    code: 'CH',
    name_si: 'ස්විට්සර්ලන්තය (Switzerland)',
    name_en: 'Switzerland',
    flag: '🇨🇭',
    default_tz: 1,
    cities: [
      { name: 'Zurich (සූරික්)', name_si: 'සූරික්', lat: 47.3769, lng: 8.5417, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Geneva (ජිනීවා)', name_si: 'ජිනීවා', lat: 46.2044, lng: 6.1432, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Bern (බර්න්)', name_si: 'බර්න්', lat: 46.9480, lng: 7.4474, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Basel (බාසෙල්)', name_si: 'බාසෙල්', lat: 47.5596, lng: 7.5886, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'SE',
    name_si: 'ස්වීඩනය (Sweden)',
    name_en: 'Sweden',
    flag: '🇸🇪',
    default_tz: 1,
    cities: [
      { name: 'Stockholm (ස්ටොක්හෝම්)', name_si: 'ස්ටොක්හෝම්', lat: 59.3293, lng: 18.0686, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Gothenburg (ගොතන්බර්ග්)', name_si: 'ගොතන්බර්ග්', lat: 57.7089, lng: 11.9746, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'NO',
    name_si: 'නෝර්වේ (Norway)',
    name_en: 'Norway',
    flag: '🇳🇴',
    default_tz: 1,
    cities: [
      { name: 'Oslo (ඔස්ලෝ)', name_si: 'ඔස්ලෝ', lat: 59.9139, lng: 10.7522, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Bergen (බර්ගන්)', name_si: 'බර්ගන්', lat: 60.3913, lng: 5.3221, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'NL',
    name_si: 'නෙදර්ලන්තය (Netherlands)',
    name_en: 'Netherlands',
    flag: '🇳🇱',
    default_tz: 1,
    cities: [
      { name: 'Amsterdam (ඇම්ස්ටර්ඩෑම්)', name_si: 'ඇම්ස්ටර්ඩෑම්', lat: 52.3676, lng: 4.9041, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'Rotterdam (රොටර්ඩෑම්)', name_si: 'රොටර්ඩෑම්', lat: 51.9244, lng: 4.4777, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
      { name: 'The Hague (ද හේග්)', name_si: 'ද හේග්', lat: 52.0705, lng: 4.3007, tz_offset: 1, tz_name: 'UTC+01:00 (CET)', has_dst: true, dst_offset: 2 },
    ],
  },
  {
    code: 'IE',
    name_si: 'අයර්ලන්තය (Ireland)',
    name_en: 'Ireland',
    flag: '🇮🇪',
    default_tz: 0,
    cities: [
      { name: 'Dublin (ඩබ්ලින්)', name_si: 'ඩබ්ලින්', lat: 53.3498, lng: -6.2603, tz_offset: 0, tz_name: 'UTC+00:00 (GMT)', has_dst: true, dst_offset: 1 },
      { name: 'Cork (කෝක්)', name_si: 'කෝක්', lat: 51.8985, lng: -8.4756, tz_offset: 0, tz_name: 'UTC+00:00 (GMT)', has_dst: true, dst_offset: 1 },
    ],
  },
  {
    code: 'IL',
    name_si: 'ඊශ්‍රායලය (Israel)',
    name_en: 'Israel',
    flag: '🇮🇱',
    default_tz: 2,
    cities: [
      { name: 'Tel Aviv (ටෙල් අවිව්)', name_si: 'ටෙල් අවිව්', lat: 32.0853, lng: 34.7818, tz_offset: 2, tz_name: 'UTC+02:00 (IST)', has_dst: true, dst_offset: 3 },
      { name: 'Jerusalem (ජෙරුසලම)', name_si: 'ජෙරුසලම', lat: 31.7683, lng: 35.2137, tz_offset: 2, tz_name: 'UTC+02:00 (IST)', has_dst: true, dst_offset: 3 },
      { name: 'Haifa (හයිෆා)', name_si: 'හයිෆා', lat: 32.7940, lng: 34.9896, tz_offset: 2, tz_name: 'UTC+02:00 (IST)', has_dst: true, dst_offset: 3 },
    ],
  },
  {
    code: 'OTHER',
    name_si: 'වෙනත් රටක් / නගරයක් (Custom Location)',
    name_en: 'Other Country / City',
    flag: '🌐',
    default_tz: 5.5,
    cities: [
      { name: 'වෙනත් ස්ථානයක් (Custom City)', name_si: 'වෙනත් ස්ථානයක්', lat: 0, lng: 0, tz_offset: 0, tz_name: 'UTC+00:00' },
    ],
  },
];

export function getWorldCountries(): CountryOption[] {
  return WORLD_COUNTRIES;
}

export function getCountryByCode(code: string): CountryOption | undefined {
  return WORLD_COUNTRIES.find((c) => c.code === code);
}

export function getCitiesForCountry(code: string): WorldCity[] {
  const country = getCountryByCode(code);
  return country ? country.cities : [];
}

export function formatTzOffset(offset: number): string {
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const hours = Math.floor(abs);
  const minutes = Math.round((abs - hours) * 60);
  return `UTC${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

const COUNTRY_DEFAULT_IANA: Record<string, string> = {
  LK: 'Asia/Colombo',
  'Sri Lanka': 'Asia/Colombo',
  GB: 'Europe/London',
  'United Kingdom': 'Europe/London',
  AU: 'Australia/Sydney',
  Australia: 'Australia/Sydney',
  US: 'America/New_York',
  'United States': 'America/New_York',
  CA: 'America/Toronto',
  Canada: 'America/Toronto',
  IT: 'Europe/Rome',
  Italy: 'Europe/Rome',
  AE: 'Asia/Dubai',
  'United Arab Emirates': 'Asia/Dubai',
  QA: 'Asia/Qatar',
  Qatar: 'Asia/Qatar',
  SA: 'Asia/Riyadh',
  'Saudi Arabia': 'Asia/Riyadh',
  KW: 'Asia/Kuwait',
  Kuwait: 'Asia/Kuwait',
  OM: 'Asia/Muscat',
  Oman: 'Asia/Muscat',
  NZ: 'Pacific/Auckland',
  'New Zealand': 'Pacific/Auckland',
  JP: 'Asia/Tokyo',
  Japan: 'Asia/Tokyo',
  KR: 'Asia/Seoul',
  'South Korea': 'Asia/Seoul',
  SG: 'Asia/Singapore',
  Singapore: 'Asia/Singapore',
  MY: 'Asia/Kuala_Lumpur',
  Malaysia: 'Asia/Kuala_Lumpur',
  IN: 'Asia/Kolkata',
  India: 'Asia/Kolkata',
  DE: 'Europe/Berlin',
  Germany: 'Europe/Berlin',
  FR: 'Europe/Paris',
  France: 'Europe/Paris',
  CY: 'Asia/Nicosia',
  Cyprus: 'Asia/Nicosia',
  MV: 'Indian/Maldives',
  Maldives: 'Indian/Maldives',
  CH: 'Europe/Zurich',
  Switzerland: 'Europe/Zurich',
  SE: 'Europe/Stockholm',
  Sweden: 'Europe/Stockholm',
  NO: 'Europe/Oslo',
  Norway: 'Europe/Oslo',
  NL: 'Europe/Amsterdam',
  Netherlands: 'Europe/Amsterdam',
  IE: 'Europe/Dublin',
  Ireland: 'Europe/Dublin',
  IL: 'Asia/Jerusalem',
  Israel: 'Asia/Jerusalem',
};

const CITY_IANA_OVERRIDES: Array<{ match: RegExp; tz: string }> = [
  // Australia
  { match: /melbourne/i, tz: 'Australia/Melbourne' },
  { match: /sydney/i, tz: 'Australia/Sydney' },
  { match: /canberra/i, tz: 'Australia/Sydney' },
  { match: /hobart/i, tz: 'Australia/Hobart' },
  { match: /brisbane|gold coast/i, tz: 'Australia/Brisbane' },
  { match: /perth/i, tz: 'Australia/Perth' },
  { match: /adelaide/i, tz: 'Australia/Adelaide' },
  { match: /darwin/i, tz: 'Australia/Darwin' },
  // USA
  { match: /los angeles|san francisco|silicon valley|seattle/i, tz: 'America/Los_Angeles' },
  { match: /phoenix/i, tz: 'America/Phoenix' },
  { match: /chicago|houston|dallas/i, tz: 'America/Chicago' },
  { match: /new york|philadelphia|washington|boston|miami|atlanta/i, tz: 'America/New_York' },
  // Canada
  { match: /vancouver/i, tz: 'America/Vancouver' },
  { match: /calgary|edmonton/i, tz: 'America/Edmonton' },
  { match: /winnipeg/i, tz: 'America/Winnipeg' },
  { match: /toronto|montreal|ottawa/i, tz: 'America/Toronto' },
];

export function getIanaTimezoneForLocation(countryCodeOrName?: string, cityName?: string): string | undefined {
  if (cityName) {
    for (const rule of CITY_IANA_OVERRIDES) {
      if (rule.match.test(cityName)) return rule.tz;
    }
  }
  if (!countryCodeOrName) return undefined;
  return COUNTRY_DEFAULT_IANA[countryCodeOrName];
}

