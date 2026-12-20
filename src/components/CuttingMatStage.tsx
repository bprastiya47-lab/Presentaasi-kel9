import React from 'react';

interface CuttingMatStageProps {
  /** Reduces foliage shadow intensity during Maximize / Focus Reader for crisp projector readability */
  readerMode: boolean;
  children: React.ReactNode;
}

const COLS = Array.from({ length: 27 }, (_, i) => i); // 0..26
const ROWS = Array.from({ length: 12 }, (_, i) => i); // 0..11

export const CuttingMatStage: React.FC<CuttingMatStageProps> = ({ readerMode, children }) => {
  return (
    <div className="cutting-mat-surface relative flex h-full w-full items-center justify-center overflow-hidden">
      {/* Subtle Matte Surface Grain */}
      <div className="cutting-mat-grain pointer-events-none absolute inset-0 opacity-90" />

      {/* Precision White Cutting-Mat Grid Overlay (0-26 horizontal, 1-11 vertical) */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          readerMode ? 'opacity-25' : 'opacity-90'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            {/* Fine sub-grid (5 divisions per major 64px cell) */}
            <pattern id="mat-subgrid" width="12.8" height="12.8" patternUnits="userSpaceOnUse">
              <path
                d="M 12.8 0 L 0 0 0 12.8"
                fill="none"
                stroke="rgba(255,255,255,0.085)"
                strokeWidth="0.7"
              />
            </pattern>
            {/* Major 1-unit cutting mat grid */}
            <pattern id="mat-maingrid" width="64" height="64" patternUnits="userSpaceOnUse">
              <rect width="64" height="64" fill="url(#mat-subgrid)" />
              <path
                d="M 64 0 L 0 0 0 64"
                fill="none"
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="1.05"
              />
            </pattern>
          </defs>

          {/* Inner Grid Box: x=96..1824 (27*64=1728 -> 26 units = 1664 + padding), y=128..960 (13*64 -> 12 units) */}
          <g transform="translate(96, 112)">
            <rect
              x="0"
              y="0"
              width="1728"
              height="832"
              fill="url(#mat-maingrid)"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.4"
            />

            {/* Top & Bottom Ruler Numbers 0-26 */}
            {COLS.map((n) => {
              const x = n * 64;
              return (
                <g key={`col-${n}`}>
                  <line
                    x1={x}
                    y1={-10}
                    x2={x}
                    y2={0}
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.1"
                  />
                  <line
                    x1={x}
                    y1={832}
                    x2={x}
                    y2={842}
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.1"
                  />
                  <text
                    x={x}
                    y={-18}
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.68)"
                    fontSize="13"
                    fontFamily="DM Mono, monospace"
                    fontWeight="500"
                  >
                    {n}
                  </text>
                  <text
                    x={x}
                    y={860}
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.68)"
                    fontSize="13"
                    fontFamily="DM Mono, monospace"
                    fontWeight="500"
                  >
                    {n}
                  </text>
                </g>
              );
            })}

            {/* Left & Right Ruler Numbers 1-11 */}
            {ROWS.slice(1).map((n) => {
              const y = n * 64;
              return (
                <g key={`row-${n}`}>
                  <line
                    x1={-10}
                    y1={y}
                    x2={0}
                    y2={y}
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.1"
                  />
                  <line
                    x1={1728}
                    y1={y}
                    x2={1738}
                    y2={y}
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.1"
                  />
                  <text
                    x={-22}
                    y={y + 4}
                    textAnchor="end"
                    fill="rgba(255,255,255,0.68)"
                    fontSize="13"
                    fontFamily="DM Mono, monospace"
                    fontWeight="500"
                  >
                    {n}
                  </text>
                  <text
                    x={1750}
                    y={y + 4}
                    textAnchor="start"
                    fill="rgba(255,255,255,0.68)"
                    fontSize="13"
                    fontFamily="DM Mono, monospace"
                    fontWeight="500"
                  >
                    {n}
                  </text>
                </g>
              );
            })}

            {/* Center Registration Crosshairs */}
            <path
              d="M 864 -26 L 864 -12 M 864 844 L 864 858 M -28 416 L -12 416 M 1740 416 L 1756 416"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="1.2"
            />
          </g>

          {/* Bottom-left Cutting Mat Imprint */}
          <text
            x="96"
            y="1028"
            fill="rgba(255,255,255,0.52)"
            fontSize="13"
            letterSpacing="2.2"
            fontFamily="DM Mono, monospace"
            fontWeight="500"
          >
            KELOMPOK 9 // PERUBAHAN ORGANISASI &amp; MANAJEMEN STRES
          </text>
        </svg>
      </div>

      {/* Warm Dappled Sunlight Beam */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          readerMode ? 'opacity-10' : 'opacity-45'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 54% 42%, rgba(255, 250, 224, 0.24) 0%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Main 3D Stage Content */}
      <div className="relative z-10 flex h-full w-full items-center justify-center">{children}</div>

      {/* Organic Swaying Tree-Leaf Foliage Shadow Overlay (casts over desk & softly across book) */}
      <div
        className={`pointer-events-none fixed inset-[-6%] z-20 transition-opacity duration-700 ${
          readerMode ? 'opacity-[0.07]' : 'opacity-[0.42]'
        }`}
        style={{ mixBlendMode: 'multiply' }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="foliage-sway-1 absolute inset-0 h-full w-full"
        >
          <defs>
            <filter id="leaf-blur-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="20" />
            </filter>
          </defs>
          <g filter="url(#leaf-blur-soft)" fill="#071d11">
            {/* Left botanical branch clusters */}
            <path d="M-60,40 C90,90 190,190 250,360 C150,320 60,310 -40,260 Z" opacity="0.72" />
            <ellipse cx="140" cy="240" rx="85" ry="44" transform="rotate(-28 140 240)" opacity="0.7" />
            <ellipse cx="265" cy="310" rx="74" ry="38" transform="rotate(18 265 310)" opacity="0.64" />
            <ellipse cx="95" cy="430" rx="95" ry="48" transform="rotate(-14 95 430)" opacity="0.75" />
            <ellipse cx="230" cy="540" rx="88" ry="42" transform="rotate(24 230 540)" opacity="0.62" />
            <ellipse cx="120" cy="690" rx="110" ry="52" transform="rotate(-22 120 690)" opacity="0.7" />
            <ellipse cx="320" cy="145" rx="68" ry="36" transform="rotate(-38 320 145)" opacity="0.52" />

            {/* Right botanical branch clusters */}
            <path d="M1660,110 C1510,160 1370,290 1280,440 C1400,400 1510,390 1640,340 Z" opacity="0.74" />
            <ellipse cx="1440" cy="210" rx="92" ry="44" transform="rotate(28 1440 210)" opacity="0.72" />
            <ellipse cx="1310" cy="330" rx="76" ry="38" transform="rotate(-20 1310 330)" opacity="0.62" />
            <ellipse cx="1495" cy="460" rx="96" ry="48" transform="rotate(16 1495 460)" opacity="0.74" />
            <ellipse cx="1365" cy="620" rx="92" ry="44" transform="rotate(-24 1365 620)" opacity="0.68" />
            <ellipse cx="1510" cy="770" rx="115" ry="52" transform="rotate(18 1510 770)" opacity="0.72" />
            <ellipse cx="1210" cy="120" rx="72" ry="35" transform="rotate(34 1210 120)" opacity="0.48" />
          </g>
        </svg>

        {/* Secondary lighter diagonal leaf shadow drifting across center */}
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="foliage-sway-2 absolute inset-0 h-full w-full"
        >
          <defs>
            <filter id="leaf-blur-mid" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="26" />
            </filter>
          </defs>
          <g filter="url(#leaf-blur-mid)" fill="#0a2415" opacity="0.44">
            <ellipse cx="640" cy="650" rx="90" ry="42" transform="rotate(-32 640 650)" />
            <ellipse cx="780" cy="545" rx="72" ry="34" transform="rotate(-18 780 545)" />
            <ellipse cx="940" cy="410" rx="82" ry="38" transform="rotate(-28 940 410)" />
            <ellipse cx="1070" cy="270" rx="75" ry="36" transform="rotate(-15 1070 270)" />
            <ellipse cx="520" cy="790" rx="102" ry="46" transform="rotate(-24 520 790)" />
          </g>
        </svg>
      </div>
    </div>
  );
};
