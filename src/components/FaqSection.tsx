/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

interface FaqItem {
  q_si: string;
  q_en: string;
  a_si: string;
}

const FAQS: FaqItem[] = [
  {
    q_si: 'සිංහල කේන්දරය (Kendraya) නිවැරදිව කියවන්නේ කෙසේද?',
    q_en: 'How to read a Sinhala birth chart?',
    a_si: 'සාම්ප්‍රදායික ශ්‍රී ලාංකික කේන්දරයක මධ්‍යම කොටුවේ හෝ උඩු මැද ත්‍රිකෝණයේ ලග්නය සටහන් වේ. ඉන්පසු දක්ෂිණාවර්තව (හෝ සම්ප්‍රදායික පිළිවෙළට) 1 සිට 12 දක්වා භාවයන් පිහිටයි. ලග්නයෙන් ශරීරය හා පෞරුෂයද, චන්ද්‍ර ලග්නයෙන් මනස හා චිත්තවේගයන්ද, 10 වැන්නෙන් රැකියාවද, 7 වැන්නෙන් විවාහයද විග්‍රහ කෙරේ. ග්‍රහයින් උච්ච, නීච, ස්වක්ෂේත්‍ර හෝ සතුරු/මිතුරු තත්ත්වයන් අනුව ප්‍රතිඵල ලබා දෙයි.',
  },
  {
    q_si: 'App කේන්දරය සහ පැරණි හස්තලේඛිත කේන්දර අතර වෙනස්කම් ඇතිවන්නේ ඇයි?',
    q_en: 'Why might online charts differ slightly from old hand-written ones?',
    a_si: 'පැරණි කාලයේ ජ්‍යෝතිෂවේදීන් ගණනය කිරීම් සඳහා භාවිතා කළේ වටමේස පොත් සහ සාම්ප්‍රදායික පංචාංග වගුය. නවීන මෘදුකාංග VSOP87 / ELP2000-82B (astronomy-engine) තාරකා විද්‍යා ගණනය කිරීම්, ඓතිහාසික IANA වේලා කලාප හා නිරවද්‍ය ලහිරි (චිත්‍රපක්ෂ) අයනාංශය (Lahiri Ayanamsa) හරහා ග්‍රහ පිහිටීම් ගණනය කරයි. එම නිසා අංශක හෝ නවාංශක වල සුළු වෙනස්කම් ඇතිවීම සාමාන්‍ය ස්වභාවික තත්ත්වයකි.',
  },
  {
    q_si: 'ශ්‍රී ලාංකික ජ්‍යෝතිෂ්‍යයේ පඤ්චාංගය (Panchanga) යනු කුමක්ද?',
    q_en: 'What is Panchanga in Sri Lankan astrology?',
    a_si: 'පඤ්චාංගය යනු අංග 5 කින් යුත් සාම්ප්‍රදායික දින දර්ශනයයි: (1) තිථිය - චන්ද්‍ර දිනය, (2) නක්ෂත්‍රය - චන්ද්‍රයා ගමන් කරන නැකත, (3) යෝගය - රවි සහ සඳු අතර කෝණික එකතුව, (4) කරණය - තිථියකින් අඩක්, (5) වාරය - සතියේ දිනය සහ අධිපති ග්‍රහයා. ඕනෑම සුබ කටයුත්තකට පෙර මෙම පංචාංගය පරීක්ෂා කිරීම ශ්‍රී ලාංකික සිරිතයි.',
  },
  {
    q_si: 'බටහිර ජ්‍යෝතිෂ්‍යය සහ ශ්‍රී ලාංකික වෛදික ජ්‍යෝතිෂ්‍යය අතර වෙනස කුමක්ද?',
    q_en: 'Difference between Western and Sri Lankan Vedic astrology?',
    a_si: 'ශ්‍රී ලංකාවේ භාවිතා කරන්නේ නිරයන (Sidereal) රාශි චක්‍රය සහ ලහිරි අයනාංශයයි. බටහිර ක්‍රමයේ සූර්ය කේන්ද්‍රීය සායන (Tropical) ක්‍රමය භාවිතා වේ. තවද ශ්‍රී ලාංකික ක්‍රමයේ චන්ද්‍ර ලග්නයට, නක්ෂත්‍ර වලට සහ වසර 120 ක විමශෝත්තරී දශා ක්‍රමයට මූලික තැන හිමිවේ.',
  },
  {
    q_si: 'විමශෝත්තරී දශා කාලය ගණනය කරන්නේ කෙසේද?',
    q_en: 'How is Vimshottari Dasha calculated?',
    a_si: 'උපදින මොහොතේ චන්ද්‍රයා රැඳී සිටි නැකතේ අධිපති ග්‍රහයාගෙන් ප්‍රථම මහා දශාව ආරම්භ වේ. එම නැකතේ ඉතිරිව ඇති කොටස අනුව උපන් දශා ශේෂය ගණනය කෙරේ. ඉන්පසු කේතු (7), සිකුරු (20), රවි (6), සඳු (10), කුජ (7), රාහු (18), ගුරු (16), ශනි (19), බුධ (17) යන අනුපිළිවෙළින් වසර 120 සම්පූර්ණ වේ.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div className="bg-[#fcfaf5] rounded-2xl border border-amber-900/15 p-5 sm:p-7 shadow-xs">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-amber-900/10">
        <HelpCircle className="w-5 h-5 text-amber-700" />
        <h3 className="text-base sm:text-lg font-bold text-stone-900">
          නිතර අසන ප්‍රශ්න සහ ජ්‍යෝතිෂ්‍ය දැනුම (Astrology FAQ)
        </h3>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="border border-stone-200 rounded-xl overflow-hidden bg-white transition"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                className="w-full p-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-stone-900 hover:bg-amber-50/50 transition cursor-pointer"
              >
                <span>{faq.q_si}</span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-amber-800 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 text-xs text-stone-600 leading-relaxed border-t border-stone-100 bg-stone-50/40">
                  {faq.a_si}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
