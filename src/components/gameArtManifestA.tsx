import type { ArtPiece } from './gameArtCore';
import { ART_O, BookClosed, Bolt, Hi, OpenBook, Pencil, Sh, Spark, gearPoints, starPoints } from './gameArtCore';

/* Shared small builders (kept local so each manifest piece stays self-contained). */

const backpackPiece = (main: string, dark: string, accent: string): ArtPiece => () => (
  <g>
    <path d="M24 17 a8 7 0 0 1 16 0" fill="none" strokeWidth="3" />
    <rect x="15" y="16" width="34" height="38" rx="10" fill={main} />
    <path d="M15 26 h34" strokeWidth="2" opacity="0.55" />
    <rect x="15" y="16" width="13" height="38" rx="9" fill={dark} opacity="0.35" stroke="none" />
    <rect x="22" y="37" width="20" height="15" rx="5" fill={accent} />
    <path d="M22 43 h20 M32 37 v15" strokeWidth="1.7" opacity="0.7" />
    <rect x="25" y="20" width="14" height="9" rx="4" fill="#FFFFFF" opacity="0.9" strokeWidth="1.7" />
    <circle cx="32" cy="24.5" r="2" fill={ART_O} stroke="none" />
    <path d="M18 30 v14 M46 30 v14" strokeWidth="3" />
    <Hi cx={24} cy={24} rx={7} ry={3} op={0.4} />
    <Sh d="M38 54 h11 a10 10 0 0 0 -10 -10 h-1 Z" op={0.18} />
  </g>
);

const headphonesPiece = (main: string, pad: string, accent: string): ArtPiece => () => (
  <g>
    <path d="M14 38 a18 20 0 0 1 36 0" fill="none" strokeWidth="6" stroke={main} />
    <path d="M14 38 a18 20 0 0 1 36 0" fill="none" strokeWidth="1.8" opacity="0.5" />
    <rect x="8" y="34" width="13" height="22" rx="6" fill={pad} />
    <rect x="43" y="34" width="13" height="22" rx="6" fill={pad} />
    <rect x="12" y="39" width="5" height="12" rx="2.5" fill={accent} stroke="none" />
    <rect x="47" y="39" width="5" height="12" rx="2.5" fill={accent} stroke="none" />
    <path d="M49 56 q2 5 -4 5" fill="none" strokeWidth="2" />
    <circle cx="14.5" cy="45" r="2" fill="#FFFFFF" stroke="none" opacity="0.85" />
    <circle cx="49.5" cy="45" r="2" fill="#FFFFFF" stroke="none" opacity="0.85" />
    <Hi cx={28} cy={15} rx={9} ry={3} op={0.35} />
  </g>
);

const owlPiece = (body: string, belly: string, wing: string): ArtPiece => () => (
  <g>
    <path d="M18 16 l6 7 -7 3 Z" fill={body} />
    <path d="M46 16 l-6 7 7 3 Z" fill={body} />
    <ellipse cx="32" cy="34" rx="19" ry="22" fill={body} />
    <ellipse cx="32" cy="42" rx="11" ry="12" fill={belly} strokeWidth="1.8" />
    <path d="M21 36 q-5 6 -2 12 q4 1 6 -6 Z" fill={wing} strokeWidth="1.7" />
    <path d="M43 36 q5 6 2 12 q-4 1 -6 -6 Z" fill={wing} strokeWidth="1.7" />
    <circle cx="25" cy="29" r="6.5" fill="#FFFFFF" strokeWidth="1.7" />
    <circle cx="39" cy="29" r="6.5" fill="#FFFFFF" strokeWidth="1.7" />
    <circle cx="25.5" cy="30" r="2.8" fill={ART_O} stroke="none" />
    <circle cx="38.5" cy="30" r="2.8" fill={ART_O} stroke="none" />
    <polygon points="29,36 35,36 32,40" fill="#F59E0B" strokeWidth="1.5" />
    <path d="M24 52 l3 4 M32 54 l0 5 M40 52 l-3 4" strokeWidth="1.7" />
    <Hi cx={24} cy={21} rx={6} ry={2.5} op={0.35} />
  </g>
);

const sneakerPiece = (main: string, accent: string, sole: string): ArtPiece => () => (
  <g>
    <path d="M9 38 L9 50 a4 4 0 0 0 4 4 L52 54 a5 5 0 0 0 5 -5 v-2 a7 7 0 0 0 -4 -6 L38 31 a13 13 0 0 0 -8 -3 L22 28 a7 7 0 0 0 -7 7 Z" fill={main} />
    <path d="M9 46 L57 49 L57 51 a4 4 0 0 1 -4 4 L13 54 a4 4 0 0 1 -4 -4 Z" fill={sole} strokeWidth="1.9" />
    <path d="M25 28 L36 40 L30 43 L19 32 Z" fill={accent} strokeWidth="1.8" />
    <path d="M13 38 q10 4 22 2" fill="none" strokeWidth="2.4" stroke="#FFFFFF" opacity="0.9" />
    <path d="M24 33 l5 4 M28 30 l5 4 M32 28 l5 4" stroke="#FFFFFF" strokeWidth="1.8" />
    <rect x="9" y="38" width="7" height="10" rx="3" fill={accent} strokeWidth="1.7" />
    <circle cx="51" cy="50" r="1.6" fill="#FFFFFF" stroke="none" />
    <circle cx="42" cy="51" r="1.6" fill="#FFFFFF" stroke="none" />
    <Hi cx={20} cy={37} rx={6} ry={2.5} op={0.4} />
  </g>
);

const stopwatchPiece = (accent: string): ArtPiece => () => (
  <g>
    <rect x="27" y="7" width="10" height="7" rx="3" fill="#94A3B8" />
    <path d="M32 14 v5" strokeWidth="3" />
    <rect x="38" y="10" width="10" height="5" rx="2.5" fill={accent} transform="rotate(28 43 12)" />
    <circle cx="32" cy="35" r="21" fill={accent} />
    <circle cx="32" cy="35" r="15.5" fill="#FFFDF4" strokeWidth="2" />
    <path d="M32 35 L32 24 M32 35 L40 40" strokeWidth="2.2" />
    <circle cx="32" cy="35" r="2.4" fill={ART_O} stroke="none" />
    <path d="M26 24 v3 M38 24 v3 M32 20 v3 M21 32 h3 M40 32 h3" strokeWidth="1.7" />
    <Hi cx={24} cy={23} rx={7} ry={3} op={0.45} />
  </g>
);

const trumpetPiece: ArtPiece = (fill) => (
  <g>
    <polygon points="8,20 22,26 22,40 8,46 12,33" fill={fill('gold')} />
    <ellipse cx="12" cy="33" rx="4" ry="12" fill="#FDE68A" strokeWidth="1.8" />
    <rect x="21" y="29" width="24" height="8" fill={fill('gold')} strokeWidth="1.9" />
    <path d="M45 30 q9 0 9 3 q0 3 -9 3" fill="none" strokeWidth="2" />
    <rect x="28" y="24" width="6" height="10" rx="2" fill="#D97706" strokeWidth="1.6" />
    <rect x="36" y="24" width="6" height="10" rx="2" fill="#D97706" strokeWidth="1.6" />
    <circle cx="31" cy="23" r="3" fill="#FFF7E0" strokeWidth="1.5" />
    <circle cx="39" cy="23" r="3" fill="#FFF7E0" strokeWidth="1.5" />
    <path d="M54 28 h4 M54 33 h4 M54 38 h4" strokeWidth="1.6" />
    <circle cx="58" cy="22" r="2" fill="#F59E0B" stroke="none" />
    <Hi cx={17} cy={27} rx={4} ry={7} rot={78} op={0.5} />
  </g>
);

export const MANIFEST_A: Record<string, ArtPiece> = {
  app_logo: (fill) => (
    <g>
      <line x1="32" y1="6" x2="32" y2="16" strokeWidth="2.2" />
      <polygon points="32,6 42,9 32,12" fill="#EF4444" strokeWidth="1.7" />
      <polygon points="8,26 32,13 56,26" fill="#DC2626" />
      <polygon points="14,24 32,15 50,24 50,27 14,27" fill="#B91C1C" stroke="none" opacity="0.85" />
      <rect x="12" y="26" width="40" height="29" rx="3" fill={fill('cream')} />
      <rect x="12" y="26" width="40" height="6" fill="#E7C9A9" stroke="none" opacity="0.8" />
      <circle cx="32" cy="23" r="0" fill="none" stroke="none" />
      <circle cx="32" cy="34" r="6" fill="#FFFFFF" strokeWidth="1.9" />
      <path d="M32 34 L32 29 M32 34 L35 36" strokeWidth="1.7" />
      <rect x="17" y="36" width="8" height="9" rx="2" fill={fill('sky')} strokeWidth="1.8" />
      <rect x="39" y="36" width="8" height="9" rx="2" fill={fill('sky')} strokeWidth="1.8" />
      <path d="M16 37 h10 M21 36 v9 M38 37 h10 M43 36 v9" strokeWidth="1.2" opacity="0.65" />
      <rect x="28" y="43" width="8" height="12" rx="3" fill="#92400E" strokeWidth="1.9" />
      <circle cx="34" cy="49" r="1.2" fill="#FDE68A" stroke="none" />
      <path d="M12 55 h40" strokeWidth="2.6" />
      <Hi cx={20} cy={31} rx={7} ry={2.5} op={0.4} />
    </g>
  ),

  phase_alakoulu: backpackPiece('#3B82F6', '#1D4ED8', '#F59E0B'),

  phase_ylakoulu: headphonesPiece('#8B5CF6', '#312E81', '#F472B6'),

  ui_settings: (fill) => (
    <g>
      <polygon points={gearPoints(32, 32, 25, 19)} fill={fill('silver')} />
      <polygon points={gearPoints(32, 32, 21, 16.5)} fill="none" strokeWidth="1.5" opacity="0.45" />
      <circle cx="32" cy="32" r="8.5" fill="#FFFDF4" strokeWidth="2.2" />
      <circle cx="32" cy="32" r="3.2" fill={fill('gold')} strokeWidth="1.6" />
      <circle cx="20" cy="20" r="2" fill="#FFFFFF" stroke="none" opacity="0.8" />
      <Hi cx={24} cy={18} rx={7} ry={3} op={0.4} />
    </g>
  ),

  stat_credits: (fill) => (
    <g>
      <ellipse cx="24" cy="50" rx="16" ry="6" fill={fill('gold')} />
      <ellipse cx="38" cy="50" rx="16" ry="6" fill={fill('gold')} />
      <ellipse cx="31" cy="42" rx="17" ry="6.5" fill={fill('gold')} />
      <ellipse cx="31" cy="34" rx="17" ry="6.5" fill={fill('gold')} />
      <ellipse cx="31" cy="25" rx="18" ry="7" fill={fill('gold')} />
      <ellipse cx="31" cy="24" rx="12" ry="4.2" fill="#FDE68A" strokeWidth="1.6" />
      <polygon points={starPoints(31, 24, 4.5, 2)} fill="#D97706" strokeWidth="1" />
      <path d="M15 43 q16 5 32 0 M15 51 q16 5 32 0" fill="none" strokeWidth="1.5" opacity="0.55" />
      <Hi cx={20} cy={22} rx={8} ry={2.5} op={0.55} />
      <Spark x={52} y={16} s={6} color="#FACC15" />
      <Spark x={11} y={30} s={5} color="#F472B6" />
    </g>
  ),

  stat_teacher_rep: () => (
    <g>
      <path d="M10 56 a16 13 0 0 1 22 -10 a16 13 0 0 1 22 10 Z" fill="#0F766E" />
      <path d="M26 46 l6 8 6 -8" fill="#FFFFFF" strokeWidth="1.8" />
      <circle cx="32" cy="30" r="18" fill="#FCD7B0" />
      <circle cx="32" cy="12" r="7" fill="#92400E" />
      <path d="M14 28 a18 16 0 0 1 36 0 l-2 -6 a16 12 0 0 0 -32 0 Z" fill="#B45309" strokeWidth="1.8" />
      <circle cx="21" cy="32" r="6.5" fill="none" strokeWidth="1.9" />
      <circle cx="43" cy="32" r="6.5" fill="none" strokeWidth="1.9" />
      <path d="M27.5 32 h9" strokeWidth="1.9" />
      <circle cx="21" cy="33" r="2" fill={ART_O} stroke="none" />
      <circle cx="43" cy="33" r="2" fill={ART_O} stroke="none" />
      <path d="M32 35 l-2 5 h4" fill="none" strokeWidth="1.7" />
      <path d="M25 44 q7 6 14 0" fill="none" strokeWidth="2" />
      <circle cx="18" cy="40" r="3" fill="#F9A8D4" stroke="none" opacity="0.85" />
      <circle cx="46" cy="40" r="3" fill="#F9A8D4" stroke="none" opacity="0.85" />
      <Hi cx={23} cy={24} rx={6} ry={3} op={0.35} />
    </g>
  ),

  stat_class_rep: () => (
    <g>
      <path d="M12 56 a14 11 0 0 1 20 -9 a14 11 0 0 1 20 9 Z" fill="#F59E0B" />
      <circle cx="32" cy="31" r="18" fill="#FCD7B0" />
      <path d="M14 26 a18 15 0 0 1 36 0 l3 5 q-10 -7 -21 -7 q-11 0 -21 7 Z" fill="#1E293B" strokeWidth="1.8" />
      <rect x="15" y="29" width="14" height="9" rx="4" fill="#111827" strokeWidth="1.7" />
      <rect x="35" y="29" width="14" height="9" rx="4" fill="#111827" strokeWidth="1.7" />
      <path d="M29 32 h6" strokeWidth="2" />
      <path d="M18 32 l8 1 M38 33 l8 -1" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.75" />
      <path d="M39 45 q6 3 9 -2" fill="none" strokeWidth="2.1" />
      <circle cx="19" cy="41" r="3" fill="#F9A8D4" stroke="none" opacity="0.8" />
      <Hi cx={23} cy={22} rx={6} ry={3} op={0.35} />
      <Spark x={53} y={16} s={5} color="#FACC15" />
    </g>
  ),

  stat_behavior: () => (
    <g>
      <rect x="15" y="9" width="34" height="47" rx="5" fill="#B45309" />
      <rect x="19" y="14" width="26" height="38" rx="3" fill="#FFFDF4" strokeWidth="1.8" />
      <rect x="26" y="7" width="12" height="8" rx="3" fill="#94A3B8" strokeWidth="1.8" />
      <circle cx="32" cy="11" r="1.8" fill="#FFFFFF" stroke="none" />
      <path d="M23 24 l3 3 5 -6 M23 34 l3 3 5 -6 M23 44 l3 3 5 -6" fill="none" stroke="#16A34A" strokeWidth="2" />
      <path d="M34 24 h7 M34 34 h7 M34 44 h6" strokeWidth="1.8" opacity="0.65" />
      <path d="M22 19 h20" strokeWidth="1.6" stroke="#EF4444" opacity="0.7" />
      <Hi cx={24} cy={18} rx={6} ry={2.5} op={0.35} />
    </g>
  ),

  sticker_star: (fill) => (
    <g>
      <polygon points={starPoints(32, 32, 27, 12.5)} fill="#FFFFFF" strokeWidth="2.4" />
      <polygon points={starPoints(32, 32, 23, 10.5)} fill={fill('gold')} strokeWidth="1.9" />
      <circle cx="27" cy="30" r="2.4" fill={ART_O} stroke="none" />
      <circle cx="37" cy="30" r="2.4" fill={ART_O} stroke="none" />
      <path d="M27 37 q5 5 10 0" fill="none" strokeWidth="2" />
      <circle cx="22" cy="35" r="2.5" fill="#F9A8D4" stroke="none" opacity="0.9" />
      <circle cx="42" cy="35" r="2.5" fill="#F9A8D4" stroke="none" opacity="0.9" />
      <Hi cx={26} cy={20} rx={6} ry={3} op={0.45} />
    </g>
  ),

  sticker_smile: () => (
    <g>
      <circle cx="32" cy="32" r="26" fill="#FFFFFF" strokeWidth="2.4" />
      <circle cx="32" cy="32" r="22" fill="#FACC15" strokeWidth="1.9" />
      <circle cx="24" cy="27" r="3" fill={ART_O} stroke="none" />
      <circle cx="40" cy="27" r="3" fill={ART_O} stroke="none" />
      <path d="M21 36 q11 11 22 0" fill="none" strokeWidth="2.4" />
      <path d="M24 36 q8 7 16 0 q-2 8 -8 8 q-6 0 -8 -8 Z" fill="#92400E" strokeWidth="1.5" />
      <circle cx="18" cy="36" r="3.5" fill="#F9A8D4" stroke="none" opacity="0.85" />
      <circle cx="46" cy="36" r="3.5" fill="#F9A8D4" stroke="none" opacity="0.85" />
      <Hi cx={22} cy={19} rx={7} ry={3} op={0.5} />
    </g>
  ),

  sticker_owl: owlPiece('#0F766E', '#CCFBF1', '#115E59'),

  sticker_warning: () => (
    <g>
      <path d="M14 32 a10 10 0 0 1 3 -19 a11 11 0 0 1 20 3 a9 9 0 0 1 9 9 a8 8 0 0 1 -6 7 Z" fill="#CBD5E1" />
      <path d="M18 27 a9 8 0 0 1 8 -12" fill="none" stroke="#FFFFFF" strokeWidth="2.4" opacity="0.8" />
      <path d="M18 40 l-3 7 M28 42 l-3 7 M38 42 l-3 7 M48 40 l-3 7" stroke="#38BDF8" strokeWidth="3" />
      <Bolt x={32} y={44} s={0.85} color="#FACC15" />
      <Sh d="M14 32 a10 10 0 0 1 3 -19 a11 11 0 0 1 20 3 Z" op={0.12} />
    </g>
  ),

  subject_math_t1: (fill) => (
    <g>
      <circle cx="20" cy="38" r="13" fill="#DC2626" />
      <circle cx="33" cy="27" r="15" fill={fill('red')} />
      <circle cx="46" cy="40" r="12" fill="#B91C1C" />
      <path d="M33 13 q1 -6 6 -8 M20 26 q-1 -5 4 -7 M46 29 q0 -5 5 -6" fill="none" strokeWidth="2.2" />
      <path d="M39 10 q8 -4 11 2 q-7 4 -11 -2 Z" fill="#22C55E" strokeWidth="1.7" />
      <path d="M24 20 q8 -3 10 1 q-8 3 -10 -1 Z" fill="#4ADE80" strokeWidth="1.5" />
      <path d="M50 34 q7 -3 9 1 q-7 3 -9 -1 Z" fill="#22C55E" strokeWidth="1.5" />
      <Hi cx={28} cy={22} rx={6} ry={3} op={0.55} />
      <Hi cx={16} cy={33} rx={4} ry={2.5} op={0.5} />
      <path d="M25 45 q8 4 16 0" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.6" />
    </g>
  ),

  subject_math_t2: () => (
    <g>
      <g transform="rotate(-18 28 30)">
        <rect x="8" y="22" width="42" height="11" rx="3" fill="#FDE68A" />
        <path d="M14 22 v6 M20 22 v4 M26 22 v6 M32 22 v4 M38 22 v6 M44 22 v4" strokeWidth="1.6" />
        <path d="M10 28 h38" strokeWidth="1.3" opacity="0.55" />
      </g>
      <polygon points="34,14 54,48 26,48" fill="#7DD3FC" opacity="0.92" />
      <polygon points="38,27 47,43 32,43" fill="#FFFDF4" strokeWidth="1.7" />
      <Pencil x={22} y={49} rot={28} body="#EF4444" len={30} />
      <Hi cx={28} cy={26} rx={7} ry={2.5} op={0.4} />
    </g>
  ),

  subject_math_t3: () => (
    <g>
      <rect x="10" y="12" width="44" height="40" rx="6" fill="#F59E0B" />
      <rect x="15" y="17" width="34" height="30" rx="3" fill="#FFFBEB" strokeWidth="1.9" />
      <path d="M18 24 h28 M18 32 h28 M18 40 h28" stroke="#92400E" strokeWidth="2" />
      <circle cx="23" cy="24" r="4.5" fill="#EF4444" strokeWidth="1.6" />
      <circle cx="31" cy="24" r="4.5" fill="#3B82F6" strokeWidth="1.6" />
      <circle cx="39" cy="24" r="4.5" fill="#22C55E" strokeWidth="1.6" />
      <circle cx="27" cy="32" r="4.5" fill="#F59E0B" strokeWidth="1.6" />
      <circle cx="35" cy="32" r="4.5" fill="#A855F7" strokeWidth="1.6" />
      <circle cx="43" cy="40" r="4.5" fill="#EC4899" strokeWidth="1.6" />
      <circle cx="24" cy="40" r="4.5" fill="#14B8A6" strokeWidth="1.6" />
      <path d="M14 52 h36" strokeWidth="3" />
      <Hi cx={22} cy={19} rx={8} ry={2.5} op={0.4} />
    </g>
  ),

  subject_language_t1: () => (
    <g>
      <g transform="rotate(-8 21 36)">
        <rect x="10" y="25" width="22" height="22" rx="4" fill="#EF4444" />
        <rect x="13" y="28" width="16" height="16" rx="3" fill="#FFFDF4" strokeWidth="1.6" />
        <text x="21" y="42" textAnchor="middle" fontSize="17" fontWeight="900" fill="#DC2626" stroke="none" fontFamily="Arial, sans-serif">A</text>
      </g>
      <g transform="rotate(7 42 30)">
        <rect x="31" y="18" width="22" height="22" rx="4" fill="#F59E0B" />
        <rect x="34" y="21" width="16" height="16" rx="3" fill="#FFFDF4" strokeWidth="1.6" />
        <text x="42" y="35" textAnchor="middle" fontSize="17" fontWeight="900" fill="#D97706" stroke="none" fontFamily="Arial, sans-serif">B</text>
      </g>
      <g transform="rotate(-5 38 48)">
        <rect x="27" y="37" width="22" height="20" rx="4" fill="#3B82F6" />
        <rect x="30" y="40" width="16" height="14" rx="3" fill="#FFFDF4" strokeWidth="1.6" />
        <text x="38" y="52" textAnchor="middle" fontSize="15" fontWeight="900" fill="#2563EB" stroke="none" fontFamily="Arial, sans-serif">C</text>
      </g>
      <Spark x={51} y={12} s={5} color="#F472B6" />
    </g>
  ),

  subject_language_t2: (fill) => (
    <g>
      <OpenBook cover={fill('teal')} />
      <Pencil x={42} y={44} rot={-32} body="#F59E0B" len={36} />
      <Spark x={13} y={15} s={5} color="#14B8A6" />
      <Hi cx={22} cy={22} rx={8} ry={3} op={0.3} />
    </g>
  ),

  subject_language_t3: (fill) => (
    <g>
      <BookClosed cover={fill('red')} dark="#991B1B" ribbon="#FACC15" />
      <g transform="translate(0 4)">
        <circle cx="24" cy="37" r="7" fill="#E0F2FE" fillOpacity="0.55" strokeWidth="2" />
        <circle cx="43" cy="37" r="7" fill="#E0F2FE" fillOpacity="0.55" strokeWidth="2" />
        <path d="M31 37 h5 M17 35 q-4 -2 -6 1 M50 35 q4 -2 6 1" fill="none" strokeWidth="2" />
      </g>
      <Spark x={52} y={13} s={5} color="#EF4444" />
    </g>
  ),

  subject_english_t2: () => (
    <g>
      <clipPath id="manifestA-uk">
        <rect x="8" y="16" width="48" height="32" rx="6" />
      </clipPath>
      <g clipPath="url(#manifestA-uk)">
        <rect x="8" y="16" width="48" height="32" fill="#1D4ED8" stroke="none" />
        <path d="M8 16 L56 48 M56 16 L8 48" stroke="#FFFFFF" strokeWidth="9" fill="none" />
        <path d="M8 16 L56 48 M56 16 L8 48" stroke="#DC2626" strokeWidth="3" fill="none" />
        <path d="M32 16 V48 M8 32 H56" stroke="#FFFFFF" strokeWidth="11" fill="none" />
        <path d="M32 16 V48 M8 32 H56" stroke="#DC2626" strokeWidth="6" fill="none" />
      </g>
      <rect x="8" y="16" width="48" height="32" rx="6" fill="none" strokeWidth="2.4" />
      <Spark x={53} y={11} s={5} color="#FACC15" />
    </g>
  ),

  subject_crafts_t2: () => (
    <g>
      <rect x="9" y="44" width="46" height="10" rx="3" fill="#D6A15C" />
      <path d="M14 49 h36 M18 44 v10 M28 44 v10 M38 44 v10" stroke="#92400E" strokeWidth="1.4" opacity="0.6" />
      <g transform="rotate(-28 32 26)">
        <rect x="28" y="22" width="8" height="30" rx="3" fill="#92400E" />
        <rect x="18" y="10" width="28" height="14" rx="4" fill="#94A3B8" />
        <path d="M18 17 L8 17 a4 4 0 0 0 -4 7 q10 2 14 -1 Z" fill="#CBD5E1" strokeWidth="1.8" />
      </g>
      <path d="M42 38 v8 M38 42 h8" strokeWidth="2.4" />
      <circle cx="42" cy="40" r="2" fill="#1E293B" stroke="none" />
      <Spark x={50} y={18} s={6} color="#F59E0B" />
      <Spark x={15} y={20} s={5} color="#FACC15" />
    </g>
  ),

  subject_pe_t1: sneakerPiece('#EF4444', '#2563EB', '#F8FAFC'),

  subject_pe_t2: () => (
    <g>
      <circle cx="32" cy="32" r="24" fill="#FFFDF4" />
      <path d="M14 22 a24 24 0 0 1 20 -11 q-3 10 -12 12 q-8 2 -8 -1 Z" fill="#3B82F6" strokeWidth="1.8" />
      <path d="M42 50 a24 24 0 0 1 -19 -8 q8 -6 15 -2 q6 4 4 10 Z" fill="#F59E0B" strokeWidth="1.8" />
      <path d="M50 24 a24 24 0 0 1 -2 20 q-9 -4 -8 -12 q1 -8 10 -8 Z" fill="#EF4444" strokeWidth="1.8" />
      <path d="M18 40 q10 6 22 2 M24 16 q4 12 0 24" fill="none" strokeWidth="1.7" opacity="0.6" />
      <Hi cx={22} cy={19} rx={8} ry={3.5} op={0.5} />
    </g>
  ),

  subject_pe_t3: stopwatchPiece('#EF4444'),

  subject_memory_t1: () => (
    <g>
      <path d="M18 14 a18 16 0 1 0 19 26 a7 6 0 0 1 -8 7 a16 14 0 0 1 -11 -33 Z" fill="#FDE68A" />
      <circle cx="23" cy="26" r="4.5" fill="#EF4444" strokeWidth="1.6" />
      <circle cx="34" cy="20" r="4.5" fill="#3B82F6" strokeWidth="1.6" />
      <circle cx="42" cy="30" r="4.5" fill="#22C55E" strokeWidth="1.6" />
      <circle cx="33" cy="38" r="4.5" fill="#A855F7" strokeWidth="1.6" />
      <circle cx="22" cy="38" r="4" fill="#F59E0B" strokeWidth="1.6" />
      <ellipse cx="28" cy="28" rx="3" ry="2" fill="#FFFFFF" opacity="0.7" stroke="none" />
      <g transform="rotate(38 45 24)">
        <rect x="42" y="10" width="5" height="26" rx="2" fill="#92400E" strokeWidth="1.5" />
        <polygon points="42,10 47,10 44.5,3" fill="#FDE68A" strokeWidth="1.4" />
      </g>
      <g transform="rotate(58 50 30)">
        <rect x="48" y="18" width="5" height="24" rx="2" fill="#2563EB" strokeWidth="1.5" />
        <polygon points="48,18 53,18 50.5,11" fill="#F9A8D4" strokeWidth="1.4" />
      </g>
      <Spark x={13} y={12} s={5} color="#F472B6" />
    </g>
  ),

  subject_memory_t2: () => (
    <g>
      <ellipse cx="32" cy="34" rx="26" ry="9" fill="none" stroke="#F59E0B" strokeWidth="5" transform="rotate(-16 32 34)" />
      <circle cx="32" cy="32" r="16" fill="#14B8A6" />
      <path d="M20 24 a16 16 0 0 1 12 -7 q-2 6 -8 7 q-4 1 -4 0 Z" fill="#5EEAD4" stroke="none" opacity="0.85" />
      <path d="M38 42 a16 16 0 0 1 -12 3 q3 -5 9 -5 q3 0 3 2 Z" fill="#0F766E" stroke="none" opacity="0.7" />
      <ellipse cx="32" cy="34" rx="26" ry="9" fill="none" strokeWidth="1.8" transform="rotate(-16 32 34)" opacity="0.65" />
      <circle cx="28" cy="30" r="2.5" fill="#FFFFFF" stroke="none" opacity="0.8" />
      <Spark x={52} y={13} s={6} color="#FACC15" />
      <Spark x={11} y={20} s={5} color="#F472B6" />
      <circle cx="50" cy="48" r="2" fill="#FFFFFF" stroke="none" />
      <circle cx="14" cy="50" r="2" fill="#FFFFFF" stroke="none" />
    </g>
  ),

  subject_memory_t3: () => (
    <g>
      <ellipse cx="32" cy="32" rx="24" ry="10" fill="none" stroke="#38BDF8" strokeWidth="2.2" />
      <ellipse cx="32" cy="32" rx="24" ry="10" fill="none" stroke="#A855F7" strokeWidth="2.2" transform="rotate(60 32 32)" />
      <ellipse cx="32" cy="32" rx="24" ry="10" fill="none" stroke="#EC4899" strokeWidth="2.2" transform="rotate(120 32 32)" />
      <circle cx="32" cy="32" r="7" fill="#F472B6" />
      <circle cx="56" cy="32" r="3.5" fill="#38BDF8" />
      <circle cx="20" cy="50" r="3.5" fill="#A855F7" />
      <circle cx="44" cy="14" r="3.5" fill="#EC4899" />
      <Hi cx={29} cy={29} rx={3} ry={1.8} op={0.6} />
    </g>
  ),

  subject_bio_music_t3: () => (
    <g>
      <path d="M24 9 q16 12 0 23 q-16 11 0 23" fill="none" stroke="#22C55E" strokeWidth="3.2" />
      <path d="M40 9 q-16 12 0 23 q16 11 0 23" fill="none" stroke="#3B82F6" strokeWidth="3.2" />
      <path d="M26 15 h12 M24 24 h16 M26 33 h12 M24 42 h16 M26 51 h12" stroke="#F59E0B" strokeWidth="2.4" />
      <circle cx="24" cy="9" r="3.5" fill="#22C55E" />
      <circle cx="40" cy="9" r="3.5" fill="#3B82F6" />
      <circle cx="24" cy="55" r="3.5" fill="#22C55E" />
      <circle cx="40" cy="55" r="3.5" fill="#3B82F6" />
      <circle cx="32" cy="24" r="2.2" fill="#EF4444" stroke="none" />
      <circle cx="32" cy="42" r="2.2" fill="#A855F7" stroke="none" />
      <Spark x={52} y={14} s={5} color="#FACC15" />
    </g>
  ),

  subject_it_t3: () => (
    <g>
      <rect x="11" y="13" width="42" height="30" rx="5" fill="#1E3A5F" />
      <rect x="15" y="17" width="34" height="22" rx="3" fill="#0F172A" strokeWidth="1.7" />
      <path d="M22 23 l-6 5 6 5 M42 23 l6 5 -6 5" fill="none" stroke="#4ADE80" strokeWidth="2.4" />
      <path d="M34 22 l-4 12" stroke="#FACC15" strokeWidth="2.4" />
      <path d="M8 43 h48 l4 8 a3 3 0 0 1 -3 4 H7 a3 3 0 0 1 -3 -4 Z" fill="#94A3B8" />
      <rect x="26" y="46" width="12" height="3" rx="1.5" fill="#475569" stroke="none" />
      <circle cx="19" cy="20.5" r="1.4" fill="#EF4444" stroke="none" />
      <circle cx="24" cy="20.5" r="1.4" fill="#FACC15" stroke="none" />
      <Hi cx={21} cy={17} rx={7} ry={2} op={0.25} />
    </g>
  ),

  sort_bio_0: () => (
    <g>
      <circle cx="19" cy="22" r="9" fill="#22C55E" />
      <circle cx="45" cy="22" r="9" fill="#22C55E" />
      <circle cx="19" cy="22" r="5" fill="#FFFFFF" strokeWidth="1.6" />
      <circle cx="45" cy="22" r="5" fill="#FFFFFF" strokeWidth="1.6" />
      <circle cx="20" cy="23" r="2.4" fill={ART_O} stroke="none" />
      <circle cx="44" cy="23" r="2.4" fill={ART_O} stroke="none" />
      <ellipse cx="32" cy="38" rx="22" ry="17" fill="#4ADE80" />
      <ellipse cx="32" cy="43" rx="13" ry="9" fill="#BBF7D0" strokeWidth="1.7" opacity="0.95" />
      <path d="M22 38 q10 8 20 0" fill="none" strokeWidth="2.2" />
      <circle cx="17" cy="41" r="3.2" fill="#F9A8D4" stroke="none" opacity="0.9" />
      <circle cx="47" cy="41" r="3.2" fill="#F9A8D4" stroke="none" opacity="0.9" />
      <circle cx="28" cy="44" r="1.4" fill={ART_O} stroke="none" />
      <circle cx="36" cy="44" r="1.4" fill={ART_O} stroke="none" />
      <Hi cx={24} cy={31} rx={8} ry={3} op={0.4} />
    </g>
  ),

  sort_bio_1: owlPiece('#8B5CF6', '#EDE9FE', '#7C3AED'),

  sort_bio_2: () => (
    <g>
      <path d="M25 32 h14 l3 20 a4 4 0 0 1 -4 5 h-12 a4 4 0 0 1 -4 -5 Z" fill="#FFFBEB" />
      <path d="M8 34 a24 18 0 0 1 48 0 q-12 6 -24 6 q-12 0 -24 -6 Z" fill="#EF4444" />
      <circle cx="20" cy="24" r="3.5" fill="#FFFFFF" stroke="none" opacity="0.95" />
      <circle cx="35" cy="18" r="4" fill="#FFFFFF" stroke="none" opacity="0.95" />
      <circle cx="46" cy="27" r="3" fill="#FFFFFF" stroke="none" opacity="0.95" />
      <path d="M12 33 q20 7 40 0" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
      <path d="M28 44 v6 M36 44 v6" strokeWidth="1.6" opacity="0.6" />
      <Hi cx={20} cy={20} rx={7} ry={3} op={0.4} />
    </g>
  ),

  sort_bio_3: () => (
    <g>
      <rect x="25" y="14" width="14" height="28" rx="7" fill="#22C55E" />
      <path d="M25 24 q-10 0 -10 -8 q0 -6 6 -5 M39 20 q10 -1 10 7 q0 7 -10 6" fill="none" strokeWidth="7" stroke="#22C55E" />
      <path d="M25 24 q-10 0 -10 -8 q0 -6 6 -5 M39 20 q10 -1 10 7 q0 7 -10 6" fill="none" strokeWidth="1.7" opacity="0.55" />
      <path d="M29 20 v3 M35 24 v3 M28 30 v3 M36 34 v3 M20 20 v2 M45 24 v2" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.85" />
      <circle cx="32" cy="12" r="4" fill="#EC4899" strokeWidth="1.6" />
      <circle cx="32" cy="12" r="1.6" fill="#FDE68A" stroke="none" />
      <path d="M18 42 h28 l-3 13 a4 4 0 0 1 -4 3 H25 a4 4 0 0 1 -4 -3 Z" fill="#F97316" />
      <rect x="16" y="40" width="32" height="6" rx="3" fill="#EA580C" />
      <Hi cx={29} cy={20} rx={3} ry={8} rot={8} op={0.45} />
    </g>
  ),

  sort_bio_4: () => (
    <g>
      <ellipse cx="19" cy="26" rx="13" ry="10" fill="#A855F7" transform="rotate(-28 19 26)" />
      <ellipse cx="45" cy="26" rx="13" ry="10" fill="#EC4899" transform="rotate(28 45 26)" />
      <ellipse cx="20" cy="42" rx="11" ry="8" fill="#38BDF8" transform="rotate(24 20 42)" />
      <ellipse cx="44" cy="42" rx="11" ry="8" fill="#F59E0B" transform="rotate(-24 44 42)" />
      <circle cx="18" cy="25" r="3.5" fill="#FFFFFF" stroke="none" opacity="0.8" />
      <circle cx="46" cy="25" r="3.5" fill="#FFFFFF" stroke="none" opacity="0.8" />
      <ellipse cx="32" cy="35" rx="4.5" ry="15" fill="#312E81" strokeWidth="1.7" />
      <circle cx="32" cy="19" r="5" fill="#312E81" strokeWidth="1.7" />
      <path d="M29 15 q-5 -7 -10 -7 M35 15 q5 -7 10 -7" fill="none" strokeWidth="2" />
      <circle cx="17" cy="7" r="2.2" fill="#FACC15" strokeWidth="1.3" />
      <circle cx="47" cy="7" r="2.2" fill="#FACC15" strokeWidth="1.3" />
      <path d="M30 35 q2 3 4 0" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" />
    </g>
  ),

  sort_bio_5: () => (
    <g>
      <ellipse cx="20" cy="20" rx="10" ry="6" fill="#E0F2FE" strokeWidth="1.7" transform="rotate(-30 20 20)" />
      <ellipse cx="42" cy="18" rx="9" ry="5.5" fill="#E0F2FE" strokeWidth="1.6" transform="rotate(24 42 18)" />
      <ellipse cx="32" cy="38" rx="20" ry="16" fill="#FACC15" />
      <path d="M24 24 q2 14 0 28 M34 22 v32 M44 26 q-2 14 0 26" fill="none" stroke="#1E293B" strokeWidth="5" opacity="0.9" />
      <path d="M28 16 q-3 -6 -8 -7 M36 15 q3 -6 8 -7" fill="none" strokeWidth="2" />
      <circle cx="18" cy="9" r="2.2" fill="#F59E0B" strokeWidth="1.3" />
      <circle cx="46" cy="8" r="2.2" fill="#F59E0B" strokeWidth="1.3" />
      <circle cx="27" cy="36" r="2.2" fill={ART_O} stroke="none" />
      <circle cx="38" cy="36" r="2.2" fill={ART_O} stroke="none" />
      <path d="M28 43 q4 4 9 0" fill="none" strokeWidth="1.9" />
      <polygon points="12,38 5,42 12,46" fill="#475569" strokeWidth="1.5" />
      <Hi cx={23} cy={29} rx={7} ry={3} op={0.45} />
    </g>
  ),

  sort_music_0: (fill) => (
    <g>
      <g transform="rotate(-32 32 32)">
        <rect x="29" y="4" width="7" height="26" rx="2" fill="#92400E" />
        <rect x="27" y="3" width="11" height="6" rx="2" fill="#451A03" strokeWidth="1.5" />
      </g>
      <circle cx="26" cy="40" r="17" fill={fill('wood')} />
      <circle cx="38" cy="36" r="13" fill="#B45309" strokeWidth="1.8" opacity="0.95" />
      <circle cx="31" cy="38" r="6.5" fill="#451A03" strokeWidth="1.8" />
      <circle cx="31" cy="38" r="3.5" fill="#FFFBEB" stroke="none" opacity="0.85" />
      <path d="M31 38 L48 16 M33 40 L50 20 M29 36 L46 14" stroke="#E7E5E4" strokeWidth="1.2" opacity="0.8" />
      <path d="M14 34 q-3 10 5 14" fill="none" strokeWidth="1.6" opacity="0.5" />
      <Hi cx={20} cy={31} rx={7} ry={3} op={0.35} />
      <Spark x={52} y={44} s={5} color="#FACC15" />
    </g>
  ),

  sort_music_1: () => (
    <g>
      <rect x="8" y="14" width="48" height="36" rx="6" fill="#1E293B" />
      <rect x="12" y="20" width="40" height="26" rx="3" fill="#FFFDF4" strokeWidth="1.8" />
      <path d="M19 20 v26 M26 20 v26 M33 20 v26 M40 20 v26 M47 20 v26" strokeWidth="1.5" opacity="0.65" />
      <rect x="16" y="20" width="5" height="15" rx="1.5" fill="#111827" stroke="none" />
      <rect x="23" y="20" width="5" height="15" rx="1.5" fill="#111827" stroke="none" />
      <rect x="30" y="20" width="5" height="15" rx="1.5" fill="#111827" stroke="none" />
      <rect x="37" y="20" width="5" height="15" rx="1.5" fill="#111827" stroke="none" />
      <rect x="44" y="20" width="5" height="15" rx="1.5" fill="#111827" stroke="none" />
      <circle cx="17" cy="16.5" r="1.8" fill="#FACC15" stroke="none" />
      <circle cx="32" cy="16.5" r="1.8" fill="#F472B6" stroke="none" />
      <circle cx="47" cy="16.5" r="1.8" fill="#38BDF8" stroke="none" />
      <Hi cx={20} cy={17} rx={10} ry={2} op={0.3} />
    </g>
  ),

  sort_music_2: () => (
    <g>
      <g transform="rotate(-24 22 18)">
        <rect x="19" y="6" width="5" height="26" rx="2.5" fill="#D6A15C" />
        <circle cx="21.5" cy="6" r="4" fill="#92400E" strokeWidth="1.4" />
      </g>
      <g transform="rotate(24 42 18)">
        <rect x="40" y="6" width="5" height="26" rx="2.5" fill="#D6A15C" />
        <circle cx="42.5" cy="6" r="4" fill="#92400E" strokeWidth="1.4" />
      </g>
      <path d="M13 30 h38 v18 a5 5 0 0 1 -5 5 H18 a5 5 0 0 1 -5 -5 Z" fill="#DC2626" />
      <ellipse cx="32" cy="30" rx="19" ry="6" fill="#FFFBEB" strokeWidth="1.9" />
      <path d="M13 38 q19 6 38 0 M13 46 q19 6 38 0" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.65" />
      <path d="M18 30 v21 M46 30 v21" strokeWidth="1.5" opacity="0.5" />
      <Hi cx={22} cy={35} rx={6} ry={7} rot={0} op={0.35} />
    </g>
  ),

  sort_music3: trumpetPiece,
  sort_music_3: trumpetPiece,

  sort_music_4: (fill) => (
    <g>
      <path d="M38 8 q3 10 -2 16 q-7 8 -4 16 q2 7 -6 10 q-12 4 -16 -5 q-3 -8 3 -12 q-8 -6 -4 -13 q3 -6 11 -5 q3 -6 9 -6 q7 0 9 -1 Z" fill={fill('wood')} />
      <ellipse cx="24" cy="40" rx="3.5" ry="5" fill="#451A03" strokeWidth="1.5" />
      <path d="M34 14 L46 6" strokeWidth="3" />
      <rect x="44" y="3" width="7" height="6" rx="2" fill="#451A03" strokeWidth="1.4" transform="rotate(-24 47 6)" />
      <path d="M22 34 q8 3 14 0 M24 42 q7 3 12 -1" fill="none" strokeWidth="1.6" opacity="0.65" />
      <path d="M18 12 L44 50" stroke="#92400E" strokeWidth="2.4" />
      <path d="M20 15 L46 53" stroke="#E7E5E4" strokeWidth="1.1" opacity="0.85" />
      <circle cx="18" cy="12" r="2.5" fill="#92400E" strokeWidth="1.3" />
      <circle cx="44" cy="50" r="2.5" fill="#92400E" strokeWidth="1.3" />
      <Hi cx={20} cy={27} rx={6} ry={3} op={0.35} />
    </g>
  ),

  sort_music_5: () => (
    <g>
      <rect x="26" y="33" width="12" height="19" rx="5" fill="#312E81" transform="rotate(10 32 42)" />
      <circle cx="32" cy="22" r="13" fill="#CBD5E1" />
      <path d="M21 19 h22 M23 25 h18 M27 14 q5 3 10 0" stroke="#64748B" strokeWidth="1.5" fill="none" />
      <path d="M24 30 q8 4 16 0" fill="none" strokeWidth="1.6" opacity="0.6" />
      <rect x="28" y="48" width="8" height="5" rx="2" fill="#F59E0B" strokeWidth="1.5" />
      <path d="M14 16 q-4 8 0 16 M50 16 q4 8 0 16" fill="none" stroke="#F472B6" strokeWidth="2" opacity="0.85" />
      <Hi cx={26} cy={16} rx={6} ry={3} op={0.55} />
      <Spark x={50} y={11} s={5} color="#FACC15" />
    </g>
  ),

  item_calculator: () => (
    <g>
      <rect x="16" y="8" width="32" height="48" rx="7" fill="#0F766E" />
      <rect x="20" y="13" width="24" height="11" rx="3" fill="#CCFBF1" strokeWidth="1.8" />
      <path d="M24 20 h10 M38 20 h3" stroke="#0F766E" strokeWidth="1.8" />
      <circle cx="43" cy="30" r="3.4" fill="#FACC15" strokeWidth="1.4" />
      <circle cx="33" cy="30" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <circle cx="23" cy="30" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <circle cx="43" cy="39" r="3.4" fill="#EC4899" strokeWidth="1.4" />
      <circle cx="33" cy="39" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <circle cx="23" cy="39" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <circle cx="43" cy="48" r="3.4" fill="#38BDF8" strokeWidth="1.4" />
      <circle cx="33" cy="48" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <circle cx="23" cy="48" r="3.4" fill="#F8FAFC" strokeWidth="1.4" />
      <Hi cx={23} cy={14} rx={6} ry={2.5} op={0.35} />
    </g>
  ),

  item_sneakers: sneakerPiece('#2563EB', '#F59E0B', '#FFFFFF'),

  item_study_guide: (fill) => (
    <g>
      <BookClosed
        cover={fill('blue')}
        dark="#1E40AF"
        ribbon="#FACC15"
        symbol={
          <g>
            <polygon points={starPoints(35.5, 29, 7, 3.2)} fill="#F59E0B" strokeWidth="1.4" />
            <path d="M30 35 h11" stroke="#92400E" strokeWidth="1.6" />
          </g>
        }
      />
      <Spark x={53} y={13} s={5} color="#FACC15" />
    </g>
  ),

  item_backpack: backpackPiece('#14B8A6', '#0F766E', '#F97316'),

  item_headphones: headphonesPiece('#EF4444', '#7F1D1D', '#FACC15'),

  item_fountain_pen: () => (
    <g transform="rotate(38 32 32)">
      <rect x="27" y="12" width="10" height="28" rx="5" fill="#1E3A8A" />
      <rect x="27" y="18" width="4" height="20" fill="#FACC15" stroke="none" opacity="0.9" />
      <path d="M27 38 h10 l3 10 a5 5 0 0 1 -5 6 h-6 a5 5 0 0 1 -5 -6 Z" fill="#F59E0B" />
      <polygon points="30,44 34,44 32,54" fill="#FDE68A" strokeWidth="1.4" />
      <path d="M32 46 v6" strokeWidth="1.5" />
      <circle cx="32" cy="50" r="1.5" fill={ART_O} stroke="none" />
      <rect x="35" y="14" width="3" height="12" rx="1.5" fill="#CBD5E1" strokeWidth="1.3" />
    </g>
  ),

  item_sketchbook: () => (
    <g>
      <rect x="16" y="10" width="36" height="44" rx="5" fill="#FFFBEB" />
      <path d="M16 16 a5 5 0 0 1 5 -5 h31 v42 a5 5 0 0 1 -5 5 H21 a5 5 0 0 1 -5 -5 Z" fill="none" strokeWidth="1.6" opacity="0.5" />
      <path d="M13 16 q6 -3 6 4 q0 6 -6 4 M13 26 q6 -3 6 4 q0 6 -6 4 M13 36 q6 -3 6 4 q0 6 -6 4 M13 46 q6 -3 6 4 q0 5 -6 3" fill="none" strokeWidth="2" />
      <path d="M24 34 q8 -12 15 -3 q6 8 -4 10 q-9 2 -9 -4 q0 -6 8 -3" fill="none" stroke="#8B5CF6" strokeWidth="2.2" />
      <path d="M24 48 h20" stroke="#94A3B8" strokeWidth="1.8" opacity="0.7" />
      <Pencil x={46} y={43} rot={-38} body="#EC4899" len={26} />
      <Hi cx={27} cy={17} rx={8} ry={2.5} op={0.35} />
    </g>
  ),

  item_stopwatch: stopwatchPiece('#F59E0B'),

  item_hoodie: () => (
    <g>
      <path d="M22 14 a10 9 0 0 1 20 0 l9 6 4 18 -8 2 -2 -9 v20 a4 4 0 0 1 -4 4 H23 a4 4 0 0 1 -4 -4 V31 l-2 9 -8 -2 4 -18 Z" fill="#8B5CF6" />
      <path d="M22 14 a10 9 0 0 1 20 0 l-3 10 a8 7 0 0 0 -14 0 Z" fill="#7C3AED" strokeWidth="1.8" />
      <path d="M27 24 q5 5 10 0 l-2 8 h-6 Z" fill="#EDE9FE" strokeWidth="1.6" />
      <path d="M28 29 v8 M36 29 v8" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="28" cy="39" r="2" fill="#FACC15" strokeWidth="1.3" />
      <circle cx="36" cy="39" r="2" fill="#FACC15" strokeWidth="1.3" />
      <path d="M24 44 h16 l3 10 H21 Z" fill="#A78BFA" strokeWidth="1.8" />
      <polygon points={starPoints(32, 49, 4, 1.8)} fill="#FACC15" strokeWidth="1.2" />
      <Hi cx={24} cy={20} rx={6} ry={3} op={0.35} />
    </g>
  ),

  item_pencil_case: () => (
    <g>
      <g transform="rotate(-14 24 20)">
        <rect x="20" y="8" width="6" height="18" rx="2" fill="#F59E0B" strokeWidth="1.5" />
        <polygon points="20,8 26,8 23,2" fill="#FDE68A" strokeWidth="1.3" />
      </g>
      <g transform="rotate(6 34 20)">
        <rect x="31" y="9" width="6" height="17" rx="2" fill="#38BDF8" strokeWidth="1.5" />
        <polygon points="31,9 37,9 34,3" fill="#FDE68A" strokeWidth="1.3" />
      </g>
      <rect x="10" y="24" width="44" height="24" rx="10" fill="#EC4899" />
      <path d="M10 32 q22 6 44 0" fill="none" strokeWidth="1.7" opacity="0.6" />
      <path d="M14 36 h36" stroke="#FDE68A" strokeWidth="2.6" strokeDasharray="4 3" />
      <rect x="28" y="33" width="9" height="6" rx="2" fill="#94A3B8" strokeWidth="1.5" />
      <circle cx="32.5" cy="36" r="1.5" fill="#475569" stroke="none" />
      <path d="M18 44 h10 M36 44 h10" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.75" />
      <Hi cx={22} cy={30} rx={9} ry={3} op={0.4} />
    </g>
  ),

  item_lucky_eraser: () => (
    <g transform="rotate(-18 32 32)">
      <rect x="12" y="22" width="40" height="20" rx="8" fill="#F9A8D4" />
      <rect x="26" y="22" width="16" height="20" fill="#FFFFFF" strokeWidth="1.8" />
      <path d="M26 28 h16 M26 36 h16" stroke="#F472B6" strokeWidth="1.6" />
      <polygon points={starPoints(34, 32, 4, 1.8)} fill="#F59E0B" strokeWidth="1.1" />
    </g>
  ),

  item_tidy_notebook: () => (
    <g>
      <rect x="16" y="10" width="34" height="45" rx="5" fill="#22C55E" />
      <rect x="20" y="14" width="26" height="37" rx="3" fill="#FFFDF4" strokeWidth="1.8" />
      <path d="M23 22 h20 M23 29 h20 M23 36 h16 M23 43 h18" stroke="#94A3B8" strokeWidth="1.8" />
      <path d="M24 18 h12" stroke="#EF4444" strokeWidth="2" />
      <path d="M44 12 q8 2 7 10 q-1 7 -8 8 q-5 1 -5 -3 q0 -3 4 -3 l6 0" fill="none" stroke="#94A3B8" strokeWidth="2.4" transform="rotate(8 45 20)" />
      <rect x="16" y="10" width="8" height="45" rx="4" fill="#15803D" opacity="0.55" stroke="none" />
      <Hi cx={25} cy={16} rx={7} ry={2.5} op={0.35} />
      <Spark x={52} y={48} s={5} color="#FACC15" />
    </g>
  ),

  item_walkie_talkie: () => (
    <g>
      <path d="M20 18 L12 5" strokeWidth="3" />
      <circle cx="12" cy="5" r="3" fill="#F59E0B" strokeWidth="1.7" />
      <rect x="24" y="8" width="8" height="7" rx="2" fill="#475569" strokeWidth="1.6" />
      <rect x="18" y="16" width="28" height="38" rx="7" fill="#F97316" />
      <rect x="22" y="20" width="20" height="12" rx="3" fill="#FFEDD5" strokeWidth="1.8" />
      <path d="M25 26 h14 M25 29.5 h9" stroke="#9A3412" strokeWidth="1.5" />
      <path d="M23 36 h18 M23 40 h18 M23 44 h18" stroke="#7C2D12" strokeWidth="1.7" opacity="0.75" />
      <circle cx="26" cy="50" r="3.2" fill="#FACC15" strokeWidth="1.5" />
      <circle cx="38" cy="50" r="3.2" fill="#38BDF8" strokeWidth="1.5" />
      <path d="M46 24 q6 4 0 9" fill="none" strokeWidth="2" />
      <Hi cx={25} cy={22} rx={6} ry={2.5} op={0.4} />
    </g>
  ),
};
