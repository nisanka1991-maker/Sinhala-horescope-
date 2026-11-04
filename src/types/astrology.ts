/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlanetData {
  name_en: string;
  name_si: string;
  short_si: string;
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  longitude: number;
  degree_in_rashi: number;
  nakshatra: number;
  nakshatra_name_si: string;
  nakshatra_name_en?: string;
  pada: number;
  retrograde: boolean;
  status_si?: string;
  is_exalted?: boolean;
  is_debilitated?: boolean;
  is_own_sign?: boolean;
}

export interface LagnaData {
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  degree_in_rashi: number;
  longitude: number;
  nakshatra: number;
  nakshatra_name_si: string;
  nakshatra_lord: string;
  pada: number;
  lord_si?: string;
}

export interface BhavaData {
  bhava: number;
  bhava_name_si: string;
  rashi: number;
  rashi_name_si: string;
  rashi_name_en: string;
  lord: string;
  lord_si: string;
  cusp_degree: number;
  signification_si: string;
}

export interface AntardashaItem {
  planet: string;
  planet_si: string;
  years: number;
  start_date: string;
  end_date: string;
  is_current?: boolean;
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

export interface FullHoroscope {
  kendara_type?: string;
  kendara_type_si?: string;
  kendara_type_en?: string;
  metadata?: {
    calculated_at?: string;
    engine?: string;
    ayanamsa?: string;
    house_system?: string;
    house_system_si?: string;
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
    planets?: Record<string, { rashi: number; rashi_name_si: string; name_si: string }>;
  };
  planets: Record<string, PlanetData>;
  chart_positions: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>>;
  bhavas?: BhavaData[];
  panchanga?: {
    tithi: {
      tithi_num: number;
      name_si: string;
      paksha_si?: string;
      explanation_si?: string;
    };
    yoga: {
      yoga_num: number;
      name_si: string;
      nature_si?: string;
      explanation_si?: string;
    };
    karana: {
      karana_num: number;
      name_si: string;
      type_si?: string;
      explanation_si?: string;
    };
    vara: {
      name_si: string;
      lord_si: string;
    };
  };
  dasha?: {
    periods: DashaItem[];
    current_mahadasha?: string;
    current_antardasha?: string;
  };
  disclaimer_si?: string;
  info_tooltip_si?: string;
}

export interface PredictionCategory {
  category: string;
  category_si: string;
  prediction: string;
  confidence: string;
  confidence_level?: string;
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
