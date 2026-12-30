/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NodeMode = 'mean' | 'true';
export type HouseSystem = 'sripati' | 'whole_sign' | 'equal';

export interface PlanetData {
  name_en: string;
  name_si: string;
  short_si: string;
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  longitude: number;
  latitude?: number;
  distance_au?: number;
  speed?: number;
  degree_in_rashi: number;
  nakshatra: number;
  nakshatra_name_si: string;
  nakshatra_name_en?: string;
  nakshatra_lord?: string;
  nakshatra_lord_si?: string;
  pada: number;
  retrograde: boolean;
  is_combust?: boolean;
  combustion_orb?: number;
  status_si?: string;
  dignity_en?: 'Exalted' | 'Moolatrikona' | 'Own Sign' | 'Friend' | 'Neutral' | 'Enemy' | 'Debilitated';
  dignity_si?: string;
  is_exalted?: boolean;
  is_debilitated?: boolean;
  is_own_sign?: boolean;
  is_moolatrikona?: boolean;
  house_sripati?: number;
  house_whole_sign?: number;
  functional_nature_en?: 'Benefic' | 'Malefic' | 'Yogakaraka' | 'Neutral';
  functional_nature_si?: string;
  aspects_houses?: number[];
  aspected_by?: string[];
  conjunct_with?: string[];
  tropical_longitude?: number;
}

export interface LagnaData {
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  degree_in_rashi: number;
  longitude: number;
  nakshatra: number;
  nakshatra_name_si: string;
  nakshatra_name_en?: string;
  nakshatra_lord: string;
  pada: number;
  lord_si?: string;
  lord_en?: string;
}

export interface BhavaData {
  bhava: number;
  bhava_name_si: string;
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  lord: string;
  lord_si: string;
  lord_en?: string;
  cusp_degree: number;
  cusp_longitude?: number;
  sandhi_start?: number;
  sandhi_end?: number;
  occupants?: string[];
  occupants_si?: string[];
  lord_placed_house?: number;
  lord_placed_rashi_si?: string;
  strength_virupas?: number;
  strength_rupas?: number;
  strength_label_si?: string;
  signification_si: string;
}

export interface PratyantarDashaItem {
  planet: string;
  planet_si: string;
  days: number;
  years: number;
  start_date: string;
  end_date: string;
  is_current?: boolean;
}

export interface AntardashaItem {
  planet: string;
  planet_si: string;
  years: number;
  start_date: string;
  end_date: string;
  is_current?: boolean;
  pratyantardashas?: PratyantarDashaItem[];
}

export interface DashaItem {
  planet: string;
  planet_si: string;
  lord: string;
  lord_si: string;
  years: number;
  remaining_years?: number;
  start_date: string;
  end_date: string;
  is_current?: boolean;
  progress_percent?: number;
  nature_si?: 'ශුභ' | 'අශුභ' | 'මිශ්‍ර';
  antardashas?: AntardashaItem[];
}

export interface DivisionalPlanetEntry {
  planet: string;
  planet_si: string;
  short_si: string;
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  degree_in_rashi: number;
}

export interface DivisionalChartData {
  code: string;
  division: number;
  name_en: string;
  name_si: string;
  purpose_si: string;
  lagna: {
    rashi: number;
    rashi_name_si: string;
    rashi_name_en: string;
  };
  chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si: string }>>;
  planets: Record<string, DivisionalPlanetEntry>;
}

export interface ShadbalaItem {
  planet: string;
  planet_si: string;
  sthana_bala: number;
  dig_bala: number;
  kala_bala: number;
  cheshta_bala: number;
  naisargika_bala: number;
  drik_bala: number;
  total_virupas: number;
  total_rupas: number;
  required_rupas: number;
  ratio: number;
  strength_si: 'අති ප්‍රබල' | 'ප්‍රබල' | 'මධ්‍යම' | 'දුර්වල';
}

export interface AshtakavargaData {
  bav: Record<string, number[]>; // Planet -> 12 signs (Aries..Pisces)
  sav: number[]; // 12 signs total
  total_bindus: number; // Strictly 337
}

export interface BhavaBalaItem {
  bhava: number;
  bhava_name_si: string;
  lord_si: string;
  bhavadhipati_bala: number;
  bhava_dig_bala: number;
  bhava_drishti_bala: number;
  total_virupas: number;
  total_rupas: number;
  strength_si: 'ප්‍රබල' | 'මධ්‍යම' | 'දුර්වල';
}

export interface YogaDetection {
  id: string;
  name_si: string;
  name_en: string;
  category_si: string;
  description_si: string;
  effect_si: string;
  factors: string[];
  strength_si: 'අති ප්‍රබල' | 'ප්‍රබල' | 'මධ්‍යම' | 'සෞම්‍ය' | 'භංග වී ඇත';
  is_auspicious: boolean;
  is_cancelled?: boolean;
  cancellation_reason_si?: string;
}

export interface TransitPlanet {
  name_en: string;
  name_si: string;
  rashi: number;
  rashi_name_si: string;
  longitude: number;
  degree_in_rashi: number;
  retrograde: boolean;
  house_from_lagna: number;
  house_from_moon: number;
  nakshatra_name_si: string;
}

export interface TransitSnapshot {
  calculated_for_utc: string;
  ayanamsa_value: number;
  planets: Record<string, TransitPlanet>;
}

export interface FullHoroscope {
  kendara_type?: string;
  kendara_type_si?: string;
  kendara_type_en?: string;
  is_sample?: boolean;
  metadata?: {
    calculated_at?: string;
    engine?: string;
    engine_id?: 'swisseph_wasm' | 'astronomy_engine';
    swiss_ephemeris_version?: string;
    ephemeris_source?: 'swisseph_se1' | 'moshier_fallback' | 'vsop87_elp2000';
    moshier_fallback_bodies?: string[];
    engine_license?: string;
    ayanamsa?: string;
    ayanamsa_value?: number;
    ayanamsa_mean_value?: number;
    nutation_arcsec?: number;
    house_system?: string;
    house_system_si?: string;
    node_mode?: NodeMode;
    node_mode_si?: string;
    birth_utc?: string;
    julian_day?: number;
    mc_longitude?: number;
    asc_tropical?: number;
    mc_tropical?: number;
    sunrise_utc?: string;
    sunset_utc?: string;
    sunrise_local?: string;
    sunset_local?: string;
    timezone_iana?: string;
    timezone_historical_note?: string;
    dasha_year_days?: number;
  };
  birth_details: {
    name: string;
    birth_date: string;
    birth_time: string;
    place_name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_si?: string;
    timezone_iana?: string;
    timezone_offset?: number;
    timezone_label?: string;
    is_dst?: boolean;
    gender?: string;
    date?: string;
    time?: string;
    place?: string;
    original_place?: string;
  };
  lagna: LagnaData;
  chandra_lagna: LagnaData;
  navamsa: {
    lagna: {
      rashi: number;
      rashi_name_si: string;
      rashi_name_en: string;
    };
    chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>>;
    planets?: Record<string, { rashi: number; rashi_name_si: string; name_si: string; short_si?: string }>;
  };
  vargas?: Record<string, DivisionalChartData>;
  planets: Record<string, PlanetData>;
  chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>>;
  bhavas?: BhavaData[];
  shadbala?: ShadbalaItem[];
  ashtakavarga?: AshtakavargaData;
  bhava_bala?: BhavaBalaItem[];
  yogas?: YogaDetection[];
  panchanga?: {
    tithi: {
      tithi_num: number;
      name_si: string;
      name_en?: string;
      paksha_si?: string;
      deity_si?: string;
      nature_si?: string;
      progress_percent?: number;
      explanation_si?: string;
    };
    yoga: {
      yoga_num: number;
      name_si: string;
      name_en?: string;
      nature_si?: string;
      explanation_si?: string;
    };
    karana: {
      karana_num: number;
      sequence_index?: number;
      name_si: string;
      name_en?: string;
      type_si?: string;
      explanation_si?: string;
    };
    vara: {
      name_si: string;
      name_en?: string;
      lord_si: string;
      note_si?: string;
    };
    nakshatra?: {
      nakshatra_num: number;
      name_si: string;
      name_en?: string;
      lord_si: string;
      pada: number;
      gana_si?: string;
      explanation_si?: string;
    };
  };
  dasha?: {
    periods: DashaItem[];
    current_mahadasha?: string;
    current_antardasha?: string;
    current_pratyantardasha?: string;
    balance_years_at_birth?: number;
    year_basis_days?: number;
  };
  disclaimer_si?: string;
  info_tooltip_si?: string;
}

export interface PredictionCategory {
  category: string;
  category_si: string;
  category_en?: string;
  prediction: string;
  confidence: string;
  confidence_level?: string;
  factors?: string[];
  remedy_si?: string;
  is_traditional_disclaimer?: boolean;
  analysis?: {
    house?: { number: number; name_si: string; strength?: number };
    dasha?: { messages?: string[] };
  };
}

export interface TimelineEvent {
  start_display: string;
  end_display: string;
  planet_si: string;
  type_si: string;
  description_si: string;
}
