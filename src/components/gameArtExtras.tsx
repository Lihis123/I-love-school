import type { ArtFill, ArtPiece } from './gameArtCore';
import { ART_O, Bolt, Hi, Sh, Spark, gearPoints, starPoints } from './gameArtCore';

/** Extra hand-drawn SVG pieces: vocab, recipes, odd-one-out, crafts, PE, UI glyphs. */

const sunRays = (fill: ArtFill, cx = 32, cy = 32, r1 = 15, r2 = 23) =>
  [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const rad = (a * Math.PI) / 180;
    return (
      <line
        key={a}
        x1={cx + Math.cos(rad) * r1}
        y1={cy + Math.sin(rad) * r1}
        x2={cx + Math.cos(rad) * r2}
        y2={cy + Math.sin(rad) * r2}
        stroke={fill('gold')}
        strokeWidth="5"
      />
    );
  });

const blossom = (fill: ArtFill, petal: string, center: string, cx = 32, cy = 33, dist = 11, prx = 8.5, pry = 12) => (
  <g>
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <ellipse
        key={a}
        cx={cx}
        cy={cy - dist}
        rx={prx}
        ry={pry}
        transform={`rotate(${a} ${cx} ${cy})`}
        fill={fill(petal)}
      />
    ))}
    <circle cx={cx} cy={cy} r="9" fill={fill(center)} />
    <circle cx={cx - 3} cy={cy - 2} r="1.7" fill={ART_O} stroke="none" />
    <circle cx={cx + 3} cy={cy + 1} r="1.7" fill={ART_O} stroke="none" />
    <circle cx={cx} cy={cy + 4} r="1.7" fill={ART_O} stroke="none" />
    <Hi cx={cx - 3} cy={cy - 4} rx={3.4} ry={1.8} op={0.65} />
  </g>
);

const lockPiece = (open: boolean, body = 'blue'): ArtPiece => (fill) => (
  <g>
    {open ? (
      <path d="M24 30 V20 a8.5 8.5 0 0 1 17 0 V27" fill="none" stroke="#94A3B8" strokeWidth="6" />
    ) : (
      <path d="M24 30 V20 a8 8 0 0 1 16 0 V30" fill="none" stroke="#94A3B8" strokeWidth="6" />
    )}
    <rect x="16" y="28" width="32" height="27" rx="6" fill={fill(body)} />
    <Sh d="M16 45 L48 45 L48 49 a6 6 0 0 1 -6 6 H22 a6 6 0 0 1 -6 -6 Z" op={0.18} />
    <circle cx="32" cy="39" r="4.5" fill={ART_O} strokeWidth="1.4" />
    <rect x="30.2" y="41" width="3.6" height="7" rx="1.8" fill={ART_O} stroke="none" />
    <Hi cx={23} cy={34} rx={4.5} ry={2.4} op={0.5} />
  </g>
);

const bellPiece = (off: boolean): ArtPiece => (fill) => (
  <g>
    <circle cx="32" cy="13" r="4" fill={fill('gold')} />
    <path
      d="M32 15 C20 15 16 26 15 38 L13 46 L51 46 L49 38 C48 26 44 15 32 15 Z"
      fill={fill('gold')}
    />
    <path d="M20 44 L44 44" strokeWidth="1.8" opacity="0.55" />
    <circle cx="32" cy="51" r="4.5" fill={fill('orange')} />
    <Hi cx={24} cy={24} rx={3} ry={7} rot={14} op={0.55} />
    {off && <line x1="14" y1="52" x2="50" y2="14" stroke={fill('red')} strokeWidth="6" />}
  </g>
);

const clockHands = (hx: number, hy: number, mx: number, my: number): ArtPiece => (fill) => (
  <g>
    <circle cx="32" cy="32" r="23" fill={fill('cream')} />
    <circle cx="32" cy="32" r="18.5" fill="none" strokeWidth="1.4" opacity="0.7" />
    {[0, 90, 180, 270].map((a) => {
      const rad = (a * Math.PI) / 180;
      return (
        <line
          key={a}
          x1={32 + Math.cos(rad) * 15}
          y1={32 + Math.sin(rad) * 15}
          x2={32 + Math.cos(rad) * 18}
          y2={32 + Math.sin(rad) * 18}
          strokeWidth="2.6"
        />
      );
    })}
    <line x1="32" y1="32" x2={hx} y2={hy} strokeWidth="4.5" />
    <line x1="32" y1="32" x2={mx} y2={my} strokeWidth="3.2" />
    <circle cx="32" cy="32" r="3" fill={fill('red')} strokeWidth="1.4" />
  </g>
);

const batteryPiece = (low: boolean): ArtPiece => (fill) => (
  <g>
    <rect x="10" y="22" width="40" height="21" rx="5" fill={fill('cream')} />
    <rect x="50" y="27" width="6" height="11" rx="2.5" fill="#94A3B8" />
    {low ? (
      <>
        <rect x="14" y="26" width="8" height="13" rx="2" fill="#EF4444" strokeWidth="1.4" />
        <path d="M28 28 L44 28 M28 32.5 L44 32.5 M28 37 L44 37" stroke="#CBD5E1" strokeWidth="2" />
      </>
    ) : (
      <>
        <rect x="14" y="26" width="9" height="13" rx="2" fill={fill('green')} strokeWidth="1.2" />
        <rect x="25" y="26" width="9" height="13" rx="2" fill={fill('green')} strokeWidth="1.2" />
        <rect x="36" y="26" width="9" height="13" rx="2" fill={fill('green')} strokeWidth="1.2" />
      </>
    )}
    <Hi cx={24} cy={25.5} rx={9} ry={1.8} op={0.5} />
  </g>
);

const folderPiece = (open: boolean): ArtPiece => (fill) => (
  <g>
    {open ? (
      <>
        <path d="M10 20 L28 20 L32 26 L54 26 L54 52 L10 52 Z" fill={fill('gold')} />
        <path d="M14 30 L26 25 L38 33 L52 30 L50 52 L14 52 Z" fill={fill('cream')} />
        <path d="M10 20 L28 20 L32 26 L54 26 L54 52 L10 52 Z" fill="none" />
        <path d="M20 38 L44 38 M20 44 L40 44" stroke="#94A3B8" strokeWidth="2" />
      </>
    ) : (
      <>
        <path d="M9 18 L27 18 L32 25 L55 25 L55 50 a3 3 0 0 1 -3 3 L12 53 a3 3 0 0 1 -3 -3 Z" fill={fill('gold')} />
        <path d="M9 29 L55 29 L55 50 a3 3 0 0 1 -3 3 L12 53 a3 3 0 0 1 -3 -3 Z" fill={fill('yellow')} stroke="none" opacity="0.85" />
        <rect x="17" y="36" width="20" height="10" rx="2" fill={fill('red')} strokeWidth="1.6" />
        <Hi cx={24} cy={32} rx={10} ry={2} op={0.4} />
      </>
    )}
  </g>
);

const arrowPiece = (deg: number): ArtPiece => (fill) => (
  <g transform={`rotate(${deg} 32 32)`}>
    <path
      d="M12 32 L38 32 M30 21 L42 32 L30 43"
      fill="none"
      stroke={fill('blue')}
      strokeWidth="7"
      strokeLinejoin="round"
    />
  </g>
);

export const EXTRAS_ART: Record<string, ArtPiece> = {
  /* ---------------- Vocab ---------------- */
  vocab_dog: (fill) => (
    <g>
      <path d="M17 22 C10 16 8 26 10 36 C12 46 18 44 19 36 Z" fill={fill('brown')} />
      <path d="M47 22 C54 16 56 26 54 36 C52 46 46 44 45 36 Z" fill={fill('brown')} />
      <ellipse cx="32" cy="33" rx="20" ry="19" fill={fill('gold')} />
      <ellipse cx="32" cy="42" rx="11" ry="9" fill={fill('cream')} strokeWidth="1.8" />
      <ellipse cx="32" cy="38" rx="4.5" ry="3.4" fill={ART_O} stroke="none" />
      <path d="M32 41.5 L32 45 M32 45 Q27 48 24 45.5 M32 45 Q37 48 40 45.5" fill="none" strokeWidth="2" />
      <path d="M28 49 Q32 54 36 49 L35 54 Q32 57 29 54 Z" fill={fill('pink')} strokeWidth="1.6" />
      <circle cx="23" cy="29" r="3" fill={ART_O} stroke="none" />
      <circle cx="41" cy="29" r="3" fill={ART_O} stroke="none" />
      <circle cx="24" cy="28" r="1" fill="#FFFFFF" stroke="none" />
      <circle cx="42" cy="28" r="1" fill="#FFFFFF" stroke="none" />
      <path d="M18 20 Q32 12 46 20" fill="none" stroke="#92400E" strokeWidth="2" opacity="0.6" />
      <Hi cx={22} cy={20} rx={6} ry={3} op={0.45} />
    </g>
  ),
  vocab_cat: (fill) => (
    <g>
      <polygon points="15,26 13,10 28,17" fill={fill('orange')} />
      <polygon points="49,26 51,10 36,17" fill={fill('orange')} />
      <polygon points="17.5,22 16.5,14.5 24,18" fill={fill('pink')} strokeWidth="1.4" />
      <polygon points="46.5,22 47.5,14.5 40,18" fill={fill('pink')} strokeWidth="1.4" />
      <ellipse cx="32" cy="35" rx="20" ry="18" fill={fill('orange')} />
      <path d="M26 20 L27 26 M32 18.5 L32 25 M38 20 L37 26" stroke="#9A3412" strokeWidth="2.2" opacity="0.7" />
      <circle cx="24" cy="33" r="3" fill={ART_O} stroke="none" />
      <circle cx="40" cy="33" r="3" fill={ART_O} stroke="none" />
      <circle cx="25" cy="32" r="1" fill="#FFFFFF" stroke="none" />
      <circle cx="41" cy="32" r="1" fill="#FFFFFF" stroke="none" />
      <polygon points="29,41 35,41 32,45" fill={fill('pink')} strokeWidth="1.5" />
      <path d="M32 45 Q28 48 25 46 M32 45 Q36 48 39 46" fill="none" strokeWidth="1.9" />
      <path
        d="M12 38 L4 36 M13 43 L5 45 M52 38 L60 36 M51 43 L59 45"
        strokeWidth="1.9"
        stroke="#9A3412"
      />
      <Hi cx={22} cy={24} rx={6} ry={3} op={0.45} />
    </g>
  ),
  vocab_bicycle: (fill) => (
    <g>
      <circle cx="17" cy="42" r="13" fill="none" stroke={fill('dark')} strokeWidth="3.4" />
      <circle cx="47" cy="42" r="13" fill="none" stroke={fill('dark')} strokeWidth="3.4" />
      <path d="M17 42 L30 42 M17 42 L12 33 M17 42 L23 50 M47 42 L40 33 M47 42 L52 33 M47 42 L42 51" stroke="#94A3B8" strokeWidth="1.7" />
      <path d="M17 42 L27 25 L44 25 L47 42 M27 25 L31 42 L44 25 M31 42 L17 42" fill="none" stroke="#DC2626" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="31" cy="42" r="4.5" fill={fill('silver')} strokeWidth="1.8" />
      <path d="M23 23 L31 23" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M41 25 L44 18 M39 17 L47 17" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M31 42 L28 49 M34 42 L39 47" strokeWidth="3" />
      <circle cx="17" cy="42" r="2.2" fill={ART_O} stroke="none" />
      <circle cx="47" cy="42" r="2.2" fill={ART_O} stroke="none" />
    </g>
  ),
  vocab_house: (fill) => (
    <g>
      <rect x="44" y="12" width="8" height="13" fill={fill('red')} />
      <rect x="43" y="10" width="10" height="4" rx="1.5" fill={ART_O} strokeWidth="1.5" />
      <rect x="14" y="27" width="36" height="27" rx="2" fill={fill('cream')} />
      <polygon points="9,28 32,11 55,28" fill={fill('red')} strokeLinejoin="round" />
      <rect x="27" y="38" width="10" height="16" rx="2" fill={fill('brown')} strokeWidth="2" />
      <circle cx="34.5" cy="46" r="1.6" fill={fill('gold')} stroke="none" />
      <rect x="17" y="34" width="8" height="8" rx="1.5" fill={fill('sky')} strokeWidth="1.8" />
      <rect x="40" y="34" width="8" height="8" rx="1.5" fill={fill('sky')} strokeWidth="1.8" />
      <path d="M11 54 L53 54" strokeWidth="3" stroke="#475569" />
      <Hi cx={22} cy={31} rx={7} ry={2.4} op={0.4} />
    </g>
  ),
  vocab_tree: (fill) => (
    <g>
      <path d="M28 54 L30 34 L34 34 L36 54 Z" fill={fill('brown')} />
      <path d="M30 38 L20 30 M34 38 L44 30" stroke={fill('brown')} strokeWidth="4" />
      <circle cx="32" cy="24" r="16" fill={fill('green')} />
      <circle cx="18" cy="32" r="10" fill={fill('green')} />
      <circle cx="46" cy="32" r="10" fill={fill('green')} />
      <circle cx="24" cy="20" r="2.2" fill={fill('red')} strokeWidth="1.3" />
      <circle cx="39" cy="26" r="2.2" fill={fill('red')} strokeWidth="1.3" />
      <circle cx="31" cy="32" r="2.2" fill={fill('red')} strokeWidth="1.3" />
      <Sh d="M20 36 a10 10 0 0 0 12 4 a16 16 0 0 0 -12 -4 Z" op={0.14} />
      <Hi cx={24} cy={17} rx={6} ry={3} op={0.5} />
    </g>
  ),
  vocab_fish: (fill) => (
    <g>
      <polygon points="12,32 6,20 6,44" fill={fill('orange')} strokeLinejoin="round" />
      <path d="M12 32 C20 18 36 17 50 26 C55 29 55 35 50 38 C36 47 20 46 12 32 Z" fill={fill('sky')} />
      <path d="M28 20 C32 28 32 36 28 44 M39 23 C42 29 42 35 39 41" fill="none" stroke="#0284C7" strokeWidth="2.2" opacity="0.75" />
      <path d="M30 26 C36 20 42 21 45 25 C38 27 33 28 30 26 Z" fill={fill('orange')} strokeWidth="1.7" />
      <circle cx="45" cy="29" r="3.2" fill="#FFFFFF" strokeWidth="1.6" />
      <circle cx="45.8" cy="29.4" r="1.7" fill={ART_O} stroke="none" />
      <path d="M51 35 Q54 37 51 39" fill="none" strokeWidth="2" />
      <path d="M18 24 Q10 31 18 39" fill="#FFFFFF" opacity="0.55" stroke="none" />
      <circle cx="14" cy="18" r="2.4" fill="none" stroke="#38BDF8" strokeWidth="1.7" />
      <circle cx="9" cy="12" r="1.7" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
    </g>
  ),
  vocab_key: (fill) => (
    <g transform="rotate(-18 32 32)">
      <circle cx="22" cy="24" r="12" fill={fill('gold')} />
      <circle cx="22" cy="24" r="5.5" fill="none" strokeWidth="2.6" />
      <rect x="31" y="20.5" width="22" height="7" rx="3.5" fill={fill('gold')} />
      <path d="M46 27.5 L46 36 L52 36 L52 27.5 M53 20.5 L53 30 L58 30 L58 20.5" fill={fill('gold')} strokeWidth="2" />
      <Hi cx={17} cy={17} rx={5} ry={2.4} op={0.65} />
      <Sh d="M22 34 a12 12 0 0 0 10 2 L31 32 a12 12 0 0 1 -9 2 Z" op={0.18} />
    </g>
  ),
  vocab_train: (fill) => (
    <g>
      <circle cx="14" cy="13" r="5" fill="#F8FAFC" strokeWidth="2" />
      <circle cx="22" cy="9" r="6.5" fill="#F8FAFC" strokeWidth="2" />
      <rect x="9" y="26" width="28" height="17" rx="4" fill={fill('purple')} />
      <rect x="35" y="18" width="19" height="25" rx="3" fill={fill('blue')} />
      <rect x="40" y="22" width="10" height="9" rx="2" fill={fill('cream')} strokeWidth="1.8" />
      <rect x="13" y="16" width="8" height="11" rx="2" fill={fill('dark')} />
      <rect x="11" y="13" width="12" height="4.5" rx="2" fill={fill('red')} strokeWidth="1.7" />
      <circle cx="23" cy="21" r="4" fill={fill('gold')} strokeWidth="1.7" />
      <path d="M9 34 L37 34" stroke={fill('gold')} strokeWidth="3" />
      <polygon points="9,43 3,52 12,52" fill={fill('red')} strokeLinejoin="round" />
      <circle cx="17" cy="48" r="6" fill={fill('dark')} />
      <circle cx="28" cy="48" r="6" fill={fill('dark')} />
      <circle cx="46" cy="48" r="6.5" fill={fill('dark')} />
      <circle cx="17" cy="48" r="2" fill={fill('silver')} stroke="none" />
      <circle cx="28" cy="48" r="2" fill={fill('silver')} stroke="none" />
      <circle cx="46" cy="48" r="2.2" fill={fill('silver')} stroke="none" />
      <path d="M5 55 L59 55" strokeWidth="2.6" stroke="#475569" />
      <Hi cx={17} cy={29} rx={7} ry={2} op={0.5} />
    </g>
  ),
  vocab_bridge: (fill) => (
    <g>
      <rect x="7" y="30" width="50" height="6" rx="2" fill={fill('brown')} />
      <rect x="17" y="16" width="6" height="20" fill={fill('red')} />
      <rect x="41" y="16" width="6" height="20" fill={fill('red')} />
      <path d="M8 31 Q32 12 56 31" fill="none" stroke="#DC2626" strokeWidth="3" />
      <path d="M20 33 L20 25 M32 33 L32 21 M44 33 L44 25" strokeWidth="2.2" />
      <path d="M14 36 Q22 50 32 50 Q42 50 50 36" fill="none" stroke={fill('blue')} strokeWidth="4" />
      <rect x="14" y="36" width="5" height="16" fill={fill('silver')} strokeWidth="1.8" />
      <rect x="45" y="36" width="5" height="16" fill={fill('silver')} strokeWidth="1.8" />
      <path d="M9 55 Q16 50 23 55 Q30 60 37 55 Q44 50 51 55 Q55 58 58 55" fill="none" stroke="#0EA5E9" strokeWidth="3" />
      <Hi cx={24} cy={32.5} rx={10} ry={1.6} op={0.5} />
    </g>
  ),
  vocab_cloud: (fill) => (
    <g>
      <path
        d="M16 45 L15 39 a8 8 0 0 1 2-15.3 A12 12 0 0 1 40 17 a10 10 0 0 1 9 8 A8 8 0 0 1 49 39 L48 45 Z"
        fill={fill('cream')}
        strokeLinejoin="round"
      />
      <path d="M18 44 L47 44" strokeWidth="1.8" opacity="0.35" />
      <circle cx="27" cy="32" r="2" fill="#CBD5E1" stroke="none" />
      <circle cx="38" cy="36" r="2" fill="#CBD5E1" stroke="none" />
      <Hi cx={26} cy={24} rx={7} ry={3} op={0.7} />
    </g>
  ),
  vocab_droplet: (fill) => (
    <g>
      <path d="M32 8 C32 8 14 30 14 41 a18 16 0 0 0 36 0 C50 30 32 8 32 8 Z" fill={fill('sky')} strokeLinejoin="round" />
      <Hi cx={24} cy={38} rx={4} ry={8} rot={16} op={0.65} />
      <Sh d="M32 52 a18 16 0 0 0 18 -13 C44 48 38 53 32 52 Z" op={0.16} />
      <circle cx="39" cy="42" r="2.6" fill="#FFFFFF" opacity="0.8" stroke="none" />
    </g>
  ),
  vocab_sun: (fill) => (
    <g>
      {sunRays(fill)}
      <circle cx="32" cy="32" r="15" fill={fill('yellow')} />
      <circle cx="26" cy="29" r="2.2" fill={ART_O} stroke="none" />
      <circle cx="38" cy="29" r="2.2" fill={ART_O} stroke="none" />
      <path d="M25 35 Q32 41 39 35" fill="none" strokeWidth="2.4" />
      <circle cx="21" cy="35" r="2.6" fill={fill('pink')} stroke="none" opacity="0.85" />
      <circle cx="43" cy="35" r="2.6" fill={fill('pink')} stroke="none" opacity="0.85" />
      <Hi cx={26} cy={23} rx={5} ry={2.6} op={0.55} />
    </g>
  ),
  vocab_clock: (fill) => (
    <g>
      <path d="M16 16 L10 8 M48 16 L54 8" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="12" cy="10" rx="8" ry="5" transform="rotate(-35 12 10)" fill={fill('gold')} />
      <ellipse cx="52" cy="10" rx="8" ry="5" transform="rotate(35 52 10)" fill={fill('gold')} />
      <path d="M18 50 L13 57 M46 50 L51 57" strokeWidth="4" strokeLinecap="round" />
      <circle cx="32" cy="35" r="20" fill={fill('red')} />
      <circle cx="32" cy="35" r="15.5" fill={fill('cream')} strokeWidth="1.8" />
      <path d="M32 35 L32 25 M32 35 L39 39" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="32" cy="35" r="2.6" fill={fill('gold')} strokeWidth="1.4" />
      <path d="M32 22.5 L32 25 M44 35 L41.5 35 M32 47.5 L32 45 M20 35 L22.5 35" strokeWidth="2.4" />
      <Hi cx={24} cy={23} rx={5} ry={2.4} op={0.5} />
    </g>
  ),

  /* ---------------- ColorMix recipes ---------------- */
  recipe_orange: (fill) => (
    <g>
      <path d="M32 22 C36 10 48 8 54 12 C50 22 40 26 32 22 Z" fill={fill('green')} />
      <path d="M32 22 C38 16 48 14 52 14" fill="none" stroke="#15803D" strokeWidth="1.8" />
      <path d="M31 22 L34 12" stroke={fill('brown')} strokeWidth="4" strokeLinecap="round" />
      <circle cx="32" cy="38" r="18" fill={fill('orange')} />
      <circle cx="25" cy="34" r="1.5" fill="#9A3412" stroke="none" opacity="0.7" />
      <circle cx="39" cy="43" r="1.5" fill="#9A3412" stroke="none" opacity="0.7" />
      <circle cx="33" cy="48" r="1.5" fill="#9A3412" stroke="none" opacity="0.7" />
      <circle cx="40" cy="32" r="1.5" fill="#9A3412" stroke="none" opacity="0.7" />
      <Sh d="M32 56 a18 18 0 0 0 15 -8 a22 22 0 0 1 -15 8 Z" op={0.15} />
      <Hi cx={24} cy={30} rx={6} ry={3.4} op={0.55} />
    </g>
  ),
  recipe_grapes: (fill) => (
    <g>
      <path d="M32 18 C38 8 50 8 54 13 C49 22 38 23 32 18 Z" fill={fill('green')} />
      <path d="M31 20 C30 14 31 10 34 7" fill="none" stroke={fill('brown')} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="24" cy="24" r="7.5" fill={fill('purple')} />
      <circle cx="38" cy="24" r="7.5" fill={fill('purple')} />
      <circle cx="31" cy="33" r="7.5" fill={fill('purple')} />
      <circle cx="22" cy="36" r="7" fill={fill('purple')} />
      <circle cx="40" cy="36" r="7" fill={fill('purple')} />
      <circle cx="31" cy="45" r="7" fill={fill('purple')} />
      <circle cx="31" cy="54" r="5.5" fill={fill('purple')} />
      <Hi cx={21} cy={21} rx={2.6} ry={1.6} op={0.6} />
      <Hi cx={28} cy={30} rx={2.6} ry={1.6} op={0.6} />
      <Hi cx={37} cy={33} rx={2.4} ry={1.5} op={0.6} />
      <Hi cx={29} cy={42} rx={2.2} ry={1.4} op={0.6} />
    </g>
  ),
  recipe_flower: (fill) => (
    <g>
      <path d="M32 44 L32 56" stroke={fill('green')} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M32 50 C24 48 17 51 15 56 C21 58 29 56 32 50 Z" fill={fill('green')} strokeWidth="1.8" />
      {blossom(fill, 'pink', 'yellow', 32, 28, 10, 8, 11)}
    </g>
  ),
  recipe_icecream: (fill) => (
    <g>
      <polygon points="20,34 44,34 32,57" fill={fill('wood')} strokeLinejoin="round" />
      <path d="M24 40 L40 48 M40 40 L24 48 M28 36 L34 52 M36 36 L30 52" stroke="#92400E" strokeWidth="1.7" opacity="0.7" />
      <circle cx="32" cy="28" r="13" fill={fill('pink')} />
      <circle cx="32" cy="16" r="10" fill={fill('cream')} />
      <circle cx="32" cy="8" r="4" fill={fill('red')} strokeWidth="1.7" />
      <path d="M34 6 Q37 3 40 5" fill="none" stroke="#15803D" strokeWidth="2.2" />
      <circle cx="26" cy="13" r="1.8" fill="#2563EB" stroke="none" />
      <circle cx="36" cy="20" r="1.8" fill="#16A34A" stroke="none" />
      <circle cx="28" cy="25" r="1.8" fill="#F59E0B" stroke="none" />
      <Hi cx={25} cy={13} rx={4} ry={2.2} op={0.6} />
      <Hi cx={25} cy={25} rx={4} ry={2.2} op={0.5} />
    </g>
  ),
  recipe_rock: (fill) => (
    <g>
      <polygon points="14,46 18,28 30,17 46,20 53,34 50,48 34,53 20,51" fill={fill('silver')} strokeLinejoin="round" />
      <polygon points="30,17 46,20 42,33 26,30" fill="#F1F5F9" strokeWidth="1.8" opacity="0.9" />
      <polygon points="20,51 34,53 50,48 44,41 24,42" fill="#64748B" stroke="none" opacity="0.4" />
      <path d="M26 30 L32 40 L28 48 M38 34 L41 42" fill="none" stroke="#475569" strokeWidth="2" opacity="0.7" />
      <Hi cx={28} cy={24} rx={6} ry={2.6} op={0.6} />
    </g>
  ),
  recipe_cherries: (fill) => (
    <g>
      <path d="M34 10 C40 22 42 30 42 38 M34 10 C28 20 24 28 22 36" fill="none" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M34 10 C40 4 50 5 54 10 C48 17 38 17 34 10 Z" fill={fill('green')} />
      <circle cx="21" cy="44" r="13" fill={fill('red')} />
      <circle cx="43" cy="46" r="12" fill={fill('red')} />
      <Hi cx={16} cy={39} rx={4.4} ry={2.6} op={0.65} />
      <Hi cx={38} cy={41} rx={4} ry={2.4} op={0.65} />
      <Sh d="M21 57 a13 13 0 0 0 10 -4 a16 16 0 0 1 -10 4 Z" op={0.16} />
      <Sh d="M43 58 a12 12 0 0 0 9 -4 a15 15 0 0 1 -9 4 Z" op={0.16} />
    </g>
  ),
  recipe_galaxy: (fill) => (
    <g>
      <ellipse cx="32" cy="35" rx="24" ry="8" transform="rotate(-16 32 35)" fill="none" stroke={fill('gold')} strokeWidth="5" />
      <circle cx="32" cy="33" r="16" fill={fill('purple')} />
      <path d="M18 30 Q32 24 46 31 M20 40 Q32 35 44 41" fill="none" stroke={fill('sky')} strokeWidth="3" opacity="0.85" />
      <path d="M14 41 Q32 50 50 38" fill="none" stroke={fill('pink')} strokeWidth="5" strokeLinecap="round" />
      <circle cx="47" cy="16" r="5" fill={fill('teal')} />
      <circle cx="45.5" cy="14.5" r="1.4" fill="#CCFBF1" stroke="none" />
      <Spark x={13} y={15} s={6} />
      <Spark x={54} y={24} s={5} color="#38BDF8" />
      <Spark x={18} y={52} s={5} color="#F472B6" />
      <Hi cx={25} cy={25} rx={5} ry={2.6} op={0.5} />
    </g>
  ),
  recipe_sunflower: (fill) => (
    <g>
      <path d="M32 42 L32 57" stroke={fill('green')} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M32 51 C24 49 17 52 15 57 C21 59 29 57 32 51 Z" fill={fill('green')} strokeWidth="1.8" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
        <ellipse
          key={a}
          cx="32"
          cy="16"
          rx="5.5"
          ry="9"
          transform={`rotate(${a} 32 28)`}
          fill={fill('yellow')}
          strokeWidth="1.8"
        />
      ))}
      <circle cx="32" cy="28" r="11" fill={fill('brown')} />
      <circle cx="28" cy="25" r="1.6" fill="#451A03" stroke="none" />
      <circle cx="35" cy="27" r="1.6" fill="#451A03" stroke="none" />
      <circle cx="30" cy="32" r="1.6" fill="#451A03" stroke="none" />
      <circle cx="36" cy="33" r="1.6" fill="#451A03" stroke="none" />
      <Hi cx={27} cy={22} rx={3.4} ry={1.8} op={0.45} />
    </g>
  ),
  recipe_bear: (fill) => (
    <g>
      <circle cx="16" cy="20" r="9" fill={fill('brown')} />
      <circle cx="48" cy="20" r="9" fill={fill('brown')} />
      <circle cx="16" cy="20" r="4.5" fill={fill('cream')} strokeWidth="1.7" />
      <circle cx="48" cy="20" r="4.5" fill={fill('cream')} strokeWidth="1.7" />
      <ellipse cx="32" cy="35" rx="21" ry="20" fill={fill('brown')} />
      <ellipse cx="32" cy="43" rx="12" ry="9.5" fill={fill('cream')} strokeWidth="1.8" />
      <ellipse cx="32" cy="39" rx="5" ry="3.8" fill={ART_O} stroke="none" />
      <path d="M32 43 L32 46.5 M32 46.5 Q28 49.5 25 47 M32 46.5 Q36 49.5 39 47" fill="none" strokeWidth="2" />
      <circle cx="23" cy="31" r="3" fill={ART_O} stroke="none" />
      <circle cx="41" cy="31" r="3" fill={ART_O} stroke="none" />
      <circle cx="24" cy="30" r="1" fill="#FFFFFF" stroke="none" />
      <circle cx="42" cy="30" r="1" fill="#FFFFFF" stroke="none" />
      <Hi cx={22} cy={22} rx={6} ry={3} op={0.4} />
    </g>
  ),
  recipe_peach: (fill) => (
    <g>
      <path d="M33 20 C40 9 52 9 55 14 C50 23 40 25 33 20 Z" fill={fill('green')} />
      <path d="M32 21 L34 11" stroke={fill('brown')} strokeWidth="4" strokeLinecap="round" />
      <path
        d="M32 22 C24 16 12 24 13 37 C14 50 24 57 32 56 C40 57 50 50 51 37 C52 24 40 16 32 22 Z"
        fill={fill('pink')}
        strokeLinejoin="round"
      />
      <path d="M32 23 C29 32 29 44 32 54" fill="none" stroke="#BE185D" strokeWidth="2.4" opacity="0.75" />
      <circle cx="22" cy="33" r="1.6" fill="#9D174D" stroke="none" opacity="0.65" />
      <circle cx="42" cy="38" r="1.6" fill="#9D174D" stroke="none" opacity="0.65" />
      <Hi cx={22} cy={29} rx={5} ry={3} op={0.55} />
    </g>
  ),
  recipe_leaf: (fill) => (
    <g>
      <path d="M14 50 C14 28 28 12 52 12 C52 36 36 50 14 50 Z" fill={fill('green')} strokeLinejoin="round" />
      <path d="M16 48 C26 36 38 24 50 14" fill="none" stroke="#14532D" strokeWidth="2.6" />
      <path d="M26 38 L20 30 M34 30 L28 22 M42 22 L37 16 M30 34 L38 34 M38 26 L45 26" stroke="#14532D" strokeWidth="1.9" opacity="0.8" />
      <path d="M14 50 L10 56" stroke={fill('brown')} strokeWidth="4" strokeLinecap="round" />
      <path d="M18 44 C24 32 34 21 46 15 C36 28 27 38 18 44 Z" fill="#FFFFFF" opacity="0.22" stroke="none" />
      <Hi cx={26} cy={26} rx={6} ry={3} op={0.45} />
    </g>
  ),
  recipe_lavender: (fill) => (
    <g>
      <path d="M24 56 C24 42 22 30 20 20 M33 57 C33 40 33 26 33 14 M43 56 C43 42 45 30 47 21" fill="none" stroke={fill('green')} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M33 44 C26 41 20 43 18 48 C24 50 30 48 33 44 Z" fill={fill('green')} strokeWidth="1.7" />
      <path d="M33 40 C40 37 46 40 48 45 C42 47 36 45 33 40 Z" fill={fill('green')} strokeWidth="1.7" />
      {[20, 33, 47].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={x === 33 ? 12 : 19} rx="5" ry="7" fill={fill('purple')} strokeWidth="1.8" />
          <ellipse cx={x - 5} cy={x === 33 ? 19 : 26} rx="4.4" ry="6" transform={`rotate(-18 ${x - 5} ${x === 33 ? 19 : 26})`} fill={fill('purple')} strokeWidth="1.7" />
          <ellipse cx={x + 5} cy={x === 33 ? 19 : 26} rx="4.4" ry="6" transform={`rotate(18 ${x + 5} ${x === 33 ? 19 : 26})`} fill={fill('purple')} strokeWidth="1.7" />
        </g>
      ))}
      <Hi cx={30} cy={9} rx={3} ry={4} op={0.5} />
    </g>
  ),
  recipe_pine: (fill) => (
    <g>
      <rect x="28" y="46" width="8" height="10" fill={fill('brown')} />
      <polygon points="32,7 20,24 44,24" fill={fill('green')} strokeLinejoin="round" />
      <polygon points="32,19 16,38 48,38" fill={fill('green')} strokeLinejoin="round" />
      <polygon points="32,32 12,52 52,52" fill={fill('green')} strokeLinejoin="round" />
      <path d="M32 7 L28 18 L36 18 Z" fill="#FFFFFF" opacity="0.5" stroke="none" />
      <path d="M23 38 L27 46 M41 38 L37 46 M29 44 L32 50" stroke="#14532D" strokeWidth="2" opacity="0.75" />
      <Hi cx={25} cy={34} rx={5} ry={8} rot={10} op={0.35} />
    </g>
  ),
  recipe_blueberries: (fill) => (
    <g>
      <path d="M36 16 C40 7 51 6 55 11 C50 20 40 21 36 16 Z" fill={fill('green')} />
      <circle cx="22" cy="40" r="10" fill={fill('blue')} />
      <circle cx="40" cy="42" r="10" fill={fill('blue')} />
      <circle cx="31" cy="30" r="10" fill={fill('blue')} />
      <circle cx="28" cy="50" r="8.5" fill={fill('blue')} />
      <circle cx="44" cy="52" r="7.5" fill={fill('blue')} />
      {[31, 24, 42].map((cx, i) => (
        <polygon
          key={cx}
          points={`${cx},${i === 0 ? 24 : i === 1 ? 35 : 37} ${cx + 2.4},${i === 0 ? 28 : i === 1 ? 39 : 41} ${cx},${i === 0 ? 32 : i === 1 ? 43 : 45} ${cx - 2.4},${i === 0 ? 28 : i === 1 ? 39 : 41}`}
          fill="#1E3A8A"
          stroke="none"
        />
      ))}
      <Hi cx={18} cy={35} rx={3.4} ry={2} op={0.65} />
      <Hi cx={27} cy={25} rx={3.4} ry={2} op={0.65} />
      <Hi cx={36} cy={37} rx={3.2} ry={1.9} op={0.65} />
      <Hi cx={25} cy={46} rx={2.8} ry={1.7} op={0.6} />
    </g>
  ),

  /* ---------------- Odd-one-out ---------------- */
  oo_laptop: (fill) => (
    <g>
      <rect x="14" y="13" width="36" height="26" rx="4" fill={fill('dark')} />
      <rect x="18" y="17" width="28" height="18" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <path d="M22 30 L28 22 L33 27 L38 20 L43 30 M22 32 L43 32" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.9" />
      <polygon points="9,44 55,44 50,39 14,39" fill={fill('silver')} strokeLinejoin="round" />
      <rect x="27" y="41.5" width="10" height="2" rx="1" fill="#64748B" stroke="none" />
      <Hi cx={22} cy={16} rx={6} ry={1.8} op={0.5} />
    </g>
  ),
  oo_monitor: (fill) => (
    <g>
      <rect x="10" y="11" width="44" height="32" rx="4" fill={fill('dark')} />
      <rect x="14" y="15" width="36" height="24" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <path d="M19 32 L27 23 L33 29 L39 21 L46 32" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="28" y="43" width="8" height="6" fill="#475569" strokeWidth="1.6" />
      <path d="M20 52 L44 52" strokeWidth="4.5" strokeLinecap="round" />
      <Hi cx={20} cy={14} rx={7} ry={1.8} op={0.5} />
    </g>
  ),
  oo_lock: lockPiece(false),
  oo_unlock: lockPiece(true),
  oo_folder: folderPiece(false),
  oo_folder_open: folderPiece(true),
  oo_battery: batteryPiece(false),
  oo_battery_low: batteryPiece(true),
  oo_antenna: (fill) => (
    <g>
      <g transform="rotate(-18 32 26)">
        <path d="M12 17 Q32 42 52 17 Q32 27 12 17 Z" fill={fill('silver')} strokeLinejoin="round" />
        <path d="M20 19 Q32 34 44 19" fill="none" stroke="#64748B" strokeWidth="1.8" />
        <line x1="32" y1="28" x2="32" y2="10" strokeWidth="3" />
        <circle cx="32" cy="9" r="3.2" fill={fill('red')} strokeWidth="1.6" />
      </g>
      <line x1="32" y1="32" x2="32" y2="52" strokeWidth="4" />
      <path d="M32 44 L20 54 M32 44 L44 54" strokeWidth="3.4" />
      <path d="M14 52 L50 52" strokeWidth="3.4" strokeLinecap="round" />
      <Hi cx={24} cy={18} rx={6} ry={2} op={0.55} />
    </g>
  ),
  oo_satellite: (fill) => (
    <g transform="rotate(-18 32 32)">
      <rect x="4" y="24" width="18" height="16" rx="2" fill={fill('blue')} />
      <rect x="42" y="24" width="18" height="16" rx="2" fill={fill('blue')} />
      <path d="M10 32 L20 32 M10 28 L20 28 M10 36 L20 36 M44 32 L54 32 M44 28 L54 28 M44 36 L54 36" stroke="#1E3A8A" strokeWidth="1.7" />
      <rect x="22" y="23" width="20" height="18" rx="4" fill={fill('gold')} />
      <circle cx="32" cy="32" r="5" fill={fill('silver')} strokeWidth="1.8" />
      <path d="M32 23 L32 15" strokeWidth="3" />
      <circle cx="32" cy="13" r="3" fill={fill('red')} strokeWidth="1.5" />
      <Hi cx={28} cy={26} rx={5} ry={2} op={0.6} />
    </g>
  ),
  oo_gear: (fill) => (
    <g>
      <polygon points={gearPoints(32, 32, 24, 19)} fill={fill('silver')} strokeLinejoin="round" />
      <circle cx="32" cy="32" r="9" fill={fill('cream')} />
      <circle cx="32" cy="32" r="3.4" fill={ART_O} stroke="none" />
      <Hi cx={23} cy={20} rx={6} ry={2.6} op={0.5} />
    </g>
  ),
  oo_wrench: (fill) => (
    <g transform="rotate(-32 32 34)">
      <rect x="27" y="28" width="10" height="26" rx="5" fill={fill('silver')} />
      <path d="M32 8 A12 12 0 1 0 44 20 L32 20 Z" fill={fill('silver')} strokeLinejoin="round" />
      <path d="M29 34 L29 48" stroke="#64748B" strokeWidth="1.8" opacity="0.7" />
      <Hi cx={30} cy={16} rx={3} ry={6} rot={0} op={0.55} />
    </g>
  ),
  oo_square_blue: (fill) => (
    <g>
      <rect x="13" y="13" width="38" height="38" rx="4" fill={fill('blue')} />
      <Sh d="M13 42 L51 42 L51 47 a4 4 0 0 1 -4 4 L17 51 a4 4 0 0 1 -4 -4 Z" op={0.18} />
      <Hi cx={24} cy={21} rx={8} ry={3.4} op={0.55} />
    </g>
  ),
  oo_square_purple: (fill) => (
    <g>
      <rect x="13" y="13" width="38" height="38" rx="4" fill={fill('purple')} />
      <Sh d="M13 42 L51 42 L51 47 a4 4 0 0 1 -4 4 L17 51 a4 4 0 0 1 -4 -4 Z" op={0.18} />
      <Hi cx={24} cy={21} rx={8} ry={3.4} op={0.55} />
    </g>
  ),
  oo_circle_green: (fill) => (
    <g>
      <circle cx="32" cy="32" r="21" fill={fill('green')} />
      <Sh d="M15 40 a21 21 0 0 0 34 -4 a24 24 0 0 1 -34 4 Z" op={0.16} />
      <Hi cx={24} cy={21} rx={8} ry={3.6} op={0.55} />
    </g>
  ),
  oo_circle_yellow: (fill) => (
    <g>
      <circle cx="32" cy="32" r="21" fill={fill('yellow')} />
      <Sh d="M15 40 a21 21 0 0 0 34 -4 a24 24 0 0 1 -34 4 Z" op={0.14} />
      <Hi cx={24} cy={21} rx={8} ry={3.6} op={0.55} />
    </g>
  ),
  oo_page: (fill) => (
    <g>
      <rect x="18" y="9" width="28" height="46" rx="3" fill={fill('cream')} />
      <path d="M24 20 L40 20 M24 27 L40 27 M24 34 L40 34 M24 41 L35 41" stroke="#94A3B8" strokeWidth="2.4" />
      <Hi cx={26} cy={14} rx={6} ry={2} op={0.5} />
    </g>
  ),
  oo_page_curl: (fill) => (
    <g>
      <path d="M18 9 L38 9 L46 17 L46 55 L18 55 Z" fill={fill('cream')} strokeLinejoin="round" />
      <polygon points="38,9 46,17 38,17" fill={fill('silver')} strokeLinejoin="round" />
      <path d="M24 26 L40 26 M24 33 L40 33 M24 40 L40 40 M24 47 L34 47" stroke="#94A3B8" strokeWidth="2.4" />
      <Hi cx={26} cy={14} rx={6} ry={2} op={0.45} />
    </g>
  ),
  oo_bell: bellPiece(false),
  oo_bell_off: bellPiece(true),
  oo_clock3: clockHands(44, 32, 32, 18),
  oo_clock4: clockHands(40, 44, 32, 18),
  oo_arrow_ne: arrowPiece(-45),
  oo_arrow_se: arrowPiece(45),
  oo_arrow_w: arrowPiece(180),
  oo_arrow_sw: arrowPiece(135),
  oo_square_black: (fill) => (
    <g>
      <rect x="13" y="13" width="38" height="38" rx="4" fill={fill('dark')} />
      <Hi cx={24} cy={21} rx={8} ry={3.2} op={0.4} />
    </g>
  ),
  oo_dot_small: (fill) => (
    <g>
      <rect x="22" y="22" width="20" height="20" rx="5" fill={fill('dark')} />
      <Hi cx={28} cy={27} rx={4} ry={1.9} op={0.45} />
    </g>
  ),

  /* ---------------- Crafts ---------------- */
  craft_nail: (fill) => (
    <g transform="rotate(38 32 32)">
      {/* Screw head with cross slot */}
      <rect x="24" y="6" width="16" height="10" rx="4" fill={fill('silver')} strokeWidth="2.2" />
      <path d="M28 11 L36 11 M32 8 L32 14" stroke={ART_O} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {/* Shaft with thread ticks */}
      <rect x="28.5" y="16" width="7" height="30" fill="#CBD5E1" />
      <path d="M26 21 L38 21 M26 27 L38 27 M26 33 L38 33 M26 39 L38 39" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <line x1="31" y1="17" x2="31" y2="45" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.75" />
      {/* Tip */}
      <polygon points="28.5,46 35.5,46 32,57" fill="#94A3B8" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 16 a10 10 0 0 1 7 -5" fill="none" stroke="#FFFFFF" strokeWidth="2.6" opacity="0.5" strokeLinecap="round" />
    </g>
  ),
  craft_hand: (_fill) => (
    <g fill="#FFCF9E">
      <rect x="15" y="14" width="7.5" height="24" rx="3.7" transform="rotate(-7 19 26)" />
      <rect x="24" y="8" width="8" height="29" rx="4" transform="rotate(-2 28 22)" />
      <rect x="34" y="9" width="8" height="28" rx="4" transform="rotate(3 38 23)" />
      <rect x="44" y="15" width="7.5" height="23" rx="3.7" transform="rotate(9 48 26)" />
      <ellipse cx="13" cy="38" rx="6" ry="11" transform="rotate(-38 13 38)" />
      <path
        d="M16 30 C16 24 48 24 48 31 L48 48 C48 55 42 58 34 58 L24 58 C18 58 16 53 16 46 Z"
        strokeLinejoin="round"
      />
      <path d="M24 42 Q32 47 41 42 M26 50 Q33 54 40 50" fill="none" stroke="#B45309" strokeWidth="2" opacity="0.75" />
      <Hi cx={26} cy={16} rx={2.4} ry={7} rot={-4} op={0.55} />
    </g>
  ),
  craft_wood: (fill) => (
    <g>
      <circle cx="32" cy="32" r="24" fill={fill('wood')} />
      <circle cx="32" cy="32" r="24" fill="none" stroke={fill('brown')} strokeWidth="5" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#92400E" strokeWidth="2" opacity="0.75" />
      <circle cx="32" cy="32" r="11" fill="none" stroke="#92400E" strokeWidth="2" opacity="0.75" />
      <circle cx="32" cy="32" r="5.5" fill="none" stroke="#92400E" strokeWidth="2" opacity="0.8" />
      <circle cx="32" cy="32" r="1.8" fill="#92400E" stroke="none" />
      <path d="M32 32 L47 20 M32 32 L22 45" stroke="#92400E" strokeWidth="2" opacity="0.65" />
      <path d="M13 23 a24 24 0 0 1 10 -11" fill="none" stroke="#78350F" strokeWidth="2.4" opacity="0.7" />
      <Hi cx={22} cy={20} rx={6} ry={3} op={0.4} />
    </g>
  ),

  /* ---------------- PE ---------------- */
  pe_runner: (fill) => (
    <g>
      <path d="M6 22 L18 22 M8 30 L18 30" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M28 36 L18 44 L11 54" fill="none" stroke="#FFCF9E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29 36 L44 39 L51 51" fill="none" stroke="#FFCF9E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="8,50 17,53 15,58 6,56" fill={fill('red')} strokeLinejoin="round" />
      <polygon points="47,48 57,51 56,56 45,54" fill={fill('red')} strokeLinejoin="round" />
      <path d="M38 24 L31 34 L24 31" fill="none" stroke="#FFCF9E" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M39 23 L49 31 L43 39" fill="none" stroke="#FFCF9E" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="26,35 39,20 47,25 35,41" fill={fill('blue')} strokeLinejoin="round" />
      <path d="M39 23 L44 28" stroke={fill('blue')} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M38 24 L34 30" stroke={fill('blue')} strokeWidth="6.5" strokeLinecap="round" />
      <polygon points="24,36 38,40 34,47 22,43" fill={fill('dark')} strokeLinejoin="round" />
      <circle cx="46" cy="15" r="8" fill="#FFCF9E" />
      <path d="M38.5 13 a8 8 0 0 1 15 -3 a8.5 8.5 0 0 0 -15 3 Z" fill={fill('brown')} strokeWidth="1.8" />
      <circle cx="49" cy="16" r="1.5" fill={ART_O} stroke="none" />
      <path d="M49 20 Q52 21 53 19" fill="none" strokeWidth="1.8" />
      <Hi cx={43} cy={11} rx={3} ry={1.6} op={0.5} />
    </g>
  ),
  pe_flag: (fill) => (
    <g>
      <line x1="15" y1="8" x2="15" y2="56" stroke={fill('silver')} strokeWidth="4" />
      <circle cx="15" cy="8" r="3.4" fill={fill('gold')} />
      <path d="M15 10 Q28 5 38 11 Q48 17 58 12 L58 34 Q48 39 38 33 Q27 27 15 32 Z" fill="#FFFFFF" strokeLinejoin="round" />
      <g fill={fill('dark')} stroke="none">
        <path d="M15 10 L23 8 L23 17 L15 19 Z" />
        <path d="M29 9 L37 13 L37 22 L29 18 Z" />
        <path d="M44 15 L52 13 L52 22 L44 24 Z" />
        <path d="M19 22 L27 20 L27 28 L19 30 Z" />
        <path d="M34 24 L42 28 L42 36 L34 31 Z" />
        <path d="M49 25 L57 23 L57 31 L49 33 Z" />
        <path d="M15 23 L19 22 L19 30 L15 32 Z" />
      </g>
      <path d="M9 56 L21 56" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  pe_startblock: (fill) => (
    <g>
      <path d="M8 52 L56 52" strokeWidth="3.4" stroke="#475569" />
      <rect x="14" y="47" width="34" height="5" rx="2" fill={fill('silver')} strokeWidth="2" />
      <polygon points="24,47 34,24 44,28 36,47" fill={fill('red')} strokeLinejoin="round" />
      <path d="M29 38 L42 42 M32 30 L43 33" stroke="#7F1D1D" strokeWidth="2.4" opacity="0.8" />
      <polygon points="24,47 34,24 38,26 30,47" fill="#FCA5A5" stroke="none" opacity="0.55" />
      <path d="M18 47 L14 52 M44 47 L48 52" strokeWidth="3" />
      <Hi cx={31} cy={29} rx={3} ry={6} rot={-14} op={0.5} />
    </g>
  ),
  sweat_drop: (fill) => (
    <g>
      <path d="M30 10 C30 10 16 28 16 38 a14 13 0 0 0 28 0 C44 28 30 10 30 10 Z" fill={fill('sky')} strokeLinejoin="round" />
      <path d="M50 26 C50 26 42 36 42 41 a8 7.5 0 0 0 16 0 C58 36 50 26 50 26 Z" fill={fill('sky')} strokeWidth="2" />
      <Hi cx={24} cy={36} rx={3.4} ry={6.4} rot={15} op={0.65} />
      <circle cx="47" cy="40" r="1.8" fill="#FFFFFF" opacity="0.8" stroke="none" />
    </g>
  ),

  /* ---------------- UI glyphs ---------------- */
  flame: (fill) => (
    <g>
      <path
        d="M32 7 C36 16 46 22 46 35 a14 14 0 0 1 -28 0 C18 24 26 20 27 13 C30 18 32 19 33 22 C33 16 32 11 32 7 Z"
        fill={fill('red')}
        strokeLinejoin="round"
      />
      <path
        d="M32 24 C35 29 40 32 40 39 a8 8 0 0 1 -16 0 C24 32 29 29 32 24 Z"
        fill={fill('orange')}
        strokeWidth="1.8"
      />
      <path d="M32 36 C34 39 36 40 36 43 a4 4 0 0 1 -8 0 C28 40 30 38 32 36 Z" fill={fill('yellow')} stroke="none" />
      <Hi cx={25} cy={30} rx={2.6} ry={6} rot={14} op={0.55} />
    </g>
  ),
  bolt_icon: (fill) => (
    <g>
      <circle cx="32" cy="32" r="24" fill={fill('gold')} />
      <Bolt x={32} y={32} s={1.15} color="#FDE047" />
      <Hi cx={23} cy={19} rx={7} ry={3} op={0.5} />
    </g>
  ),
  shield_icon: (fill) => (
    <g>
      <path d="M32 8 L52 14 L52 31 C52 45 43 53 32 57 C21 53 12 45 12 31 L12 14 Z" fill={fill('blue')} strokeLinejoin="round" />
      <path d="M32 14 L46 18.5 L46 31 C46 41 40 47 32 50.5 C24 47 18 41 18 31 L18 18.5 Z" fill={fill('sky')} strokeWidth="1.8" />
      <polygon points={starPoints(32, 32, 10, 4.4)} fill={fill('gold')} strokeWidth="1.7" strokeLinejoin="round" />
      <Hi cx={22} cy={18} rx={6} ry={3} op={0.5} />
    </g>
  ),
  check_badge: (fill) => (
    <g>
      <polygon points={gearPoints(32, 32, 24, 20)} fill={fill('gold')} strokeLinejoin="round" />
      <circle cx="32" cy="32" r="16" fill={fill('green')} strokeWidth="2" />
      <path d="M24 33 L30 39 L41 25" fill="none" stroke="#FFFFFF" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      <Hi cx={24} cy={22} rx={5} ry={2.4} op={0.5} />
    </g>
  ),
  cross_badge: (fill) => (
    <g>
      <polygon points={gearPoints(32, 32, 24, 20)} fill={fill('gold')} strokeLinejoin="round" />
      <circle cx="32" cy="32" r="16" fill={fill('red')} strokeWidth="2" />
      <path d="M26 26 L38 38 M38 26 L26 38" stroke="#FFFFFF" strokeWidth="4.6" strokeLinecap="round" />
      <Hi cx={24} cy={22} rx={5} ry={2.4} op={0.5} />
    </g>
  ),
  lock_icon: lockPiece(false, 'teal'),
  target_icon: (fill) => (
    <g>
      <circle cx="30" cy="34" r="22" fill={fill('cream')} />
      <circle cx="30" cy="34" r="16" fill={fill('red')} />
      <circle cx="30" cy="34" r="10" fill={fill('cream')} strokeWidth="1.8" />
      <circle cx="30" cy="34" r="4.4" fill={fill('red')} strokeWidth="1.6" />
      <path d="M30 34 L52 12" stroke={fill('wood')} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M52 12 L46 12 L52 18 Z" fill={fill('red')} strokeLinejoin="round" />
      <path d="M52 12 L58 6 M52 12 L58 18" strokeWidth="2.4" />
      <Hi cx={23} cy={24} rx={5} ry={2.4} op={0.5} />
    </g>
  ),
  eye_icon: (fill) => (
    <g>
      <path d="M7 32 C16 18 26 13 32 13 C38 13 48 18 57 32 C48 46 38 51 32 51 C26 51 16 46 7 32 Z" fill="#FFFFFF" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="10" fill={fill('blue')} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="4.6" fill={ART_O} stroke="none" />
      <circle cx="28.5" cy="28" r="2.4" fill="#FFFFFF" stroke="none" />
      <circle cx="36" cy="36" r="1.3" fill="#FFFFFF" opacity="0.85" stroke="none" />
      <path d="M18 16 L15 11 M32 13 L32 8 M46 16 L49 11" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  ),
  lunch_tray: (fill) => (
    <g>
      {/* Wide cafeteria tray */}
      <polygon points="8,42 56,42 60,53 4,53" fill={fill('blue')} strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="8,42 56,42 57.5,46 6.5,46" fill="#FFFFFF" opacity="0.4" stroke="none" />
      {/* Plate with peas + meatballs, left */}
      <ellipse cx="22" cy="38" rx="12" ry="7" fill="#FFFFFF" strokeWidth="2" />
      <ellipse cx="22" cy="37" rx="8" ry="4.4" fill="#FEF3C7" stroke="none" />
      <circle cx="18" cy="36" r="2.6" fill="#92400E" strokeWidth="1.2" />
      <circle cx="25" cy="38" r="2.6" fill="#B45309" strokeWidth="1.2" />
      <circle cx="21" cy="34" r="1.7" fill="#22C55E" stroke="none" />
      <circle cx="26" cy="35" r="1.7" fill="#16A34A" stroke="none" />
      {/* Milk cup, right */}
      <rect x="42" y="24" width="11" height="16" rx="2.5" fill="#FFFFFF" strokeWidth="2" />
      <path d="M42 29 L53 29" stroke="#38BDF8" strokeWidth="3" />
      <path d="M53 28 q6 2 0 8" fill="none" strokeWidth="2" />
      {/* Fork + knife */}
      <path d="M36 32 L34 42 M34.6 32 L33.4 37 M37.4 32 L36.6 37" stroke="#64748B" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      <path d="M39 31 L41 42" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
      {/* Apple behind plate */}
      <circle cx="13" cy="30" r="6" fill={fill('red')} strokeWidth="1.9" />
      <path d="M13 24 Q15 20 18 21" fill="none" stroke={fill('green')} strokeWidth="2.2" />
      <Hi cx={11} cy={28} rx={2.2} ry={1.4} op={0.6} />
    </g>
  ),
  tree_icon: (fill) => (
    <g>
      <path d="M28 55 L30 35 L34 35 L36 55 Z" fill={fill('brown')} />
      <circle cx="32" cy="25" r="17" fill={fill('green')} />
      <circle cx="17" cy="33" r="10" fill={fill('green')} />
      <circle cx="47" cy="33" r="10" fill={fill('green')} />
      <circle cx="25" cy="21" r="2" fill={fill('gold')} strokeWidth="1.2" />
      <circle cx="39" cy="28" r="2" fill={fill('gold')} strokeWidth="1.2" />
      <Hi cx={24} cy={17} rx={6} ry={3} op={0.5} />
    </g>
  ),
  scroll_icon: (fill) => (
    <g>
      <rect x="18" y="13" width="28" height="38" rx="3" fill={fill('cream')} />
      <rect x="14" y="9" width="36" height="9" rx="4.5" fill={fill('wood')} />
      <rect x="14" y="46" width="36" height="9" rx="4.5" fill={fill('wood')} />
      <ellipse cx="18" cy="13.5" rx="4" ry="4.5" fill={fill('cream')} strokeWidth="1.7" />
      <ellipse cx="18" cy="50.5" rx="4" ry="4.5" fill={fill('cream')} strokeWidth="1.7" />
      <path d="M24 26 L40 26 M24 33 L40 33 M24 40 L35 40" stroke="#94A3B8" strokeWidth="2.4" />
      <path d="M46 13 L46 50" stroke="#92400E" strokeWidth="1.8" opacity="0.6" />
      <Hi cx={29} cy={11.5} rx={7} ry={1.8} op={0.5} />
    </g>
  ),
  chat_icon: (fill) => (
    <g>
      <path
        d="M12 12 L52 12 a5 5 0 0 1 5 5 L57 38 a5 5 0 0 1 -5 5 L28 43 L16 53 L17 43 L12 43 a5 5 0 0 1 -5 -5 L7 17 a5 5 0 0 1 5 -5 Z"
        fill={fill('teal')}
        strokeLinejoin="round"
      />
      <circle cx="20" cy="28" r="3.4" fill="#FFFFFF" stroke="none" />
      <circle cx="32" cy="28" r="3.4" fill="#FFFFFF" stroke="none" />
      <circle cx="44" cy="28" r="3.4" fill="#FFFFFF" stroke="none" />
      <Hi cx={20} cy={16} rx={8} ry={2.4} op={0.5} />
    </g>
  ),
  handshake_icon: (fill) => (
    <g>
      <polygon points="6,22 22,28 20,40 7,36" fill={fill('blue')} strokeLinejoin="round" />
      <polygon points="58,22 42,28 44,40 57,36" fill={fill('teal')} strokeLinejoin="round" />
      <path d="M20 29 L34 32 L38 40 L32 48 L20 40 Z" fill="#FFCF9E" strokeLinejoin="round" />
      <path d="M44 29 L30 32 L28 42 L36 50 L44 43 Z" fill="#FFCF9E" strokeLinejoin="round" />
      <ellipse cx="32" cy="41" rx="10" ry="8" fill="#FFCF9E" strokeLinejoin="round" />
      <path d="M25 38 Q32 42 39 38 M26 44 Q32 48 38 44 M29 49 Q33 51 36 49" fill="none" stroke="#B45309" strokeWidth="2" />
      <path d="M22 32 L30 35 M42 32 L34 35" stroke="#B45309" strokeWidth="2" opacity="0.75" />
      <Hi cx={27} cy={36} rx={4} ry={5} rot={-18} op={0.45} />
    </g>
  ),
  season_autumn: (fill) => (
    <g>
      <polygon
        points="32,8 36,19 47,13 42,24 54,22 45,30 55,34 44,38 48,49 37,42 35,54 30,43 20,50 23,39 11,41 19,33 9,28 21,27 15,17 26,22"
        fill={fill('orange')}
        strokeLinejoin="round"
      />
      <path d="M32 22 L32 48 M32 32 L24 27 M32 32 L41 27 M32 42 L25 38 M32 42 L40 38" stroke="#9A3412" strokeWidth="2" opacity="0.85" />
      <path d="M32 48 L28 56" stroke={fill('brown')} strokeWidth="3.6" strokeLinecap="round" />
      <Hi cx={26} cy={22} rx={5} ry={9} rot={-18} op={0.35} />
    </g>
  ),
  season_spring: (fill) => (
    <g>
      <path d="M32 44 L32 56" stroke={fill('green')} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M32 50 C24 48 17 51 15 56 C21 58 29 56 32 50 Z" fill={fill('green')} strokeWidth="1.8" />
      {blossom(fill, 'pink', 'gold', 32, 28, 10, 8, 11)}
      <Spark x={50} y={14} s={4.5} color="#F472B6" />
      <Spark x={13} y={18} s={4} color="#F9A8D4" />
    </g>
  ),
  sun_icon: (fill) => (
    <g>
      {sunRays(fill, 32, 32, 16, 24)}
      <circle cx="32" cy="32" r="15" fill={fill('yellow')} />
      <Sh d="M32 47 a15 15 0 0 0 12 -6 a17 17 0 0 1 -12 6 Z" op={0.14} />
      <Hi cx={26} cy={24} rx={5.4} ry={2.8} op={0.55} />
    </g>
  ),
  map_icon: (fill) => (
    <g>
      <path d="M10 16 L24 10 L40 16 L54 10 L54 48 L40 54 L24 48 L10 54 Z" fill={fill('cream')} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M24 10 L24 48 M40 16 L40 54" strokeWidth="1.7" fill="none" opacity="0.65" />
      <path d="M14 44 Q24 36 32 40 Q42 45 50 38" fill="none" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" strokeLinecap="round" />
      <circle cx="32" cy="40" r="3.4" fill="#DC2626" strokeWidth="1.8" />
      <path d="M48 14 l2.5 5 5.5.8 -4 3.9.9 5.5 -4.9 -2.6 -4.9 2.6.9 -5.5 -4 -3.9 5.5 -.8 Z" fill="#FACC15" strokeWidth="1.5" strokeLinejoin="round" />
      <Hi cx={20} cy={20} rx={6} ry={3} op={0.5} />
    </g>
  ),
  compass_icon: (fill) => (
    <g>
      <circle cx="32" cy="32" r="21" fill={fill('cream')} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="16.5" fill="none" strokeWidth="1.2" opacity="0.55" />
      <polygon points="32,15 37,32 32,49 27,32" fill="#DC2626" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="32,49 27,32 32,38 37,32" fill="#2563EB" strokeWidth="1.5" strokeLinejoin="round" opacity="0.9" />
      <circle cx="32" cy="32" r="3" fill="#334155" strokeWidth="1.4" />
      <path d="M32 11 L32 14 M32 50 L32 53 M11 32 L14 32 M50 32 L53 32" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  dice_icon: (_fill) => (
    <g>
      <rect x="12" y="12" width="40" height="40" rx="10" fill="#FFFFFF" strokeWidth="2.6" />
      <rect x="12" y="12" width="40" height="14" rx="7" fill="#FFFFFF" opacity="0.65" stroke="none" />
      <g fill="#DC2626" stroke="none">
        <circle cx="23" cy="23" r="4.4" />
        <circle cx="41" cy="23" r="4.4" />
        <circle cx="32" cy="32" r="4.4" />
        <circle cx="23" cy="41" r="4.4" />
        <circle cx="41" cy="41" r="4.4" />
      </g>
      <Hi cx={23} cy={18} rx={7} ry={3.4} op={0.5} />
      <Sh d="M12 42 a10 10 0 0 0 10 10 h20 a10 10 0 0 0 10 -10 Z" op={0.07} />
      <Spark x={52} y={12} s={4.5} color="#F59E0B" />
    </g>
  ),
  refresh_icon: (fill) => (
    <g fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 26 A19 19 0 1 0 53 38" stroke="#2563EB" />
      <path d="M53 14 L53 27 L41 25" fill={fill('blue')} strokeWidth="2.4" />
      <path d="M32 24 L32 33 L39 37" stroke="#475569" strokeWidth="2.4" />
    </g>
  ),
  save_icon: (fill) => (
    <g>
      <rect x="13" y="12" width="38" height="40" rx="5" fill={fill('blue')} strokeWidth="2.4" />
      <rect x="21" y="12" width="22" height="13" rx="2" fill="#E2E8F0" strokeWidth="1.8" />
      <rect x="18" y="32" width="28" height="20" rx="2" fill="#FFFFFF" strokeWidth="1.8" />
      <path d="M23 42 L41 42 M23 47 L35 47" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
      <Hi cx={22} cy={20} rx={6} ry={3} op={0.45} />
    </g>
  ),
  moon_icon: (fill) => (
    <g>
      <path d="M42 10 A21 21 0 1 0 54 38 A16 16 0 1 1 42 10 Z" fill={fill('yellow')} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M46 16 l1.8 3.8 4.2.6 -3 3 .7 4.2 -3.7 -2 -3.8 2 .7 -4.2 -3 -3 4.2 -.6 Z" fill="#F59E0B" strokeWidth="1.5" strokeLinejoin="round" />
      <Hi cx={24} cy={20} rx={6} ry={3} op={0.4} />
    </g>
  ),
};
