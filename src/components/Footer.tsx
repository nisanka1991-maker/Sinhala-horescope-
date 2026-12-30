/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Heart, Compass, Shield } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#241c15] text-[#d6c7b2] pt-10 pb-12 mt-16 border-t border-amber-900/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-stone-800">
          {/* Col 1 */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🔮</span>
              <span className="font-bold text-lg text-amber-200">සිංහල ජ්‍යෝතිෂ්‍ය</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800">
                100% නොමිලේ
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed max-w-md">
              ශ්‍රී ලාංකික සාම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය ක්‍රමය, නිරයන ලහිරි (චිත්‍රපක්ෂ) අයනාංශය සහ නිල Swiss Ephemeris v2.10.03 (WASM • JPL .se1) තාරකා විද්‍යා ගණනයන් පදනම් කරගත් නිවැරදි උපත් කේන්දර, ෂෝඩශවර්ග, ශ්‍රීපති භාව හා විමශෝත්තරී දශා වාර්තාකරණ සේවාව.
            </p>
            <div className="text-[11px] text-amber-400/80 font-medium">
              Swiss Ephemeris v2.10.03 (AGPL-3.0) • Lahiri Sidereal • Sripati Houses • Cloudflare Workers
            </div>
          </div>

          {/* Col 2 */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              ජ්‍යෝතිෂ්‍ය සේවා
            </h4>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li className="hover:text-amber-200 transition">උපත් කේන්දරය (Birth Chart)</li>
              <li className="hover:text-amber-200 transition">නවාංශක චක්‍රය (D9 Navamsa)</li>
              <li className="hover:text-amber-200 transition">විමශෝත්තරී දශා (Dasha)</li>
              <li className="hover:text-amber-200 transition">ජන්ම පඤ්චාංගය (Panchanga)</li>
              <li className="hover:text-amber-200 transition">මංගල දෝෂ පරීක්ෂාව</li>
            </ul>
          </div>

          {/* Col 3 */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              ආරක්ෂාව සහ ප්‍රතිපත්තිය
            </h4>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li className="hover:text-amber-200 transition">පෞද්ගලිකත්ව ආරක්ෂාව</li>
              <li className="hover:text-amber-200 transition">සේවා කොන්දේසි</li>
              <li className="hover:text-amber-200 transition">වගකීම් ප්‍රකාශනය</li>
              <li className="hover:text-amber-200 transition">ජ්‍යෝතිෂ්‍ය මාර්ගෝපදේශ</li>
            </ul>
          </div>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p className="text-center sm:text-left text-[11px]">
            ⚠️ මෙම වාර්තාව සම්ප්‍රදායික ජ්‍යෝතිෂ්‍ය උපදෙස් හා අධ්‍යයන කටයුතු සඳහා පමණි. වැදගත් ජීවිත තීරණ සඳහා එකම මූලාශ්‍රයක් ලෙස නොගන්න.
          </p>
          <div className="text-center sm:text-right shrink-0">
            © {new Date().getFullYear()} Sinhala Horoscope (සිංහල කේන්දරය) • All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
