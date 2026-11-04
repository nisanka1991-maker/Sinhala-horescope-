/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ChartProps {
  chartPositions?: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>>;
  planets?: Record<string, { rashi?: number; name_si?: string; short_si?: string; [key: string]: any }>;
  bhavas?: Array<{ bhava: number; rashi: number; rashi_name_si?: string }>;
  lagnaRashi?: number;
  centerLabel?: string;
  title: string;
  isNavamsa?: boolean;
}

const NA = 300;
const ge = 10;
const FA = 75;
const cr = NA / 2;

// Bhava number labels (01 to 12)
const db: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 14 },
  2: { x: 22, y: 15 },
  3: { x: 14, y: 33 },
  4: { x: 14, y: 150 },
  5: { x: 14, y: 263 },
  6: { x: 22, y: 285 },
  7: { x: 150, y: 285 },
  8: { x: 278, y: 285 },
  9: { x: 286, y: 263 },
  10: { x: 286, y: 150 },
  11: { x: 286, y: 33 },
  12: { x: 278, y: 15 },
};

// Content / Planet coordinates inside each of the 12 chambers
const sb: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 42 },
  2: { x: 57, y: 27 },
  3: { x: 27, y: 57 },
  4: { x: 42, y: 150 },
  5: { x: 27, y: 243 },
  6: { x: 57, y: 273 },
  7: { x: 150, y: 258 },
  8: { x: 243, y: 273 },
  9: { x: 273, y: 243 },
  10: { x: 258, y: 150 },
  11: { x: 273, y: 57 },
  12: { x: 243, y: 27 },
};

const SHORT_PLANET_SI: Record<string, string> = {
  සූර්ය: 'ර',
  සූර්යයා: 'ර',
  රවි: 'ර',
  චන්ද්‍ර: 'ච',
  චන්ද්‍රයා: 'ච',
  සඳු: 'ච',
  කුජ: 'කු',
  අඟහරු: 'කු',
  බුධ: 'බු',
  ගුරු: 'ගු',
  බ්‍රහස්පති: 'ගු',
  සිකුරු: 'සි',
  ශනි: 'ශ',
  සෙනසුරු: 'ශ',
  රාහු: 'රා',
  කේතු: 'කේ',
  Sun: 'ර',
  Moon: 'ච',
  Mars: 'කු',
  Mercury: 'බු',
  Jupiter: 'ගු',
  Venus: 'සි',
  Saturn: 'ශ',
  Rahu: 'රා',
  Ketu: 'කේ',
};

const RASHI_NAMES_SI = [
  'මේෂ',
  'වෘෂභ',
  'මිථුන',
  'කටක',
  'සිංහ',
  'කන්‍යා',
  'තුලා',
  'වෘශ්චික',
  'ධනු',
  'මකර',
  'කුම්භ',
  'මීන',
];

function getRashiForBhava(bhavaNum: number, lagnaRashi: number): number {
  return ((lagnaRashi - 1 + bhavaNum - 1) % 12) + 1;
}

export const ChartTraditional: React.FC<ChartProps> = ({
  chartPositions,
  planets,
  lagnaRashi = 1,
  title,
  centerLabel,
  isNavamsa = false,
}) => {
  const displayLagnaName = centerLabel || (lagnaRashi >= 1 && lagnaRashi <= 12 ? RASHI_NAMES_SI[lagnaRashi - 1] : 'ලග්නය');

  return (
    <div className="flex flex-col items-center">
      <h4 className="mb-2 text-amber-900 font-bold text-sm sm:text-base flex items-center gap-1.5">
        <span>📜</span>
        <span>{title}</span>
      </h4>
      <div className="p-2 sm:p-3 bg-[#fbf8f0] rounded-2xl border-2 border-[#8b5a2b]/30 shadow-md">
        <svg
          viewBox={`0 0 ${NA} ${NA}`}
          className="w-full max-w-[285px] aspect-square select-none"
          preserveAspectRatio="xMidYMid meet"
          style={{ background: '#fdfaf2', borderRadius: '8px', border: '1.5px solid #8b4513' }}
          aria-label={title}
        >
          {/* Outer Boundary */}
          <rect
            x={ge}
            y={ge}
            width={NA - ge * 2}
            height={NA - ge * 2}
            fill="none"
            stroke="#5a3010"
            strokeWidth="1.5"
          />

          {/* Central Chamber Rect */}
          <rect
            x={FA}
            y={FA}
            width={NA - FA * 2}
            height={NA - FA * 2}
            fill="#f9f5eb"
            stroke="#5a3010"
            strokeWidth="1.2"
          />

          {/* Corner Diagonals */}
          <line x1={ge} y1={ge} x2={FA} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - ge} y1={ge} x2={NA - FA} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={ge} y1={NA - ge} x2={FA} y2={NA - FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - ge} y1={NA - ge} x2={NA - FA} y2={NA - FA} stroke="#5a3010" strokeWidth="1" />

          {/* Dividing Lines */}
          <line x1={FA} y1={ge} x2={FA} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={FA} y1={NA - FA} x2={FA} y2={NA - ge} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - FA} y1={ge} x2={NA - FA} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - FA} y1={NA - FA} x2={NA - FA} y2={NA - ge} stroke="#5a3010" strokeWidth="1" />
          <line x1={ge} y1={FA} x2={FA} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - FA} y1={FA} x2={NA - ge} y2={FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={ge} y1={NA - FA} x2={FA} y2={NA - FA} stroke="#5a3010" strokeWidth="1" />
          <line x1={NA - FA} y1={NA - FA} x2={NA - ge} y2={NA - FA} stroke="#5a3010" strokeWidth="1" />

          {/* Bhava index numbers (01 to 12) */}
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((bhavaNum) => {
            const pos = db[bhavaNum];
            return (
              <text
                key={`bnum-${bhavaNum}`}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                fontSize="7"
                fill="#bba080"
                fontFamily="monospace"
                opacity="0.8"
                fontWeight="bold"
              >
                {String(bhavaNum).padStart(2, '0')}
              </text>
            );
          })}

          {/* Center Box Texts */}
          <text
            x={cr}
            y={cr - 14}
            textAnchor="middle"
            fontSize="12"
            fontWeight="bold"
            fill="#8b4513"
            fontFamily="'Noto Sans Sinhala', sans-serif"
          >
            {isNavamsa ? 'නවාංශ' : 'ලග්නය'}
          </text>
          <text
            x={cr}
            y={cr + 4}
            textAnchor="middle"
            fontSize="15"
            fontWeight="bold"
            fill="#b5451b"
            fontFamily="'Noto Sans Sinhala', sans-serif"
          >
            {displayLagnaName}
          </text>
          <text
            x={cr}
            y={cr + 22}
            textAnchor="middle"
            fontSize="10"
            fill="#7d6a58"
            fontFamily="'Noto Sans Sinhala', sans-serif"
          >
            {isNavamsa ? '(D9 කේන්දරය)' : '(රාශි කේන්දරය)'}
          </text>

          {/* Planetary symbols in each chamber */}
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((bhavaNum) => {
            const rashiNum = getRashiForBhava(bhavaNum, lagnaRashi);
            const isLagnaHouse = bhavaNum === 1;

            let shortSymbols: string[] = [];

            // 1. Authoritative: If planets dictionary is provided, match by planet.rashi === rashiNum
            // Every planet belongs to exactly ONE rashi, guaranteeing NO duplicate or misplaced planets
            if (planets && Object.keys(planets).length > 0) {
              shortSymbols = Object.entries(planets)
                .filter(([_, p]) => p && Number(p.rashi) === rashiNum)
                .map(([pKey, p]) => (
                  p.short_si ||
                  (p.name_si ? SHORT_PLANET_SI[p.name_si] : undefined) ||
                  SHORT_PLANET_SI[pKey] ||
                  (p.name_si ? p.name_si[0] : pKey[0])
                ))
                .filter(Boolean);
            } else if (chartPositions) {
              // 2. Fallback: Lookup chartPositions by Rashi number ('1' - '12') ONLY
              // NEVER fall back to bhavaNum! Doing so pulled planets from other signs, causing duplicate rendering
              const planetsInRashi = chartPositions[rashiNum.toString()] || [];
              shortSymbols = planetsInRashi
                .map((p) => p.short_si || SHORT_PLANET_SI[p.planet_si] || SHORT_PLANET_SI[p.planet] || (p.planet_si ? p.planet_si[0] : ''))
                .filter(Boolean);
            }

            const coords = sb[bhavaNum];
            if (!coords) return null;

            const planetText = shortSymbols.join(' ');

            return (
              <g key={`chamber-${bhavaNum}`}>
                {isLagnaHouse && (
                  <text
                    x={coords.x}
                    y={coords.y - (planetText ? 8 : 0)}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="bold"
                    fill="#b5451b"
                    fontFamily="'Noto Sans Sinhala', sans-serif"
                  >
                    ල
                  </text>
                )}
                {planetText && (
                  <text
                    x={coords.x}
                    y={coords.y + (isLagnaHouse ? 8 : 4)}
                    textAnchor="middle"
                    fontSize={shortSymbols.length > 3 ? '9.5' : shortSymbols.length > 2 ? '11' : '13'}
                    fontWeight="bold"
                    fill="#221810"
                    fontFamily="'Noto Sans Sinhala', sans-serif"
                  >
                    {planetText}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
