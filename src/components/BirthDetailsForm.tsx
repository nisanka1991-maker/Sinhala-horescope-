/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, ChevronDown, ChevronUp, Sparkles, User, RefreshCw, Globe, Sun } from 'lucide-react';
import { getProvinces, getDistricts, getCities, getDefaultLocation } from '../utils/locations';
import {
  getWorldCountries,
  getCitiesForCountry,
  COMMON_TIMEZONES,
  formatTzOffset,
  getIanaTimezoneForLocation,
} from '../utils/worldLocations';
import type { HouseSystem, NodeMode } from '../types/astrology';

export interface BirthFormData {
  name: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm
  locationType: 'srilanka' | 'international';
  province: string;
  district: string;
  city: string;
  country: string;
  country_si: string;
  latitude: number;
  longitude: number;
  timezone_iana?: string;
  timezone_offset: number;
  timezone_label: string;
  is_dst: boolean;
  gender: string;
  kendaraMode: 'traditional' | 'modern';
  houseSystem: HouseSystem;
  nodeMode: NodeMode;
}

interface BirthDetailsFormProps {
  onSubmit: (data: BirthFormData) => void;
  isLoading?: boolean;
}

export const BirthDetailsForm: React.FC<BirthDetailsFormProps> = ({ onSubmit, isLoading = false }) => {
  const defaultLoc = getDefaultLocation();
  const worldCountries = getWorldCountries();

  const [name, setName] = useState('නිමල් පෙරේරා');
  const [birthDate, setBirthDate] = useState('1990-05-15');
  const [birthTime, setBirthTime] = useState('10:30');
  const [gender, setGender] = useState('male');
  const [kendaraMode, setKendaraMode] = useState<'traditional' | 'modern'>('traditional');
  const [houseSystem, setHouseSystem] = useState<HouseSystem>('sripati');
  const [nodeMode, setNodeMode] = useState<NodeMode>('mean');

  // Location mode: 'srilanka' or 'international'
  const [locationType, setLocationType] = useState<'srilanka' | 'international'>('srilanka');

  // Sri Lanka state
  const [province, setProvince] = useState(defaultLoc.province);
  const [district, setDistrict] = useState(defaultLoc.district);
  const [slCity, setSlCity] = useState(defaultLoc.city);

  // International state
  const [selectedCountryCode, setSelectedCountryCode] = useState('AU'); // Default Australia (very popular for diaspora & newborn babies)
  const [selectedCityName, setSelectedCityName] = useState('Melbourne (Victoria)');
  const [customCityName, setCustomCityName] = useState('');
  const [isCustomCity, setIsCustomCity] = useState(false);

  // Geographic coordinates & Timezone
  const [latitude, setLatitude] = useState(defaultLoc.lat);
  const [longitude, setLongitude] = useState(defaultLoc.lng);
  const [timezoneOffset, setTimezoneOffset] = useState<number>(5.5);
  const [isDst, setIsDst] = useState<boolean>(false);

  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);
  const [dateDisplay, setDateDisplay] = useState('15/05/1990');

  // Sync dateDisplay when birthDate changes
  useEffect(() => {
    if (birthDate) {
      const parts = birthDate.split('-');
      if (parts.length === 3) {
        setDateDisplay(`${parts[2]}/${parts[1]}/${parts[0]}`);
      }
    }
  }, [birthDate]);

  const handleDateChange = (val: string) => {
    if (val.includes('-')) {
      setBirthDate(val);
      const parts = val.split('-');
      setDateDisplay(`${parts[2]}/${parts[1]}/${parts[0]}`);
    } else if (val.includes('/')) {
      setDateDisplay(val);
      const parts = val.split('/');
      if (parts.length === 3 && parts[2].length === 4) {
        setBirthDate(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
      }
    } else {
      setDateDisplay(val);
    }
  };

  // Sri Lanka location cascading
  const provinces = getProvinces();
  const districts = getDistricts(province);
  const slCities = getCities(province, district);

  const handleProvinceChange = (newProv: string) => {
    setProvince(newProv);
    const newDistricts = getDistricts(newProv);
    const firstDistrict = newDistricts[0] || '';
    setDistrict(firstDistrict);

    const newCities = getCities(newProv, firstDistrict);
    const firstCity = newCities[0] || { name: '', lat: 6.9271, lng: 79.8612 };
    setSlCity(firstCity.name);
    setLatitude(firstCity.lat);
    setLongitude(firstCity.lng);
    setTimezoneOffset(5.5);
    setIsDst(false);
  };

  const handleDistrictChange = (newDist: string) => {
    setDistrict(newDist);
    const newCities = getCities(province, newDist);
    const firstCity = newCities[0] || { name: '', lat: 6.9271, lng: 79.8612 };
    setSlCity(firstCity.name);
    setLatitude(firstCity.lat);
    setLongitude(firstCity.lng);
    setTimezoneOffset(5.5);
    setIsDst(false);
  };

  const handleSlCityChange = (newCityName: string) => {
    setSlCity(newCityName);
    const matched = slCities.find((c) => c.name === newCityName);
    if (matched) {
      setLatitude(matched.lat);
      setLongitude(matched.lng);
      setTimezoneOffset(5.5);
      setIsDst(false);
    }
  };

  // International location cascading
  const currentCountryObj = worldCountries.find((c) => c.code === selectedCountryCode);
  const internationalCities = getCitiesForCountry(selectedCountryCode);

  const handleLocationTypeSwitch = (type: 'srilanka' | 'international') => {
    setLocationType(type);
    if (type === 'srilanka') {
      const matched = slCities.find((c) => c.name === slCity) || { lat: 6.9271, lng: 79.8612 };
      setLatitude(matched.lat);
      setLongitude(matched.lng);
      setTimezoneOffset(5.5);
      setIsDst(false);
    } else {
      // Switch to international default
      applyInternationalCity(selectedCountryCode, selectedCityName);
    }
  };

  const applyInternationalCity = (countryCode: string, cityName: string) => {
    const cities = getCitiesForCountry(countryCode);
    const matched = cities.find((c) => c.name === cityName) || cities[0];
    if (matched) {
      setSelectedCityName(matched.name);
      setLatitude(matched.lat);
      setLongitude(matched.lng);
      setTimezoneOffset(matched.tz_offset);
      setIsDst(false);
      setIsCustomCity(false);
    } else {
      setIsCustomCity(true);
    }
  };

  const handleCountryChange = (newCountryCode: string) => {
    setSelectedCountryCode(newCountryCode);
    const cities = getCitiesForCountry(newCountryCode);
    if (cities.length > 0 && newCountryCode !== 'OTHER') {
      const firstCity = cities[0];
      setSelectedCityName(firstCity.name);
      setLatitude(firstCity.lat);
      setLongitude(firstCity.lng);
      setTimezoneOffset(firstCity.tz_offset);
      setIsDst(false);
      setIsCustomCity(false);
    } else {
      setIsCustomCity(true);
      setCustomCityName('');
      setLatitude(0);
      setLongitude(0);
      setTimezoneOffset(0);
      setIsDst(false);
    }
  };

  const handleIntlCityChange = (cityName: string) => {
    if (cityName === '__CUSTOM__') {
      setIsCustomCity(true);
      setCustomCityName('');
    } else {
      setIsCustomCity(false);
      setSelectedCityName(cityName);
      const matched = internationalCities.find((c) => c.name === cityName);
      if (matched) {
        setLatitude(matched.lat);
        setLongitude(matched.lng);
        setTimezoneOffset(matched.tz_offset);
        setIsDst(false);
      }
    }
  };

  // Sample presets for quick testing
  const handleFillSample = (preset: 'sl' | 'australia_baby' | 'uk_london' | 'italy') => {
    if (preset === 'sl') {
      setName('සුනිල් බණ්ඩාර');
      setBirthDate('1994-08-22');
      setDateDisplay('22/08/1994');
      setBirthTime('09:15');
      setLocationType('srilanka');
      setProvince('මධ්‍යම පළාත');
      setDistrict('මහනුවර දිස්ත්‍රික්කය');
      setSlCity('මහනුවර');
      setLatitude(7.2906);
      setLongitude(80.6337);
      setTimezoneOffset(5.5);
      setIsDst(false);
      setKendaraMode('traditional');
    } else if (preset === 'australia_baby') {
      setName('ආරියන් සෙනෙවිරත්න (Newborn Baby)');
      setBirthDate('2024-03-12');
      setDateDisplay('12/03/2024');
      setBirthTime('14:45');
      setLocationType('international');
      setSelectedCountryCode('AU');
      setSelectedCityName('Melbourne (Victoria)');
      setIsCustomCity(false);
      setLatitude(-37.8136);
      setLongitude(144.9631);
      setTimezoneOffset(10);
      setIsDst(true); // AEDT summer daylight saving in March
      setKendaraMode('traditional');
    } else if (preset === 'uk_london') {
      setName('දිනුකි ද සිල්වා');
      setBirthDate('1998-06-25');
      setDateDisplay('25/06/1998');
      setBirthTime('08:30');
      setLocationType('international');
      setSelectedCountryCode('GB');
      setSelectedCityName('London (ලන්ඩන්)');
      setIsCustomCity(false);
      setLatitude(51.5074);
      setLongitude(-0.1278);
      setTimezoneOffset(0);
      setIsDst(true); // BST (+1h in June)
      setKendaraMode('traditional');
    } else if (preset === 'italy') {
      setName('කසුන් ප්‍රනාන්දු');
      setBirthDate('1992-11-10');
      setDateDisplay('10/11/1992');
      setBirthTime('18:20');
      setLocationType('international');
      setSelectedCountryCode('IT');
      setSelectedCityName('Milan (Milano)');
      setIsCustomCity(false);
      setLatitude(45.4642);
      setLongitude(9.1900);
      setTimezoneOffset(1);
      setIsDst(false);
      setKendaraMode('traditional');
    }
  };

  const effectiveOffset = isDst ? timezoneOffset + 1 : timezoneOffset;
  const effectiveOffsetLabel = formatTzOffset(effectiveOffset);

  const resolvedIanaTz =
    locationType === 'srilanka'
      ? 'Asia/Colombo'
      : selectedCountryCode !== 'OTHER' && !isCustomCity
      ? getIanaTimezoneForLocation(selectedCountryCode, selectedCityName)
      : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let cityName = slCity;
    let countryName = 'Sri Lanka';
    let countryNameSi = 'ශ්‍රී ලංකාව';

    if (locationType === 'international') {
      countryName = currentCountryObj?.name_en || 'Other Country';
      countryNameSi = currentCountryObj?.name_si || 'වෙනත් රටක්';
      if (isCustomCity) {
        cityName = customCityName.trim() || 'Custom City';
      } else {
        cityName = selectedCityName;
      }
    }

    const tzLabel = resolvedIanaTz
      ? `${resolvedIanaTz} (Auto Historical TZ)`
      : `${effectiveOffsetLabel} (${locationType === 'srilanka' ? 'Sri Lanka' : countryName}${isDst ? ' - DST' : ''})`;

    onSubmit({
      name,
      birthDate,
      birthTime,
      locationType,
      province: locationType === 'srilanka' ? province : '',
      district: locationType === 'srilanka' ? district : '',
      city: cityName,
      country: countryName,
      country_si: countryNameSi,
      latitude,
      longitude,
      timezone_iana: resolvedIanaTz,
      timezone_offset: effectiveOffset,
      timezone_label: tzLabel,
      is_dst: resolvedIanaTz ? false : isDst,
      gender,
      kendaraMode,
      houseSystem,
      nodeMode,
    });
  };

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 shadow-md shadow-amber-950/5 p-5 sm:p-7 md:p-8">
      {/* Header and Quick Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-amber-900/10">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
            <span className="text-amber-700">📜</span> නොමිලේ සිංහල කේන්දරය සාදන්න
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            ශ්‍රී ලංකාවේ මෙන්ම විදේශයන්හි (UK, Australia, USA, Italy, UAE ආදී) උපන් දරුවන්ට හා වැඩිහිටියන්ට නිවැරදි කාල කලාපය (Timezone) සහිතව කේන්දරය ගණනය කෙරේ.
          </p>
        </div>

        {/* Quick Sample Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-semibold text-stone-500 mr-1 hidden sm:inline">උදාහරණ:</span>
          <button
            type="button"
            onClick={() => handleFillSample('sl')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors cursor-pointer"
            title="ශ්‍රී ලංකාවේ උපතක්"
          >
            <span>🇱🇰 ශ්‍රී ලංකාව</span>
          </button>
          <button
            type="button"
            onClick={() => handleFillSample('australia_baby')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 rounded-lg transition-colors cursor-pointer"
            title="ඕස්ට්‍රේලියාවේ උපන් දරුවෙකුගේ කේන්දරය (Melbourne Baby)"
          >
            <span>🇦🇺 මෙල්බන් (Baby)</span>
          </button>
          <button
            type="button"
            onClick={() => handleFillSample('uk_london')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-lg transition-colors cursor-pointer"
            title="එක්සත් රාජධානිය (London, UK)"
          >
            <span>🇬🇧 ලන්ඩන්</span>
          </button>
          <button
            type="button"
            onClick={() => handleFillSample('italy')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-purple-900 bg-purple-100 hover:bg-purple-200 border border-purple-300 rounded-lg transition-colors cursor-pointer"
            title="ඉතාලිය (Milan, Italy)"
          >
            <span>🇮🇹 ඉතාලිය</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Name and Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="form-name" className="block text-xs font-semibold text-stone-800 mb-1.5">
              නම (Name / Baby's Name) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                <User className="w-4 h-4" />
              </div>
              <input
                id="form-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="දරුවාගේ හෝ පුද්ගලයාගේ නම"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden transition shadow-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="form-gender" className="block text-xs font-semibold text-stone-800 mb-1.5">
              ස්ත්‍රී / පුරුෂ භාවය
            </label>
            <select
              id="form-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
            >
              <option value="male">පුරුෂ (Male)</option>
              <option value="female">ස්ත්‍රී (Female)</option>
              <option value="other">පොදු (Other)</option>
            </select>
          </div>
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="form-birth-date" className="block text-xs font-semibold text-stone-800 mb-1.5">
              උපන් දිනය (Birth Date) <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                id="form-birth-date"
                type="text"
                required
                value={dateDisplay}
                onChange={(e) => handleDateChange(e.target.value)}
                placeholder="dd/mm/yyyy"
                className="w-full pl-9 pr-10 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs"
              />
              {/* Native date picker input overlay */}
              <input
                type="date"
                aria-label="උපන් දිනය තෝරන්න"
                value={birthDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="absolute right-2 opacity-30 hover:opacity-80 w-7 h-7 cursor-pointer"
              />
            </div>
            <p className="text-[11px] text-stone-500 mt-1">උදා: 15/05/1990 (දින/මාස/වසර)</p>
          </div>

          <div>
            <label htmlFor="form-birth-time" className="block text-xs font-semibold text-stone-800 mb-1.5">
              උපන් වේලාව (Local Birth Time) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                <Clock className="w-4 h-4" />
              </div>
              <input
                id="form-birth-time"
                type="time"
                required
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs"
              />
            </div>
            <p className="text-[11px] text-stone-500 mt-1">
              උපන් ස්ථානයේ ඔරලෝසු වේලාව (24-Hour Local Time)
            </p>
          </div>
        </div>

        {/* ============================================================ */}
        {/* BIRTH PLACE & TIME ZONE SECTION (Sri Lanka vs International) */}
        {/* ============================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-900/15 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-bold text-stone-900">
                උපන් ස්ථානය සහ කාල කලාපය (Birth Place & Time Zone) <span className="text-red-500">*</span>
              </span>
              <span className="text-[11px] text-stone-600">
                විදෙස් රටක උපතක් නම් නිවැරදි කාල කලාපය තෝරා ගැනීමෙන් ලග්නය හා ග්‍රහ පිහිටීම් 100% නිවැරදිව ලැබේ.
              </span>
            </div>

            {/* Location Type Selector Tabs */}
            <div className="inline-flex p-1 bg-stone-200/80 rounded-xl text-xs font-medium self-start sm:self-center">
              <button
                type="button"
                onClick={() => handleLocationTypeSwitch('srilanka')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  locationType === 'srilanka'
                    ? 'bg-amber-800 text-white font-bold shadow-xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <span>🇱🇰 ශ්‍රී ලංකාව තුළ</span>
              </button>
              <button
                type="button"
                onClick={() => handleLocationTypeSwitch('international')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  locationType === 'international'
                    ? 'bg-amber-800 text-white font-bold shadow-xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>🌍 විදේශ රටක (International)</span>
              </button>
            </div>
          </div>

          {/* 1. SRI LANKA LOCATIONS */}
          {locationType === 'srilanka' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="sl-province" className="block text-[11px] font-semibold text-stone-700 mb-1">පළාත (Province)</label>
                  <select
                    id="sl-province"
                    value={province}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
                  >
                    {provinces.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sl-district" className="block text-[11px] font-semibold text-stone-700 mb-1">දිස්ත්‍රික්කය (District)</label>
                  <select
                    id="sl-district"
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
                  >
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sl-city" className="block text-[11px] font-semibold text-stone-700 mb-1">නගරය / ප්‍රදේශය (Town/City)</label>
                  <select
                    id="sl-city"
                    value={slCity}
                    onChange={(e) => handleSlCityChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
                  >
                    {slCities.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Timezone badge for Sri Lanka */}
              <div className="flex items-center gap-2 p-2.5 bg-amber-100/70 border border-amber-300/80 rounded-xl text-xs text-amber-950 font-medium">
                <span className="text-base">🇱🇰</span>
                <span>
                  කාල කලාපය: <strong>Asia/Colombo (Historical Auto DST)</strong> — 1996 (+6:30), 1996–2006 (+6:00) හා 2006 පසු (+5:30) ස්වයංක්‍රීයව ගැලපේ • Lat: {latitude.toFixed(2)}° • Lng: {longitude.toFixed(2)}°
                </span>
              </div>
            </div>
          )}

          {/* 2. INTERNATIONAL LOCATIONS */}
          {locationType === 'international' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Country Dropdown */}
                <div>
                  <label htmlFor="intl-country" className="block text-[11px] font-semibold text-stone-700 mb-1">
                    රට (Country) <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="intl-country"
                    value={selectedCountryCode}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
                  >
                    {worldCountries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name_si} ({c.name_en})
                      </option>
                    ))}
                  </select>
                </div>

                {/* City Dropdown or Custom City */}
                <div>
                  <label htmlFor="intl-city" className="block text-[11px] font-semibold text-stone-700 mb-1">
                    නගරය (City / Region) <span className="text-red-500">*</span>
                  </label>
                  {!isCustomCity ? (
                    <select
                      id="intl-city"
                      value={selectedCityName}
                      onChange={(e) => handleIntlCityChange(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer"
                    >
                      {internationalCities.map((city) => (
                        <option key={city.name} value={city.name}>
                          {city.name} {city.name_si ? `(${city.name_si})` : ''} - {city.tz_name}
                        </option>
                      ))}
                      <option value="__CUSTOM__">✏️ වෙනත් නගරයක් (Custom City)...</option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={customCityName}
                        onChange={(e) => setCustomCityName(e.target.value)}
                        placeholder="නගරයේ නම ලියන්න (City Name)"
                        className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs sm:text-sm focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs"
                      />
                      {internationalCities.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomCity(false);
                            if (internationalCities[0]) {
                              handleIntlCityChange(internationalCities[0].name);
                            }
                          }}
                          className="px-2.5 py-2.5 text-xs bg-stone-200 hover:bg-stone-300 rounded-xl text-stone-700 font-semibold cursor-pointer shrink-0"
                          title="ලැයිස්තුවෙන් තෝරන්න"
                        >
                          ලැයිස්තුව
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Timezone offset and DST options */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="sm:col-span-2">
                  <label htmlFor="intl-timezone" className="block text-[11px] font-semibold text-stone-700 mb-1">
                    කාල කලාපය (Timezone / UTC Offset) <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="intl-timezone"
                    value={timezoneOffset}
                    disabled={Boolean(resolvedIanaTz)}
                    onChange={(e) => setTimezoneOffset(parseFloat(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 text-xs focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz.offset} value={tz.offset}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    {resolvedIanaTz
                      ? `${resolvedIanaTz} සඳහා උපන් දිනයට අදාළ ඓතිහාසික කාල කලාපය ස්වයංක්‍රීයව යෙදේ.`
                      : 'නගරය තේරූ විට නියමිත කාල කලාපය ස්වයංක්‍රීයව තේරී ඇත. අවශ්‍ය නම් වෙනස් කළ හැක.'}
                  </p>
                </div>

                {/* Daylight Saving Time toggle */}
                <div className="flex flex-col justify-center">
                  <label className="text-[11px] font-semibold text-stone-700 mb-1 flex items-center gap-1">
                    <Sun className="w-3.5 h-3.5 text-amber-600" />
                    <span>ග්‍රීෂ්ම සෘතු කාලය (DST)</span>
                  </label>
                  <label
                    className={`flex items-center gap-2 p-2 bg-white rounded-xl border border-stone-300 transition shadow-2xs ${
                      resolvedIanaTz ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-stone-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={resolvedIanaTz ? false : isDst}
                      disabled={Boolean(resolvedIanaTz)}
                      onChange={(e) => setIsDst(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded border-stone-300 focus:ring-amber-500 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="text-xs text-stone-800 font-medium">
                      {resolvedIanaTz ? 'ස්වයංක්‍රීය DST (IANA)' : 'Daylight Saving (+1 පැය)'}
                    </span>
                  </label>
                  <span className="text-[10px] text-stone-500 mt-0.5">
                    {resolvedIanaTz
                      ? 'අතින් සලකුණු කිරීම අවශ්‍ය නොවේ'
                      : 'වෙනත් නගරයක උපතේදී DST පැවතුණේ නම් ලකුණු කරන්න'}
                  </span>
                </div>
              </div>

              {/* Effective computation summary indicator */}
              <div className="p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-950 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🌐</span>
                  <span>
                    කාල කලාප ගැලපුම:{' '}
                    {resolvedIanaTz ? (
                      <strong className="text-sky-900 font-bold">
                        {resolvedIanaTz} (ඓතිහාසික DST ස්වයංක්‍රීයව ගණනය වේ)
                      </strong>
                    ) : (
                      <>
                        <strong className="text-sky-900 font-bold">{effectiveOffsetLabel}</strong>
                        {isDst && <span className="text-amber-700 font-semibold ml-1">(Manual DST +1h)</span>}
                      </>
                    )}
                  </span>
                </div>
                <div className="text-[11px] text-stone-500 font-mono">
                  Lat: {latitude.toFixed(2)}°, Lng: {longitude.toFixed(2)}°
                </div>
              </div>
            </div>
          )}

          {/* Latitude & Longitude Advanced Toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvancedCoords(!showAdvancedCoords)}
              className="inline-flex items-center gap-1.5 text-xs text-amber-800 hover:text-amber-950 font-medium py-0.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>ස්ථාන ඛණ්ඩාංක සවිස්තරව බැලීම / වෙනස් කිරීම (Lat · Lng Coordinates)</span>
              {showAdvancedCoords ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showAdvancedCoords && (
              <div className="mt-2 p-3 bg-white rounded-xl border border-stone-200 grid grid-cols-2 gap-3 text-xs shadow-2xs">
                <div>
                  <label htmlFor="form-latitude" className="block text-stone-600 mb-1 font-semibold">
                    අක්ෂාංශය (Latitude: -90° to +90°)
                  </label>
                  <input
                    id="form-latitude"
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 font-mono"
                  />
                  <span className="text-[10px] text-stone-400">උතුරු අර්ධගෝලය (+) / දකුණු අර්ධගෝලය (-)</span>
                </div>
                <div>
                  <label htmlFor="form-longitude" className="block text-stone-600 mb-1 font-semibold">
                    දේශාංශය (Longitude: -180° to +180°)
                  </label>
                  <input
                    id="form-longitude"
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 font-mono"
                  />
                  <span className="text-[10px] text-stone-400">නැගෙනහිර (+) / බටහිර (-)</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Calculation Mode */}
        <div className="pt-2 border-t border-amber-900/10">
          <label className="block text-xs font-semibold text-stone-800 mb-2">
            කේන්දර ගණනයේ ක්‍රමය (Calculation Mode):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                kendaraMode === 'traditional'
                  ? 'bg-amber-100/70 border-amber-600/70 text-amber-950 font-medium shadow-xs'
                  : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
              }`}
            >
              <input
                type="radio"
                name="kendara_mode"
                checked={kendaraMode === 'traditional'}
                onChange={() => setKendaraMode('traditional')}
                className="w-4 h-4 text-amber-700 focus:ring-amber-500"
              />
              <div>
                <div className="text-xs sm:text-sm">🟫 සම්ප්‍රදායික (හස්තලේඛිත සමීප)</div>
                <div className="text-[10px] text-stone-500">Traditional Sri Lankan Palm-leaf style</div>
              </div>
            </label>

            <label
              className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                kendaraMode === 'modern'
                  ? 'bg-sky-50 border-sky-600 text-sky-950 font-medium shadow-xs'
                  : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
              }`}
            >
              <input
                type="radio"
                name="kendara_mode"
                checked={kendaraMode === 'modern'}
                onChange={() => setKendaraMode('modern')}
                className="w-4 h-4 text-sky-700 focus:ring-sky-500"
              />
              <div>
                <div className="text-xs sm:text-sm">🟦 නවීන (ගණිතමය – නිවැරදි)</div>
                <div className="text-[10px] text-stone-500">Exact Astronomical Lahiri Ephemeris</div>
              </div>
            </label>
          </div>
        {/* Advanced Vedic Calculation Settings */}
        <div className="pt-2 border-t border-amber-900/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="form-house-system" className="block text-xs font-semibold text-stone-800 mb-1">
              භාව පද්ධතිය (House System)
            </label>
            <select
              id="form-house-system"
              value={houseSystem}
              onChange={(e) => setHouseSystem(e.target.value as HouseSystem)}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs sm:text-sm text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden cursor-pointer"
            >
              <option value="sripati">ශ්‍රීපති භාව පද්ධතිය (Sripati / Porphyry — Default)</option>
              <option value="whole_sign">සම්පූර්ණ රාශි (Whole Sign / Rashi)</option>
              <option value="equal">සමාන භාව (Equal House)</option>
            </select>
          </div>

          <div>
            <label htmlFor="form-node-mode" className="block text-xs font-semibold text-stone-800 mb-1">
              රාහු / කේතු ගණනය (Lunar Node)
            </label>
            <select
              id="form-node-mode"
              value={nodeMode}
              onChange={(e) => setNodeMode(e.target.value as NodeMode)}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs sm:text-sm text-stone-900 focus:ring-2 focus:ring-amber-600 focus:border-amber-600 outline-hidden cursor-pointer"
            >
              <option value="mean">මධ්‍යම රාහු (Mean Rahu — Traditional Default)</option>
              <option value="true">සත්‍ය රාහු (True / Osculating Rahu)</option>
            </select>
          </div>
        </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-700 via-amber-800 to-amber-900 hover:from-amber-800 hover:to-amber-950 text-white font-bold text-base shadow-md shadow-amber-950/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>කේන්දරය ගණනය කරමින් පවතී...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>🌟 කේන්දරය ගණනය කරන්න</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
