import type { ArtPiece } from './gameArtCore';
import { Bolt, Can, Flask, Hi, Sh, Spark, starPoints } from './gameArtCore';

export const ENDINGS_ART: Record<string, ArtPiece> = {
  ending_skatepark_legend: (fill) => (
    <g>
      <path d="M7 24 Q15 31 8 39" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 17 Q21 25 13 34" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 44 Q18 49 12 55" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-16 32 38)">
        <path d="M9 36 Q32 28 55 36 Q55 45 46 46 L18 46 Q9 45 9 36 Z" fill={fill('red')} />
        <path d="M12 37 Q32 31 52 37 Q32 34 12 37 Z" fill="#FDE68A" stroke="none" opacity="0.85" />
        <Sh d="M14 42 L50 42 L48 46 L16 46 Z" op={0.18} />
        <rect x="18" y="46" width="6" height="5" fill="#94A3B8" />
        <rect x="40" y="46" width="6" height="5" fill="#94A3B8" />
        <circle cx="21" cy="53" r="5" fill="#F8FAFC" />
        <circle cx="43" cy="53" r="5" fill="#F8FAFC" />
        <circle cx="21" cy="53" r="1.8" fill="#1E293B" stroke="none" />
        <circle cx="43" cy="53" r="1.8" fill="#1E293B" stroke="none" />
      </g>
      <polygon points={starPoints(48, 15, 8, 3.8)} fill="#FACC15" />
      <Spark x={14} y={12} s={6} color="#FACC15" />
      <Hi cx={26} cy={34} rx={7} ry={2.4} op={0.45} />
    </g>
  ),

  ending_energy_reviewer: (fill) => (
    <g>
      <Can
        body="#2563EB"
        band="#EF4444"
        symbol={<Bolt x={32} y={31} s={0.95} color="#FDE047" />}
      />
      <circle cx="47" cy="16" r="9" fill={fill('gold')} />
      <circle cx="47" cy="16" r="6" fill="#FDE68A" strokeWidth="1.6" />
      <polygon points={starPoints(47, 16, 4.2, 1.9)} fill="#F59E0B" strokeWidth="1.4" />
      <polygon points={starPoints(11, 48, 4.5, 2)} fill="#FACC15" strokeWidth="1.4" />
      <polygon points={starPoints(53, 44, 4, 1.8)} fill="#FACC15" strokeWidth="1.4" />
      <Spark x={11} y={15} s={6} color="#38BDF8" />
      <Hi cx={47} cy={12} rx={3} ry={1.6} op={0.6} />
    </g>
  ),

  ending_con_artist: (fill) => (
    <g>
      {/* Face behind the disguise */}
      <path d="M18 30 L18 46 a14 12 0 0 0 28 0 L46 30 Z" fill="#F3C69F" />
      <path d="M20 31 L23 13 Q32 6 41 13 L44 31 Z" fill={fill('brown')} />
      <path d="M21 25 L43 25 L44 31 L20 31 Z" fill="#78350F" stroke="none" opacity="0.9" />
      <path d="M25 14 Q32 10 39 14" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
      <ellipse cx="32" cy="31" rx="25" ry="6.5" fill="#92400E" />
      <g>
        <rect x="12" y="35" width="18" height="12" rx="6" fill="#111827" />
        <rect x="34" y="35" width="18" height="12" rx="6" fill="#111827" />
        <line x1="30" y1="39" x2="34" y2="39" strokeWidth="3" />
        <line x1="12" y1="38" x2="7" y2="36" strokeWidth="2.6" />
        <line x1="52" y1="38" x2="57" y2="36" strokeWidth="2.6" />
        <path d="M16 44 L22 37 M38 44 L44 37" stroke="#FFFFFF" strokeWidth="1.7" opacity="0.85" />
      </g>
      <path d="M32 47 L30 51 Q32 52.5 34 51" fill="none" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M32 52 C27 46 15 46 10 52 C15 58 26 58 32 55 C38 58 49 58 54 52 C49 46 37 46 32 52 Z"
        fill={fill('brown')}
      />
      <path d="M16 53 Q24 56 30 54 M48 53 Q40 56 34 54" fill="none" stroke="#451A03" strokeWidth="1.6" opacity="0.55" />
      <Spark x={53} y={13} s={5.5} color="#FACC15" />
      <Hi cx={28} cy={15} rx={5} ry={2} op={0.4} />
    </g>
  ),

  ending_eternal_student: (fill) => (
    <g>
      <rect x="18" y="9" width="9" height="19" rx="2" fill="#EF4444" transform="rotate(-13 22 18)" />
      <rect x="28" y="7" width="9" height="20" rx="2" fill="#22C55E" transform="rotate(3 32 17)" />
      <rect x="38" y="9" width="9" height="19" rx="2" fill="#FACC15" transform="rotate(15 42 18)" />
      <path d="M26 24 Q32 15 38 24" fill="none" stroke="#581C87" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="16" y="24" width="32" height="31" rx="11" fill={fill('purple')} />
      <path d="M16 32 Q32 23 48 32 L48 40 Q32 33 16 40 Z" fill="#7C3AED" />
      <Sh d="M16 44 L24 55 L16 48 Z M48 44 L40 55 L48 48 Z" op={0.16} />
      <rect x="24" y="41" width="16" height="11" rx="5" fill="#C4B5FD" />
      <polygon points={starPoints(32, 46.5, 3.8, 1.7)} fill="#FDE047" strokeWidth="1.3" />
      <path d="M22 30 Q26 34 22 38 M42 30 Q38 34 42 38" fill="none" stroke="#EDE9FE" strokeWidth="1.7" opacity="0.8" />
      <path d="M22 16 A8 8 0 1 1 14 8" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
      <polygon points="8,5 19,6 13,13" fill="#14B8A6" strokeWidth="1.4" />
      <Hi cx={25} cy={32} rx={6} ry={3} op={0.4} />
    </g>
  ),

  ending_principal: (fill) => (
    <g>
      <polygon points="9,22 32,8 55,22" fill="#B91C46" />
      <polygon points="18,20 32,12 46,20" fill="#FEF3C7" strokeWidth="1.7" />
      <circle cx="32" cy="17.5" r="2.4" fill="#F59E0B" strokeWidth="1.4" />
      <rect x="13" y="22" width="38" height="27" fill={fill('cream')} />
      <rect x="17" y="25" width="4" height="21" fill="#F8FAFC" />
      <rect x="25" y="25" width="4" height="21" fill="#F8FAFC" />
      <rect x="35" y="25" width="4" height="21" fill="#F8FAFC" />
      <rect x="43" y="25" width="4" height="21" fill="#F8FAFC" />
      <rect x="15" y="23.5" width="8" height="3" fill="#E2E8F0" strokeWidth="1.4" />
      <rect x="23" y="23.5" width="8" height="3" fill="#E2E8F0" strokeWidth="1.4" />
      <rect x="33" y="23.5" width="8" height="3" fill="#E2E8F0" strokeWidth="1.4" />
      <rect x="41" y="23.5" width="8" height="3" fill="#E2E8F0" strokeWidth="1.4" />
      <rect x="28.5" y="32" width="7" height="17" rx="3" fill="#92400E" />
      <polygon points="29,30 35,30 34,35 30,35" fill="#1D4ED8" strokeWidth="1.6" />
      <path d="M30.5 35 L33.5 35 L34.5 44 L32 48 L29.5 44 Z" fill="#2563EB" strokeWidth="1.8" />
      <circle cx="32" cy="39" r="0.9" fill="#FDE047" stroke="none" />
      <circle cx="32" cy="43" r="0.9" fill="#FDE047" stroke="none" />
      <rect x="12" y="49" width="40" height="4" fill="#CBD5E1" />
      <rect x="8" y="53" width="48" height="4" fill="#94A3B8" />
      <circle cx="10" cy="47" r="4" fill="#22C55E" />
      <circle cx="54" cy="47" r="4" fill="#22C55E" />
      <Spark x={53} y={11} s={5} color="#FACC15" />
    </g>
  ),

  ending_crypto_hustler: (fill) => (
    <g>
      <polyline
        points="7,53 18,46 26,51 38,45"
        fill="none"
        stroke="#22C55E"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="33,40 42,42 36,50" fill="#22C55E" strokeWidth="1.5" />
      <g transform="rotate(16 30 26)">
        <path d="M22 31 L11 44 L23 41 Z" fill="#EF4444" />
        <path d="M38 31 L49 44 L37 41 Z" fill="#EF4444" />
        <path d="M30 6 C38 14 40 25 38 37 L22 37 C20 25 22 14 30 6 Z" fill={fill('sky')} />
        <path d="M30 6 C34 10 36 14 37 19 L23 19 C24 14 26 10 30 6 Z" fill="#EF4444" strokeWidth="1.7" />
        <circle cx="30" cy="26" r="6" fill="#38BDF8" />
        <circle cx="30" cy="26" r="3" fill="#E0F2FE" strokeWidth="1.4" />
        <path d="M23 36 L37 36 L36 40 L24 40 Z" fill="#F59E0B" strokeWidth="1.6" />
        <path d="M24 39 Q30 56 36 39 Q30 45 24 39 Z" fill="#F97316" />
        <path d="M27 40 Q30 49 33 40 Q30 43 27 40 Z" fill="#FDE047" strokeWidth="1.4" />
      </g>
      <circle cx="48" cy="43" r="10" fill={fill('gold')} />
      <circle cx="48" cy="43" r="6.5" fill="#FDE68A" strokeWidth="1.6" />
      <polygon points="48,39 51,43 48,48 45,43" fill="#F59E0B" strokeWidth="1.4" />
      <Spark x={13} y={13} s={6} color="#FACC15" />
      <Hi cx={30} cy={20} rx={3} ry={6} rot={18} op={0.5} />
    </g>
  ),

  ending_nuclear_physicist: (fill) => (
    <g>
      <ellipse cx="32" cy="32" rx="23" ry="9" fill="none" stroke="#38BDF8" strokeWidth="2.6" />
      <ellipse cx="32" cy="32" rx="23" ry="9" fill="none" stroke="#A855F7" strokeWidth="2.6" transform="rotate(60 32 32)" />
      <ellipse cx="32" cy="32" rx="23" ry="9" fill="none" stroke="#14B8A6" strokeWidth="2.6" transform="rotate(-60 32 32)" />
      <circle cx="32" cy="32" r="8" fill={fill('red')} />
      <circle cx="27" cy="29" r="4" fill="#F97316" strokeWidth="1.6" />
      <circle cx="37" cy="30" r="4" fill="#FACC15" strokeWidth="1.6" />
      <circle cx="32" cy="37" r="4" fill="#F97316" strokeWidth="1.6" />
      <circle cx="55" cy="32" r="3.2" fill="#38BDF8" />
      <circle cx="43" cy="52" r="3.2" fill="#A855F7" />
      <circle cx="21" cy="52" r="3.2" fill="#14B8A6" />
      <circle cx="21" cy="12" r="2.6" fill="#A855F7" strokeWidth="1.5" />
      <circle cx="43" cy="12" r="2.6" fill="#38BDF8" strokeWidth="1.5" />
      <Spark x={10} y={13} s={5} color="#FACC15" />
      <Hi cx={29} cy={28} rx={3} ry={2} op={0.55} />
    </g>
  ),

  ending_grammar_pedant: (fill) => (
    <g>
      <g transform="rotate(-4 28 32)">
        <rect x="10" y="10" width="36" height="44" rx="3" fill="#FFF7E0" />
        <polygon points="38,10 46,10 46,18" fill="#FDE68A" strokeWidth="1.6" />
        <path d="M15 20 L38 20 M15 26 L33 26 M15 32 L40 32 M15 44 L35 44 M15 50 L30 50" stroke="#94A3B8" strokeWidth="1.7" />
        <ellipse cx="27" cy="38" rx="13" ry="5" fill="none" stroke="#EF4444" strokeWidth="2.6" />
        <path d="M20 38 L26 38 M30 38 L36 38" stroke="#EF4444" strokeWidth="1.8" />
      </g>
      <path d="M44 31 L51 38" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M51 31 L44 38" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(42 29) rotate(35)">
        <rect x="-4" y="-22" width="8" height="27" rx="4" fill={fill('blue')} />
        <rect x="-4" y="-4" width="8" height="4" fill="#F59E0B" strokeWidth="1.5" />
        <polygon points="-4,5 4,5 0,15" fill="#F59E0B" />
        <line x1="0" y1="7" x2="0" y2="12" stroke="#92400E" strokeWidth="1.5" />
        <line x1="-1.8" y1="-18" x2="-1.8" y2="0" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.7" />
      </g>
      <circle cx="34" cy="42" r="1.8" fill="#EF4444" stroke="none" />
      <Spark x={12} y={12} s={5} color="#EF4444" />
      <Hi cx={38} cy={20} rx={5} ry={2} op={0.35} />
    </g>
  ),

  ending_pro_athlete: (fill) => (
    <g>
      <path d="M22 7 L33 31 L24 33 L13 12 Z" fill="#EF4444" />
      <path d="M42 7 L31 31 L40 33 L51 12 Z" fill="#2563EB" />
      <path d="M16 24 Q11 36 15 48" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 24 Q53 36 49 48" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="13" cy="42" rx="4.5" ry="2.2" fill="#22C55E" transform="rotate(-42 13 42)" />
      <ellipse cx="14" cy="34" rx="4.5" ry="2.2" fill="#22C55E" transform="rotate(-18 14 34)" />
      <ellipse cx="16" cy="26" rx="4.2" ry="2" fill="#22C55E" transform="rotate(12 16 26)" />
      <ellipse cx="51" cy="42" rx="4.5" ry="2.2" fill="#22C55E" transform="rotate(42 51 42)" />
      <ellipse cx="50" cy="34" rx="4.5" ry="2.2" fill="#22C55E" transform="rotate(18 50 34)" />
      <ellipse cx="48" cy="26" rx="4.2" ry="2" fill="#22C55E" transform="rotate(-12 48 26)" />
      <circle cx="32" cy="39" r="15" fill={fill('gold')} />
      <circle cx="32" cy="39" r="10.5" fill="#FDE047" strokeWidth="1.8" />
      <polygon points={starPoints(32, 39, 6.5, 3)} fill="#F59E0B" />
      <Hi cx={26} cy={32} rx={5} ry={2.4} op={0.55} />
      <Spark x={52} y={10} s={5} color="#FACC15" />
    </g>
  ),

  ending_abstract_artist: (fill) => (
    <g>
      <path
        d="M32 12 C46 12 55 22 53 34 C51 45 42 48 34 46 C28 53 15 52 11 43 C6 34 12 27 20 26 C18 18 24 12 32 12 Z"
        fill={fill('wood')}
      />
      <Sh d="M48 38 C50 44 44 48 36 46 C42 44 46 42 48 38 Z" op={0.16} />
      <circle cx="25" cy="39" r="4" fill="#92400E" opacity="0.45" strokeWidth="1.6" />
      <circle cx="20" cy="32" r="5" fill="#EF4444" />
      <circle cx="33" cy="20" r="5" fill="#2563EB" />
      <circle cx="45" cy="27" r="5" fill="#FACC15" />
      <circle cx="42" cy="40" r="4" fill="#22C55E" />
      <circle cx="48" cy="37" r="3.2" fill="#EC4899" />
      <circle cx="27" cy="26" r="3.4" fill="#A855F7" />
      <circle cx="19" cy="31" r="1.4" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <circle cx="32" cy="19" r="1.4" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <circle cx="44" cy="26" r="1.4" fill="#FFFFFF" opacity="0.8" stroke="none" />
      <g transform="translate(45 17) rotate(42)">
        <rect x="-3" y="-18" width="6" height="26" rx="3" fill="#92400E" />
        <rect x="-3" y="6" width="6" height="6" fill="#CBD5E1" strokeWidth="1.4" />
        <path d="M-3 12 L3 12 L0 21 Z" fill="#14B8A6" />
      </g>
      <Spark x={11} y={13} s={5.5} color="#EC4899" />
      <Hi cx={24} cy={26} rx={6} ry={2.6} op={0.3} />
    </g>
  ),

  ending_chaos_chef: (fill) => (
    <g>
      <path d="M16 38 C8 36 8 18 16 14 C18 6 28 4 32 9 C37 3 47 7 48 14 C56 18 55 36 47 38 Z" fill={fill('cream')} />
      <rect x="16" y="30" width="32" height="11" rx="5" fill="#E2E8F0" />
      <path d="M23 32 L23 39 M32 32 L32 39 M41 32 L41 39" stroke="#94A3B8" strokeWidth="1.6" />
      <path d="M24 41 L40 41 L32 52 Z" fill="#DC2626" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="32" cy="44" r="2" fill="#FDE68A" stroke="none" />
      <path d="M16 39 C20 45 21 49 16 54 C11 49 12 45 16 39 Z" fill="#F97316" />
      <path d="M16 45 C18 48 18 50 16 52 C14 50 14 48 16 45 Z" fill="#FDE047" strokeWidth="1.3" />
      <g transform="translate(49 32) rotate(26)">
        <rect x="-2.5" y="-17" width="5" height="15" rx="2.5" fill="#EF4444" />
        <path d="M-2 -2 C-10 6 -8 17 0 23 C8 17 10 6 2 -2" fill="none" stroke="#94A3B8" strokeWidth="2.2" />
        <path d="M0 -2 C-4 6 -4 15 0 23 C4 15 4 6 0 -2" fill="none" stroke="#CBD5E1" strokeWidth="1.8" />
        <line x1="0" y1="-2" x2="0" y2="23" stroke="#94A3B8" strokeWidth="1.6" />
      </g>
      <circle cx="9" cy="18" r="2" fill="#F97316" strokeWidth="1.3" />
      <circle cx="55" cy="22" r="2" fill="#EF4444" strokeWidth="1.3" />
      <circle cx="42" cy="52" r="1.8" fill="#FACC15" strokeWidth="1.3" />
      <Spark x={12} y={10} s={5} color="#F97316" />
      <Hi cx={25} cy={15} rx={7} ry={3} op={0.55} />
    </g>
  ),

  ending_industrial_chemist: (fill) => (
    <g>
      <rect x="47" y="11" width="7" height="20" rx="3.5" fill="#BAE6FD" />
      <path d="M47 22 L54 22 L54 28 a3.5 3.5 0 0 1 -3.5 3 h0 a3.5 3.5 0 0 1 -3.5 -3 Z" fill={fill('teal')} stroke="none" opacity="0.9" transform="translate(0 1)" />
      <rect x="47" y="8" width="7" height="5" rx="2.5" fill="#F59E0B" />
      <Flask liquid="#22C55E" x={26} y={31} s={1.12} />
      <circle cx="37" cy="13" r="3" fill="#BAE6FD" strokeWidth="1.6" />
      <circle cx="42" cy="19" r="2.2" fill="#BAE6FD" strokeWidth="1.4" />
      <circle cx="19" cy="8" r="2.4" fill="#BAE6FD" strokeWidth="1.4" />
      <g transform="translate(43 45) rotate(-16)">
        <rect x="-13" y="-7" width="26" height="14" rx="6" fill="#F9A8D4" />
        <circle cx="-8" cy="-9" r="3" fill="#FDF2F8" strokeWidth="1.4" />
        <circle cx="0" cy="-11" r="3.6" fill="#FDF2F8" strokeWidth="1.4" />
        <circle cx="8" cy="-9" r="2.6" fill="#FDF2F8" strokeWidth="1.4" />
        <Hi cx={-4} cy={-3} rx={6} ry={2} op={0.5} />
      </g>
      <Spark x={11} y={13} s={5.5} color="#14B8A6" />
    </g>
  ),

  ending_overworked_ceo: (fill) => (
    <g>
      <path d="M24 23 Q24 12 32 12 Q40 12 40 23" fill="none" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
      <rect x="25" y="9" width="14" height="5" rx="2.5" fill="#92400E" />
      <rect x="11" y="22" width="42" height="29" rx="6" fill={fill('brown')} />
      <line x1="11" y1="32" x2="53" y2="32" strokeWidth="2" />
      <rect x="20" y="22" width="5" height="29" fill="#78350F" stroke="none" opacity="0.85" />
      <rect x="39" y="22" width="5" height="29" fill="#78350F" stroke="none" opacity="0.85" />
      <rect x="19" y="29" width="7" height="6" rx="1.5" fill="#F59E0B" />
      <rect x="38" y="29" width="7" height="6" rx="1.5" fill="#F59E0B" />
      <g transform="rotate(11 32 34)">
        <polygon points="29,33 35,33 34,38 30,38" fill="#1E3A8A" strokeWidth="1.7" />
        <path d="M30.5 38 L33.5 38 L35 47 L32 51 L29 47 Z" fill="#2563EB" strokeWidth="1.8" />
        <path d="M30.5 41 L34 41 M30 45 L34 45" stroke="#BFDBFE" strokeWidth="1.5" />
      </g>
      <path d="M50 10 C54 16 55 20 50 23 C45 20 46 16 50 10 Z" fill="#38BDF8" />
      <path d="M48.4 17 Q50 19 51.4 17" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.85" />
      <path d="M14 44 Q20 47 26 44 M38 44 Q44 47 50 44" fill="none" stroke="#451A03" strokeWidth="1.6" opacity="0.5" />
      <Hi cx={20} cy={28} rx={6} ry={2.4} op={0.35} />
      <Spark x={11} y={12} s={5} color="#94A3B8" />
    </g>
  ),

  ending_municipal_politician: (fill) => (
    <g>
      <g transform="rotate(-9 32 18)">
        <rect x="22" y="5" width="20" height="24" rx="2" fill="#F8FAFC" />
        <rect x="25" y="8" width="14" height="4" fill="#EF4444" strokeWidth="1.3" />
        <polyline points="27,18 31,22 38,13" fill="none" stroke="#22C55E" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M26 25 L38 25" stroke="#94A3B8" strokeWidth="1.7" />
      </g>
      <rect x="11" y="28" width="42" height="25" rx="5" fill={fill('blue')} />
      <rect x="16" y="35" width="32" height="13" rx="3" fill="#93C5FD" strokeWidth="1.7" />
      <circle cx="32" cy="41.5" r="5.5" fill="#FEF3C7" />
      <polygon points={starPoints(32, 41.5, 3.6, 1.7)} fill="#B91C46" strokeWidth="1.2" />
      <rect x="16" y="35" width="5" height="13" fill="#EF4444" stroke="none" opacity="0.75" />
      <rect x="21" y="35" width="5" height="13" fill="#F8FAFC" stroke="none" opacity="0.75" />
      <rect x="22" y="27" width="20" height="6" rx="3" fill="#1E293B" />
      <Spark x={10} y={14} s={5.5} color="#FACC15" />
      <Spark x={54} y={20} s={4.5} color="#38BDF8" />
      <Hi cx={20} cy={34} rx={6} ry={2} op={0.4} />
    </g>
  ),

  ending_reality_tv: (fill) => (
    <g>
      <line x1="32" y1="20" x2="14" y2="9" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
      <line x1="32" y1="20" x2="50" y2="9" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="13" cy="9" r="3.2" fill="#EF4444" />
      <circle cx="51" cy="9" r="3.2" fill="#EF4444" />
      <Spark x={51} y={16} s={6} color="#FACC15" />
      <rect x="9" y="18" width="46" height="33" rx="8" fill={fill('teal')} />
      <rect x="15" y="24" width="27" height="21" rx="5" fill="#1E293B" />
      <polygon points="25,29 25,40 36,34.5" fill="#F8FAFC" strokeWidth="1.6" />
      <circle cx="48" cy="28" r="3" fill="#FDE047" strokeWidth="1.5" />
      <circle cx="48" cy="36" r="3" fill="#F8FAFC" strokeWidth="1.5" />
      <path d="M44 43 L52 43 M44 46.5 L52 46.5" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20 51 L15 57 M44 51 L49 57" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
      <Hi cx={23} cy={28} rx={7} ry={2.4} op={0.4} />
    </g>
  ),

  ending_garage_rocker: (fill) => (
    <g>
      <Bolt x={14} y={15} s={0.85} color="#FACC15" />
      <polygon points="33,31 49,11 54,16 39,36" fill="#92400E" />
      <polygon points="49,11 57,7 56,15 52,17" fill="#451A03" strokeWidth="1.7" />
      <path d="M38 25 L42 29 M41 22 L45 26 M44 19 L48 23 M47 16 L51 20" stroke="#FDE68A" strokeWidth="1.6" />
      <path
        d="M38 24 C46 28 47 36 42 40 C48 44 46 54 38 55 C28 57 18 52 17 43 C16 35 24 31 29 33 C30 27 33 22 38 24 Z"
        fill={fill('purple')}
      />
      <circle cx="31" cy="42" r="6.5" fill="#1E293B" />
      <circle cx="31" cy="42" r="3.4" fill="#475569" strokeWidth="1.4" />
      <rect x="22" y="47" width="10" height="4" rx="2" fill="#F8FAFC" transform="rotate(-18 27 49)" strokeWidth="1.5" />
      <path d="M26 48 L51 14 M29 51 L53 17 M24 45 L49 11" stroke="#E2E8F0" strokeWidth="1.5" opacity="0.9" />
      <circle cx="40" cy="48" r="1.8" fill="#FDE047" strokeWidth="1.3" />
      <circle cx="36" cy="51" r="1.8" fill="#FDE047" strokeWidth="1.3" />
      <g>
        <ellipse cx="11" cy="40" rx="3.4" ry="2.4" fill="#111827" transform="rotate(-20 11 40)" />
        <line x1="13.5" y1="39" x2="13.5" y2="28" stroke="#111827" strokeWidth="2.2" />
        <path d="M13.5 28 Q19 30 18 35 Q16 32 13.5 33 Z" fill="#111827" strokeWidth="1.3" />
      </g>
      <Spark x={54} y={28} s={5} color="#FACC15" />
      <Hi cx={27} cy={36} rx={6} ry={2.6} op={0.35} />
    </g>
  ),

  ending_cafe_owner: (fill) => (
    <g>
      <path d="M23 20 C20 16 26 14 23 9" fill="none" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M34 20 C31 16 37 14 34 9" fill="none" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="30" cy="49" rx="21" ry="6" fill={fill('teal')} />
      <ellipse cx="30" cy="47.5" rx="15" ry="4" fill="#CCFBF1" strokeWidth="1.6" />
      <path d="M14 26 L44 26 L41 43 C40 48 36 50 29 50 C22 50 18 48 17 43 Z" fill={fill('cream')} />
      <ellipse cx="29" cy="26" rx="15" ry="4" fill="#92400E" />
      <path d="M36 27 Q33 25 30 27 Q27 25 24 27" fill="none" stroke="#D6A15C" strokeWidth="1.5" opacity="0.8" />
      <path d="M44 30 C52 29 54 40 44 42" fill="none" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M29 44 C25 39 19 40 20.5 43.5 C21.5 46 29 48.5 29 48.5 C29 48.5 36.5 46 37.5 43.5 C39 40 33 39 29 44 Z"
        fill="#EC4899"
        strokeWidth="1.5"
      />
      <ellipse cx="13" cy="51" rx="4" ry="3" fill="#92400E" transform="rotate(-28 13 51)" />
      <path d="M11 49 Q13 51 15 53" fill="none" stroke="#451A03" strokeWidth="1.3" />
      <ellipse cx="49" cy="50" rx="4" ry="3" fill="#92400E" transform="rotate(24 49 50)" />
      <path d="M47 48 Q49 50 51 52" fill="none" stroke="#451A03" strokeWidth="1.3" />
      <Spark x={53} y={14} s={5.5} color="#F59E0B" />
      <Hi cx={22} cy={32} rx={4} ry={8} rot={8} op={0.45} />
    </g>
  ),

  ending_archive_curator: (fill) => (
    <g>
      <rect x="19" y="9" width="8" height="17" rx="2" fill="#FACC15" transform="rotate(-9 23 17)" />
      <rect x="29" y="7" width="8" height="19" rx="2" fill="#F9A8D4" />
      <rect x="38" y="9" width="8" height="17" rx="2" fill="#7DD3FC" transform="rotate(9 42 17)" />
      <rect x="20" y="6" width="6" height="4" rx="1.5" fill="#FACC15" transform="rotate(-9 23 8)" strokeWidth="1.3" />
      <rect x="30" y="4.5" width="6" height="4" rx="1.5" fill="#F9A8D4" strokeWidth="1.3" />
      <rect x="39" y="6" width="6" height="4" rx="1.5" fill="#7DD3FC" transform="rotate(9 42 8)" strokeWidth="1.3" />
      <rect x="14" y="20" width="36" height="35" rx="5" fill={fill('silver')} />
      <Sh d="M42 22 L49 30 L49 52 L42 55 Z" op={0.14} />
      <path d="M18 24 L46 24 L43 36 L21 36 Z" fill="#E2E8F0" />
      <path d="M21 36 L43 36" stroke="#64748B" strokeWidth="1.8" />
      <rect x="26" y="29" width="12" height="4" rx="2" fill="#64748B" strokeWidth="1.4" />
      <line x1="14" y1="42" x2="50" y2="42" strokeWidth="2" />
      <rect x="25" y="46" width="14" height="5" rx="2" fill="#CBD5E1" strokeWidth="1.5" />
      <rect x="27" y="38.5" width="10" height="3.4" rx="1.5" fill="#FEF3C7" strokeWidth="1.2" />
      <path d="M20 14 L20 22 M32 12 L32 24 M44 14 L44 22" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.55" />
      <Spark x={11} y={12} s={5} color="#F59E0B" />
    </g>
  ),

  ending_municipal_worker: (fill) => (
    <g>
      {/* Side-view office chair: tall backrest, seat, gas lift, caster star */}
      <rect x="10" y="8" width="13" height="30" rx="6" fill={fill('teal')} transform="rotate(-6 16 23)" />
      <rect x="14" y="13" width="6" height="19" rx="3" fill="#5EEAD4" strokeWidth="1.5" opacity="0.9" transform="rotate(-6 17 22)" />
      <rect x="12" y="36" width="30" height="8" rx="4" fill="#0F766E" />
      <rect x="20" y="36" width="16" height="3.5" rx="1.7" fill="#FFFFFF" opacity="0.35" stroke="none" />
      <rect x="24" y="44" width="6" height="9" fill="#64748B" />
      <path d="M27 53 L13 57 M27 53 L21 59 M27 53 L34 59 M27 53 L42 57" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <circle cx="12" cy="57" r="3.2" fill="#1E293B" />
      <circle cx="20" cy="59.5" r="3.2" fill="#1E293B" />
      <circle cx="35" cy="59.5" r="3.2" fill="#1E293B" />
      <circle cx="43" cy="57" r="3.2" fill="#1E293B" />
      {/* Wrench leaning on the chair */}
      <g transform="translate(48 34) rotate(24)">
        <rect x="-2.6" y="-4" width="5.2" height="21" rx="2.6" fill="#CBD5E1" />
        <path d="M-7.5 -12 A8.5 8.5 0 1 1 7.5 -12 L2.6 -4.5 L0 -9.5 L-2.6 -4.5 Z" fill="#CBD5E1" />
        <line x1="-1.2" y1="0" x2="-1.2" y2="14" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.85" />
      </g>
      <Spark x={50} y={12} s={5.5} color="#F59E0B" />
      <Hi cx={17} cy={14} rx={4} ry={6} op={0.4} />
    </g>
  ),

  ending_lottery_winner: (fill) => (
    <g>
      <line x1="44" y1="21" x2="50" y2="14" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <circle cx="51" cy="13" r="4" fill="#F59E0B" />
      <rect x="13" y="11" width="32" height="36" rx="11" fill={fill('red')} />
      <circle cx="19" cy="16" r="2.2" fill="#FDE047" strokeWidth="1.3" />
      <circle cx="29" cy="14" r="2.2" fill="#FDE047" strokeWidth="1.3" />
      <circle cx="39" cy="16" r="2.2" fill="#FDE047" strokeWidth="1.3" />
      <rect x="18" y="19" width="22" height="14" rx="4" fill="#FFF7E0" />
      <polygon points="24,21.5 27,26 24,30.5 21,26" fill="#F59E0B" strokeWidth="1.5" />
      <polygon points="29,21.5 32,26 29,30.5 26,26" fill="#14B8A6" strokeWidth="1.5" />
      <polygon points="34,21.5 37,26 34,30.5 31,26" fill="#EC4899" strokeWidth="1.5" />
      <rect x="18" y="36" width="22" height="6" rx="3" fill="#FDE047" strokeWidth="1.6" />
      <circle cx="23" cy="39" r="1.4" fill="#B91C46" stroke="none" />
      <circle cx="29" cy="39" r="1.4" fill="#B91C46" stroke="none" />
      <circle cx="35" cy="39" r="1.4" fill="#B91C46" stroke="none" />
      <rect x="15" y="46" width="28" height="7" rx="3.5" fill="#991B1B" />
      <circle cx="22" cy="52" r="4" fill="#F59E0B" />
      <circle cx="30" cy="53" r="4" fill="#FDE047" />
      <circle cx="38" cy="52" r="4" fill="#F59E0B" />
      <Spark x={10} y={24} s={6} color="#FACC15" />
      <Spark x={52} y={32} s={5} color="#FACC15" />
      <Hi cx={21} cy={18} rx={5} ry={2.2} op={0.45} />
    </g>
  ),
};
