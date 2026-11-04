/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import locationsData from '../data/sriLankaLocations.json';

export interface CityLocation {
  name: string;
  lat: number;
  lng: number;
}

type LocationMap = Record<string, Record<string, CityLocation[]>>;

const locations = locationsData as unknown as LocationMap;

export function getProvinces(): string[] {
  return Object.keys(locations);
}

export function getDistricts(province: string): string[] {
  if (!locations[province]) return [];
  return Object.keys(locations[province]);
}

export function getCities(province: string, district: string): CityLocation[] {
  if (!locations[province] || !locations[province][district]) return [];
  return locations[province][district];
}

export function getDefaultLocation(): { province: string; district: string; city: string; lat: number; lng: number } {
  const province = 'බස්නාහිර පළාත';
  const district = 'කොළඹ දිස්ත්‍රික්කය';
  const city = 'කොළඹ';
  const coords = locations[province]?.[district]?.find(c => c.name === city) || { lat: 6.9271, lng: 79.8612 };
  return {
    province,
    district,
    city,
    lat: coords.lat,
    lng: coords.lng,
  };
}
