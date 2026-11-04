/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ChartModernProps {
  chartPositions?: Record<string, Array<{ planet: string; planet_si: string; short_si?: string }>>;
  planets?: Record<string, { rashi?: number; name_si?: string; short_si?: string; [key: string]: any }>;
  lagnaRashi?: number;
  title: string;
  centerLabel?: string;
  isNavamsa?: boolean;
}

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

// Coordinates of centers for the 12 houses in North Indian diamond chart
const HOUSE_CENTERS: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 80 },    // Top Diamond (Lagna)
  2: { x: 75, y: 45 },     // Top-Left Triangle
  3: { x: 45, y: 75 },     // Left-Upper Triangle
  4: { x: 80, y: 150 },    // Left Diamond
  5: { x: 45, y: 225 },    // Left-Lower Triangle
  6: { x: 75, y: 255 },    // Bottom-Left Triangle
  7: { x: 150, y: 220 },   // Bottom Diamond
  8: { x: 225, y: 255 },   // Bottom-Right Triangle
  9: { x: 255, y: 225 },   // Right-Lower Triangle
  10: { x: 220, y: 150 },  // Right Diamond
  11: { x: 255, y: 75 },   // Right-Upper Triangle
  12: { x: 225, y: 45 },   // Top-Right Triangle
};

// House number tag positions
const HOUSE_NUM_POS: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 130 },
  2: { x: 40, y: 20 },
  3: { x: 20, y: 40 },
  4: { x: 130, y: 150 },
  5: { x: 20, y: 260 },
  6: { x: 40, y: 280 },
  7: { x: 150, y: 170 },
  8: { x: 260, y: 280 },
  9: { x: 280, y: 260 },
  10: { x: 170, y: 150 },
  11: { x: 280, y: 40 },
  12: { x: 260, y: 20 },
};

export const ChartModern: React.FC<ChartModernProps> = ({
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
        <span>✨</span>
        <span>{title}</span>
      </h4>
      <div className="p-2 sm:p-3 bg-[#fbf8f0] rounded-2xl border-2 border-amber-800/30 shadow-md">
        <svg
          viewBox="0 0 300 300"
          className="w-full max-w-[310px] h-auto select-none"
          style={{ background: '#fdfaf2', borderRadius: '8px', border: '1.5px solid #8b4513' }}
          aria-label={title}
        >
          {/* Outer Square */}
          <rect x="5" y="5" width="290" height="290" fill="none" stroke="#5a3010" strokeWidth="1.5" />

          {/* Diagonals */}
          <line x1="5" y1="5" x2="295" y2="295" stroke="#5a3010" strokeWidth="1" />
          <line x1="295" y1="5" x2="5" y2="295" stroke="#5a3010" strokeWidth="1" />

          {/* Diamond connecting midpoints */}
          <polygon
            points="150,5 295,150 150,295 5,150"
            fill="none"
            stroke="#5a3010"
            strokeWidth="1.2"
          />

          {/* 12 Houses */}
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((houseNum) => {
            const rashiNum = ((lagnaRashi - 1 + houseNum - 1) % 12) + 1;
            const center = HOUSE_CENTERS[houseNum];
            const numPos = HOUSE_NUM_POS[houseNum];

            let shortSymbols: string[] = [];

            // 1. Authoritative: match planets by rashi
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
              // 2. Strict lookup by Rashi number ('1' - '12') ONLY
              const planetsInRashi = chartPositions[rashiNum.toString()] || [];
              shortSymbols = planetsInRashi
                .map((p) => p.short_si || SHORT_PLANET_SI[p.planet_si] || SHORT_PLANET_SI[p.planet] || (p.planet_si ? p.planet_si[0] : ''))
                .filter(Boolean);
            }

            const isLagna = houseNum === 1;

            return (
              <g key={`house-${houseNum}`}>
                {/* House numbering watermark */}
                <text
                  x={numPos.x}
                  y={numPos.y}
                  textAnchor="middle"
                  fontSize="7"
                  fill="#cbb396"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {String(houseNum).padStart(2, '0')}
                </text>

                {/* Lagna indicator in House 1 */}
                {isLagna && (
                  <text
                    x={center.x}
                    y={center.y - 14}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#b5451b"
                    fontFamily="'Noto Sans Sinhala', sans-serif"
                  >
                    {isNavamsa ? 'නවාංශ' : 'ලග්නය'} {displayLagnaName}
                  </text>
                )}

                {/* Planets text */}
                {shortSymbols.length > 0 && (
                  <text
                    x={center.x}
                    y={isLagna ? center.y + 6 : center.y}
                    textAnchor="middle"
                    fontSize={shortSymbols.length > 2 ? '11' : '13'}
                    fontWeight="bold"
                    fill="#1a1a1a"
                    fontFamily="'Noto Sans Sinhala', sans-serif"
                  >
                    {shortSymbols.join(' ')}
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
