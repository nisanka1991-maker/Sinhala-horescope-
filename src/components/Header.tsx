/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Calendar, Moon, Compass, Heart, Menu, X, Star } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onSelectTab?: (tab: string) => void;
  activeTab?: string;
}

export const Header: React.FC<HeaderProps> = ({ onSelectTab, activeTab = 'kendraya' }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'kendraya', label: 'කේන්දර බැලීම', breadcrumb: 'කේන්දර බැලීම (Kendraya)', icon: Compass },
    { id: 'panchanga', label: 'පඤ්චාංගය', breadcrumb: 'පඤ්චාංගය (Daily & Birth Panchanga)', icon: Calendar },
    { id: 'gochara', label: 'ගෝචාරය', breadcrumb: 'ග්‍රහ ගෝචරය (Live Transits)', icon: Moon },
    { id: 'porondam', label: 'පොරොන්දම්', breadcrumb: 'පොරොන්දම් ගැලපීම (Compatibility)', icon: Heart },
    { id: 'suba_nakath', label: 'සුබ නැකත්', breadcrumb: 'සුබ නැකත් (Tara & Chandra Bala)', icon: Star },
  ];
  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  return (
    <header className="border-b border-amber-900/10 bg-[#fbf8f2]/90 backdrop-blur sticky top-0 z-40">
      {/* Top Banner Notice */}
      <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-950 text-amber-50 text-xs py-1.5 px-4 text-center font-medium shadow-sm flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
        <span>ශ්‍රී ලාංකික සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය ක්‍රමයට අනුව නිවැරදි සිංහල උපත් කේන්දරය නොමිලේ සාදාගන්න</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center text-white shadow-md shadow-amber-800/20 ring-2 ring-amber-400/30 overflow-hidden shrink-0">
              <img
                src="/android/launchericon-96x96.png"
                alt="Horoscope Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg sm:text-xl text-stone-900 tracking-tight">
                  සිංහල ජ්‍යෝතිෂ්‍ය
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                  නොමිලේ
                </span>
              </div>
              <p className="text-xs text-stone-500 hidden sm:block">
                Sinhala Horoscope &amp; Authentic Vedic Astrological Reports
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab && onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-amber-100/80 text-amber-900 border border-amber-300/60 shadow-xs'
                      : 'text-stone-700 hover:text-amber-900 hover:bg-amber-50/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-700' : 'text-stone-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Header Actions: Desktop PWA Install Button & Mobile Controls */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center gap-2">
              <PWAInstallButton variant="compact" className="sm:hidden text-[11px] px-2 py-1" />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-stone-700 hover:text-stone-900 hover:bg-stone-100 focus:outline-hidden"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-amber-200/50 bg-[#faf6ee] px-4 pt-2 pb-4 space-y-2 shadow-lg">
          <div className="pt-1 pb-1">
            <PWAInstallButton variant="button" className="w-full justify-center" />
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (onSelectTab) onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                  isActive
                    ? 'bg-amber-100 text-amber-950 font-semibold border border-amber-300/80'
                    : 'text-stone-700 hover:bg-amber-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-700' : 'text-stone-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Breadcrumb row */}
      <div className="bg-[#f5efe2] border-t border-amber-900/5 px-4 sm:px-6 lg:px-8 py-1.5 text-xs text-stone-600 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectTab && onSelectTab('kendraya')}
            className="hover:text-amber-900 cursor-pointer"
          >
            මුල් පිටුව
          </button>
          <span className="text-stone-400">›</span>
          <span className="font-semibold text-amber-900">{activeNav.breadcrumb}</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-stone-500">
          <span>ලහිරි අයනාංශය (Lahiri Ayanamsa)</span>
          <span>•</span>
          <span>ශ්‍රීපති භාව පද්ධතිය</span>
        </div>
      </div>
    </header>
  );
};
