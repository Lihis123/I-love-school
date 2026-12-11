import type { ArtPiece } from './gameArtCore';
import { Bolt, BookClosed, Can, Flask, Hi, OpenBook, Pencil, Sh, Spark, gearPoints, starPoints } from './gameArtCore';

export const MANIFEST_B: Record<string, ArtPiece> = {
  item_energy_drink: (fill) => (
    <>
      <Can body={fill('teal')} band={fill('yellow')} symbol={<Bolt x={32} y={31} s={1.05} />} />
      <path d="M7 27 H14 M5 36 H13 M50 23 H57" fill="none" stroke="#38BDF8" strokeWidth="1.6" />
      <circle cx="52" cy="45" r="2.4" fill={fill('sky')} strokeWidth="1.4" />
      <circle cx="10" cy="47" r="1.8" fill={fill('sky')} strokeWidth="1.4" />
      <Spark x={11} y={16} s={5} color="#38BDF8" />
      <Spark x={54} y={34} s={4} />
    </>
  ),
  item_cheat_sheet: (fill) => (
    <>
      <path d="M15 7 L47 10 L54 23 L50 38 L54 52 L35 57 L16 54 L10 40 L12 22 Z" fill={fill('cream')} />
      <path d="M10 40 L27 36 M27 36 L35 57 M50 38 L38 45 M12 22 L28 27 L54 23" fill="none" stroke="#CBD5E1" strokeWidth="1.6" />
      <g fill="none" stroke="#64748B" strokeWidth="1.6">
        <path d="M18 16 H42 M18 22 H36 M22 41 H44 M21 47 H39" />
        <path d="M19 31 q3 -4 6 0 t6 0 t6 0 M38 14 l5 5 M43 14 l-5 5" />
        <path d="M20 52 q4 -3 8 0 t8 0" />
      </g>
      <polygon points="38,57 54,52 44,43" fill={fill('yellow')} strokeWidth="1.6" />
      <Spark x={54} y={11} s={5} color="#F59E0B" />
    </>
  ),
  item_apple: (fill) => (
    <>
      <path d="M32 21 Q33 11 39 7 L42 10 Q37 14 36 22 Z" fill={fill('brown')} />
      <path d="M36 15 Q46 5 55 11 Q49 22 37 19 Z" fill={fill('green')} />
      <path d="M38 17 Q45 12 52 12" fill="none" stroke="#166534" strokeWidth="1.6" />
      <path d="M32 22 C26 13 11 16 10 30 C9 44 17 56 25 56 C28 56 30 53 32 53 C34 53 36 56 39 56 C47 56 55 44 54 30 C53 16 38 13 32 22 Z" fill={fill('red')} />
      <Sh d="M41 47 Q51 41 53 30 Q53 47 43 55 Q39 51 41 47 Z" op={0.18} />
      <Hi cx={21} cy={29} rx={5} ry={9} rot={18} op={0.55} />
      <path d="M24 50 Q32 54 40 50" fill="none" stroke="#7F1D1D" strokeWidth="1.6" />
    </>
  ),
  item_candy: (fill) => (
    <>
      <path d="M20 23 L7 15 L12 32 L7 49 L20 41 Z" fill={fill('pink')} />
      <path d="M44 23 L57 15 L52 32 L57 49 L44 41 Z" fill={fill('pink')} />
      <g fill="none" stroke="#BE185D" strokeWidth="1.6">
        <path d="M17 27 L11 32 L17 37 M47 27 L53 32 L47 37" />
      </g>
      <ellipse cx="32" cy="32" rx="14" ry="12" fill={fill('red')} />
      <path d="M23 25 Q32 20 41 25 M23 39 Q32 44 41 39" fill="none" stroke="#FECDD3" strokeWidth="1.6" />
      <Hi cx={26} cy={27} rx={4} ry={2.4} op={0.65} />
      <Spark x={12} y={10} s={4.5} color="#EC4899" />
      <Spark x={53} y={54} s={4} color="#EC4899" />
    </>
  ),
  item_salmiakki: (fill) => (
    <>
      <g fill="#111827">
        <polygon points="20,20 27,28 20,36 13,28" />
        <polygon points="32,13 40,22 32,31 24,22" />
        <polygon points="44,20 51,28 44,36 37,28" />
        <polygon points="26,28 32,35 26,42 20,35" />
        <polygon points="38,28 44,35 38,42 32,35" />
      </g>
      <g fill="#FFFFFF" stroke="none" opacity="0.75">
        <circle cx="30" cy="19" r="1.6" /><circle cx="42" cy="25" r="1.4" /><circle cx="18" cy="25" r="1.4" />
      </g>
      <path d="M11 38 H53 C51 50 43 57 32 57 C21 57 13 50 11 38 Z" fill={fill('blue')} />
      <rect x="9" y="35" width="46" height="5" rx="2.5" fill={fill('sky')} strokeWidth="1.6" />
      <Hi cx={21} cy={47} rx={6} ry={2.4} op={0.4} />
    </>
  ),
  item_chewing_gum: (fill) => (
    <>
      <g transform="rotate(-18 13 38)">
        <rect x="9" y="27" width="8" height="21" rx="3" fill="#FFFFFF" />
        <path d="M11 33 H15 M11 39 H15 M11 45 H15" fill="none" stroke="#EC4899" strokeWidth="1.6" />
      </g>
      <g transform="rotate(-8 30 34)">
        <rect x="15" y="17" width="31" height="34" rx="6" fill={fill('pink')} />
        <g fill="#FFFFFF" strokeWidth="1.6">
          <rect x="19" y="21" width="7" height="26" rx="2" />
          <rect x="27" y="21" width="7" height="26" rx="2" />
          <rect x="35" y="21" width="7" height="26" rx="2" />
        </g>
        <rect x="15" y="29" width="31" height="8" fill={fill('red')} stroke="none" opacity="0.9" />
        <path d="M20 33 H41" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
        <Hi cx={22} cy={22} rx={3} ry={8} rot={8} op={0.45} />
      </g>
      <circle cx="48" cy="15" r="9" fill="#FBCFE8" />
      <Hi cx={45} cy={12} rx={3.2} ry={1.8} op={0.8} />
      <path d="M42 22 Q44 27 41 31" fill="none" stroke="#EC4899" strokeWidth="1.6" />
    </>
  ),
  item_milk_carton: (fill) => (
    <>
      <polygon points="20,24 32,11 44,24" fill={fill('cream')} />
      <polygon points="32,11 44,24 36,24 32,17" fill={fill('sky')} strokeWidth="1.6" />
      <rect x="20" y="24" width="24" height="30" fill="#FFFFFF" />
      <rect x="20" y="41" width="24" height="8" fill={fill('blue')} stroke="none" />
      <path d="M32 30 C28 35 28 39 32 41 C36 39 36 35 32 30 Z" fill={fill('sky')} strokeWidth="1.6" />
      <circle cx="26" cy="38" r="1.6" fill={fill('sky')} stroke="none" />
      <circle cx="38" cy="38" r="1.6" fill={fill('sky')} stroke="none" />
      <path d="M20 24 L32 11 L44 24 M27 17 H37" fill="none" strokeWidth="1.6" />
      <Hi cx={25} cy={30} rx={2.2} ry={7} rot={0} op={0.5} />
      <Spark x={52} y={16} s={5} color="#38BDF8" />
    </>
  ),
  item_correction_tape: (fill) => (
    <>
      <path d="M12 23 C12 14 20 9 29 12 L49 23 C56 27 55 36 48 39 L25 49 C14 52 10 36 12 23 Z" fill={fill('sky')} />
      <ellipse cx="28" cy="29" rx="11" ry="7" transform="rotate(-18 28 29)" fill="#FFFFFF" strokeWidth="1.6" />
      <ellipse cx="28" cy="29" rx="6" ry="3.4" transform="rotate(-18 28 29)" fill="#CBD5E1" strokeWidth="1.4" />
      <polygon points="48,30 57,36 48,40" fill="#FFFFFF" strokeWidth="1.6" />
      <path d="M16 17 Q24 12 34 14" fill="none" stroke="#0284C7" strokeWidth="1.6" />
      <Hi cx={20} cy={19} rx={4} ry={2} rot={-24} op={0.55} />
      <Spark x={16} y={52} s={4.5} color="#38BDF8" />
    </>
  ),
  item_bathroom_pass: (fill) => (
    <>
      {/* Pass card tilted behind the roll */}
      <g transform="rotate(9 42 34)">
        <rect x="32" y="18" width="22" height="30" rx="4" fill={fill('sky')} strokeWidth="2" />
        <circle cx="43" cy="28" r="4" fill="#FFFFFF" strokeWidth="1.6" />
        <path d="M37 38 L49 38 M37 43 L46 43" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      {/* Holder bar */}
      <path d="M10 22 H50" fill="none" stroke="#64748B" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="10" cy="22" r="3" fill={fill('silver')} strokeWidth="1.6" />
      <circle cx="50" cy="22" r="3" fill={fill('silver')} strokeWidth="1.6" />
      {/* Big toilet-paper roll */}
      <circle cx="26" cy="36" r="15" fill="#FFFFFF" strokeWidth="2.4" />
      <circle cx="26" cy="36" r="11" fill="none" stroke="#CBD5E1" strokeWidth="1.6" />
      <circle cx="26" cy="36" r="5" fill="#E2E8F0" strokeWidth="1.8" />
      <path d="M17 28 a11 11 0 0 1 8 -5" fill="none" stroke="#F1F5F9" strokeWidth="3.4" strokeLinecap="round" opacity="0.9" />
      {/* Hanging sheet with perforation */}
      <path d="M33 46 L44 49 L42 60 L31 57 Z" fill="#FFFFFF" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M32.5 52.5 L43 55.5" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
      <Spark x={54} y={12} s={4.5} color="#38BDF8" />
    </>
  ),
  item_cram_notes: (fill) => (
    <>
      <rect x="13" y="15" width="37" height="30" rx="3" transform="rotate(-6 31 30)" fill={fill('sky')} />
      <rect x="15" y="17" width="37" height="30" rx="3" transform="rotate(4 33 32)" fill={fill('cream')} />
      <rect x="14" y="16" width="37" height="30" rx="3" fill="#FFFFFF" />
      <g fill="none" stroke="#94A3B8" strokeWidth="1.6">
        <path d="M19 23 H42 M19 29 H46 M19 35 H36 M19 41 H43" />
        <path d="M38 20 l4 4 M42 20 l-4 4" stroke="#EF4444" />
      </g>
      <path d="M14 27 L51 27" fill="none" stroke="#FCA5A5" strokeWidth="1.6" strokeDasharray="4 3" />
      <circle cx="24" cy="37" r="6.5" fill="#FFFFFF" opacity="0.35" strokeWidth="2.2" />
      <circle cx="40" cy="37" r="6.5" fill="#FFFFFF" opacity="0.35" strokeWidth="2.2" />
      <path d="M30.5 36 Q32 33 33.5 36 M17.5 35 L14 32 M46.5 35 L50 32" fill="none" strokeWidth="2.2" />
      <Pencil x={42} y={50} rot={-25} body={fill('yellow')} len={16} />
      <Spark x={55} y={12} s={4.5} />
    </>
  ),
  item_chocolate_bar: (fill) => (
    <>
      <g transform="rotate(-10 32 32)">
        <polygon points="10,47 27,47 20,58 10,58" fill={fill('silver')} strokeWidth="1.6" />
        <path d="M18 16 H42 Q45 16 46 20 Q49 20 50 24 Q52 28 48 30 V42 Q48 48 42 48 H18 Q12 48 12 42 V22 Q12 16 18 16 Z" fill={fill('brown')} />
        <g fill="#92400E" strokeWidth="1.4">
          <rect x="17" y="21" width="8" height="8" rx="2" /><rect x="27" y="21" width="8" height="8" rx="2" /><rect x="37" y="21" width="8" height="8" rx="2" />
          <rect x="17" y="32" width="8" height="8" rx="2" /><rect x="27" y="32" width="8" height="8" rx="2" /><rect x="37" y="32" width="8" height="8" rx="2" />
        </g>
        <Hi cx={21} cy={20} rx={5} ry={2} op={0.35} />
      </g>
      <Spark x={52} y={12} s={5} color="#B45309" />
      <circle cx="12" cy="14" r="1.8" fill="#92400E" stroke="none" />
      <circle cx="55" cy="22" r="1.6" fill="#92400E" stroke="none" />
    </>
  ),
  item_crib_eraser: (fill) => (
    <>
      <g transform="rotate(-10 32 32)">
        <rect x="10" y="17" width="44" height="30" rx="3" fill={fill('cream')} />
        <g fill="none" stroke="#94A3B8" strokeWidth="1.6">
          <path d="M16 25 H34 M16 31 H29 M16 40 H38" />
          <path d="M42 24 l4 4 M46 24 l-4 4 M40 38 q3 -3 6 0 t6 0" stroke="#EF4444" />
        </g>
      </g>
      <Pencil x={32} y={33} rot={-8} body="#F9A8D4" len={42} />
      <g transform="rotate(-8 32 33)" fill="none" stroke="#BE185D" strokeWidth="1.6">
        <path d="M17 31 H29 M20 35 H31 M36 31 q3 3 6 0 M37 35 h6" />
      </g>
      <Spark x={54} y={12} s={4.5} color="#EC4899" />
      <Spark x={10} y={52} s={4} />
    </>
  ),
  item_coffee_thermos: (fill) => (
    <>
      <g fill="none" stroke="#94A3B8" strokeWidth="1.6">
        <path d="M24 12 Q21 8 24 5 M32 12 Q29 8 32 5 M40 12 Q37 8 40 5" />
      </g>
      <rect x="24" y="14" width="16" height="10" rx="3" fill={fill('silver')} />
      <rect x="27" y="24" width="10" height="4" fill={fill('dark')} strokeWidth="1.4" />
      <rect x="20" y="28" width="24" height="27" rx="7" fill={fill('teal')} />
      <rect x="20" y="38" width="24" height="6" fill={fill('cream')} stroke="none" />
      <path d="M44 33 Q53 37 44 46" fill="none" strokeWidth="2.6" />
      <path d="M27 41 h10 l-2 6 h-6 Z" fill={fill('red')} strokeWidth="1.4" />
      <Hi cx={25} cy={34} rx={2.2} ry={7} rot={0} op={0.5} />
      <Sh d="M20 48 Q32 54 44 48 L44 49 a7 7 0 0 1 -7 6 H27 a7 7 0 0 1 -7 -6 Z" op={0.18} />
    </>
  ),
  event_classroom: (fill) => (
    <>
      <line x1="32" y1="4" x2="32" y2="12" stroke="#64748B" strokeWidth="2.4" />
      <polygon points="32,4 43,7 32,10" fill={fill('red')} strokeWidth="1.6" />
      <polygon points="8,25 32,11 56,25" fill={fill('red')} />
      <rect x="14" y="25" width="36" height="27" fill={fill('cream')} />
      <circle cx="32" cy="30" r="5" fill="#FFFFFF" strokeWidth="1.6" />
      <path d="M32 30 V26 M32 30 L35 32" fill="none" strokeWidth="1.6" />
      <g fill={fill('sky')} strokeWidth="1.6">
        <rect x="17" y="36" width="7" height="8" rx="1" />
        <rect x="40" y="36" width="7" height="8" rx="1" />
      </g>
      <path d="M20 37 V43 M43 37 V43 M17 40 H24 M40 40 H47" fill="none" stroke="#0284C7" strokeWidth="1.4" />
      <rect x="28" y="39" width="8" height="13" rx="3" fill={fill('brown')} />
      <circle cx="34" cy="46" r="1.3" fill={fill('gold')} stroke="none" />
      <rect x="23" y="52" width="18" height="4" rx="1" fill={fill('silver')} strokeWidth="1.4" />
      <Sh d="M38 12 L56 25 L42 25 Z" op={0.14} />
    </>
  ),
  event_food: (fill) => (
    <>
      <g fill="none" stroke="#94A3B8" strokeWidth="1.6">
        <path d="M24 13 Q21 9 24 6 M40 13 Q37 9 40 6" />
      </g>
      <ellipse cx="32" cy="52" rx="23" ry="6" fill={fill('sky')} />
      <ellipse cx="32" cy="50" rx="16" ry="3.6" fill="#FFFFFF" strokeWidth="1.6" />
      <ellipse cx="32" cy="46" rx="19" ry="7" fill={fill('orange')} />
      <ellipse cx="32" cy="38" rx="18" ry="7" fill={fill('yellow')} />
      <ellipse cx="32" cy="30" rx="17" ry="7" fill={fill('orange')} />
      <path d="M18 27 Q32 19 46 27 Q48 33 41 33 Q39 29 35 32 Q31 35 27 32 Q20 33 18 27 Z" fill="#92400E" strokeWidth="1.6" />
      <path d="M22 32 V37 M42 32 V36" fill="none" stroke="#92400E" strokeWidth="2.2" />
      <g transform="rotate(-12 32 20)">
        <rect x="26" y="15" width="12" height="8" rx="2" fill={fill('yellow')} strokeWidth="1.6" />
      </g>
      <Hi cx={24} cy={34} rx={5} ry={2} op={0.35} />
      <Spark x={55} y={18} s={4.5} />
    </>
  ),
  event_snow: (fill) => (
    <>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a} 32 32)`}>
          <line x1="32" y1="32" x2="32" y2="10" strokeWidth="2.6" />
          <path d="M32 16 L26 11 M32 16 L38 11 M32 23 L27 18 M32 23 L37 18" fill="none" strokeWidth="1.8" />
        </g>
      ))}
      <polygon points="32,27 36,30 36,34 32,37 28,34 28,30" fill={fill('sky')} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="2" fill="#FFFFFF" stroke="none" />
      <g fill="#7DD3FC" stroke="none">
        <circle cx="9" cy="10" r="2" /><circle cx="56" cy="13" r="1.7" /><circle cx="10" cy="54" r="1.7" /><circle cx="55" cy="52" r="2.2" />
      </g>
    </>
  ),
  event_music: (fill) => (
    <>
      <g stroke="#64748B" strokeWidth="1.6">
        <path d="M8 20 H56 M8 24 H56 M8 28 H56 M8 32 H56 M8 36 H56" />
      </g>
      <line x1="10" y1="20" x2="10" y2="36" strokeWidth="2.2" />
      <path d="M17 13 Q9 19 13 25 Q17 30 13 35 Q11 41 16 42 Q22 42 20 36 Q19 31 21 27" fill="none" stroke={fill('purple')} strokeWidth="2.2" />
      <ellipse cx="18" cy="34" rx="5" ry="3.6" transform="rotate(-20 18 34)" fill={fill('dark')} strokeWidth="1.4" />
      <line x1="22.5" y1="20" x2="22.5" y2="34" strokeWidth="2.4" />
      <ellipse cx="34" cy="30" rx="5" ry="3.6" transform="rotate(-20 34 30)" fill={fill('purple')} strokeWidth="1.4" />
      <line x1="38.5" y1="16" x2="38.5" y2="30" strokeWidth="2.4" />
      <ellipse cx="46" cy="27" rx="5" ry="3.6" transform="rotate(-20 46 27)" fill={fill('dark')} strokeWidth="1.4" />
      <line x1="50.5" y1="15" x2="50.5" y2="27" strokeWidth="2.4" />
      <polygon points="38.5,16 50.5,15 50.5,20 38.5,21" fill={fill('dark')} strokeWidth="1.4" />
      <Spark x={53} y={10} s={4.5} color="#A855F7" />
      <circle cx="28" cy="43" r="2" fill={fill('purple')} stroke="none" />
      <circle cx="44" cy="46" r="1.7" fill={fill('pink')} stroke="none" />
    </>
  ),
  event_sports: (fill) => (
    <>
      <defs>
        <clipPath id="soccerClipB"><circle cx="32" cy="32" r="20" /></clipPath>
      </defs>
      <circle cx="32" cy="32" r="20" fill="#FFFFFF" />
      <g clipPath="url(#soccerClipB)">
        <polygon points="32,23 40,29 37,38 27,38 24,29" fill="#1F2937" strokeWidth="1.6" />
        <g fill="#1F2937" strokeWidth="1.4">
          <polygon points="32,3 41,9 37,18 27,18 23,9" />
          <polygon points="5,32 15,36 18,45 10,52 4,42" />
          <polygon points="59,32 49,36 46,45 54,52 60,42" />
          <polygon points="20,61 27,50 37,50 44,61" />
        </g>
        <g fill="none" stroke="#1F2937" strokeWidth="1.6">
          <path d="M32 23 V18 M24 29 L18 33 M40 29 L46 33 M27 38 L31 50 M37 38 L33 50" />
        </g>
      </g>
      <circle cx="32" cy="32" r="20" fill="none" />
      <Hi cx={24} cy={20} rx={6} ry={3} op={0.5} />
      <path d="M8 57 Q20 54 32 57 T56 57" fill="none" stroke={fill('green')} strokeWidth="2.2" />
    </>
  ),
  event_craft: (fill) => (
    <>
      <g transform="rotate(-6 32 30)">
        <path d="M9 17 H40 V28 L37 31 L34 28 L31 31 L28 28 L25 31 L22 28 L19 31 L16 28 L13 31 L9 28 Z" fill={fill('silver')} />
        <path d="M39 15 H49 Q56 15 55 24 Q54 33 47 32 H39 V23" fill={fill('brown')} />
        <ellipse cx="47" cy="24" rx="3.4" ry="4.4" fill={fill('cream')} strokeWidth="1.5" />
        <circle cx="15" cy="22" r="1.7" fill={fill('dark')} stroke="none" />
        <circle cx="33" cy="22" r="1.7" fill={fill('dark')} stroke="none" />
      </g>
      <circle cx="20" cy="36" r="1.6" fill={fill('wood')} stroke="none" />
      <circle cx="32" cy="38" r="1.4" fill={fill('wood')} stroke="none" />
      <circle cx="43" cy="36" r="1.6" fill={fill('wood')} stroke="none" />
      <rect x="8" y="40" width="48" height="13" rx="2" fill={fill('wood')} />
      <g fill="none" stroke="#92400E" strokeWidth="1.6">
        <path d="M12 45 Q28 42 52 46 M12 50 Q30 47 45 50" />
        <circle cx="17" cy="46" r="2.4" />
      </g>
      <Hi cx={22} cy={43} rx={7} ry={1.8} op={0.35} />
      <Spark x={54} y={12} s={4.5} color="#B45309" />
    </>
  ),
  event_bus: (fill) => (
    <>
      <circle cx="5" cy="51" r="2" fill="#CBD5E1" strokeWidth="1.2" />
      <circle cx="9" cy="55" r="1.5" fill="#CBD5E1" strokeWidth="1.2" />
      <rect x="7" y="17" width="50" height="27" rx="7" fill={fill('yellow')} />
      <rect x="11" y="21" width="8" height="11" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <rect x="21" y="21" width="8" height="11" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <rect x="31" y="21" width="7" height="11" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <rect x="45" y="21" width="9" height="12" rx="2" fill={fill('sky')} strokeWidth="1.6" />
      <rect x="39" y="21" width="5" height="21" fill={fill('orange')} strokeWidth="1.5" />
      <rect x="9" y="37" width="46" height="4" fill={fill('orange')} stroke="none" />
      <circle cx="53" cy="40" r="2.6" fill={fill('cream')} strokeWidth="1.5" />
      <path d="M51 35 V39 M54 35 V39" fill="none" strokeWidth="1.5" />
      <path d="M20 44 Q18 50 18 52 M44 44 Q42 50 44 52" fill="none" strokeWidth="1.6" />
      <circle cx="18" cy="47" r="6" fill={fill('dark')} />
      <circle cx="44" cy="47" r="6" fill={fill('dark')} />
      <circle cx="18" cy="47" r="2.4" fill={fill('silver')} strokeWidth="1.3" />
      <circle cx="44" cy="47" r="2.4" fill={fill('silver')} strokeWidth="1.3" />
      <rect x="51" y="43" width="7" height="4" rx="2" fill={fill('silver')} strokeWidth="1.4" />
      <path d="M54 20 L58 23" fill="none" strokeWidth="2" />
      <path d="M7 57 H57" fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="6 5" />
    </>
  ),
  event_phone: (fill) => (
    <>
      <path d="M8 17 Q14 10 21 17 M11 22 Q15 17 19 22" fill="none" stroke={fill('teal')} strokeWidth="1.8" />
      <rect x="20" y="8" width="24" height="48" rx="6" fill={fill('dark')} />
      <rect x="23" y="15" width="18" height="34" rx="3" fill={fill('mint')} strokeWidth="1.5" />
      <rect x="24" y="33" width="12" height="3.4" rx="1.7" fill={fill('teal')} stroke="none" opacity="0.8" />
      <rect x="24" y="39" width="15" height="3.4" rx="1.7" fill={fill('teal')} stroke="none" opacity="0.55" />
      <rect x="24" y="45" width="9" height="3.4" rx="1.7" fill={fill('teal')} stroke="none" opacity="0.8" />
      <polygon points="37,29 44,29 37,36" fill="#FFFFFF" strokeWidth="1.6" />
      <rect x="31" y="14" width="24" height="15" rx="6" fill="#FFFFFF" strokeWidth="1.6" />
      <g fill="#64748B" stroke="none">
        <circle cx="39" cy="21.5" r="1.9" /><circle cx="43.5" cy="21.5" r="1.9" /><circle cx="48" cy="21.5" r="1.9" />
      </g>
      <path d="M28 12 H36" fill="none" stroke="#CBD5E1" strokeWidth="1.8" />
      <circle cx="32" cy="52.5" r="2.4" fill={fill('silver')} strokeWidth="1.3" />
      <Spark x={53} y={38} s={4.5} color="#14B8A6" />
    </>
  ),
  event_chem: (fill) => (
    <>
      <g transform="rotate(-10 14 30)">
        <rect x="11" y="15" width="6" height="24" rx="3" fill={fill('sky')} strokeWidth="1.6" />
        <rect x="11" y="29" width="6" height="8" rx="2" fill={fill('pink')} stroke="none" />
      </g>
      <g transform="rotate(10 51 30)">
        <rect x="48" y="15" width="6" height="24" rx="3" fill={fill('sky')} strokeWidth="1.6" />
        <rect x="48" y="29" width="6" height="8" rx="2" fill={fill('yellow')} stroke="none" />
      </g>
      <Flask liquid={fill('green')} x={32} y={33} s={1} />
      <circle cx="24" cy="8" r="2.4" fill={fill('sky')} strokeWidth="1.3" />
      <circle cx="41" cy="6" r="1.8" fill={fill('mint')} strokeWidth="1.3" />
      <circle cx="47" cy="14" r="2.7" fill={fill('sky')} strokeWidth="1.3" />
      <path d="M8 56 H56" fill="none" stroke={fill('brown')} strokeWidth="2.6" />
      <Spark x={54} y={47} s={4.5} color="#22C55E" />
    </>
  ),
  event_party: (fill) => (
    <>
      <path d="M22 33 V44 Q32 51 42 44 V33 Q32 40 22 33 Z" fill="#475569" />
      <polygon points="32,17 57,30 32,43 7,30" fill="#334155" />
      <polygon points="32,20 50,30 32,40 14,30" fill="none" stroke="#64748B" strokeWidth="1.5" />
      <circle cx="32" cy="30" r="3" fill={fill('gold')} strokeWidth="1.5" />
      <path d="M32 30 Q46 32 53 31 V40" fill="none" stroke={fill('gold')} strokeWidth="2.4" />
      <path d="M49 40 H57 L54 47 H50 Z" fill={fill('gold')} strokeWidth="1.6" />
      <path d="M51 47 L50 52 M54 47 L54 52 M56 46 L57 51" fill="none" stroke="#B45309" strokeWidth="1.5" />
      <g strokeWidth="1.4">
        <rect x="9" y="9" width="6" height="3" rx="1" transform="rotate(-24 12 10)" fill={fill('pink')} />
        <rect x="47" y="8" width="6" height="3" rx="1" transform="rotate(20 50 9)" fill={fill('teal')} />
        <circle cx="17" cy="52" r="2.2" fill={fill('yellow')} />
        <circle cx="49" cy="55" r="2" fill={fill('red')} />
        <rect x="7" y="44" width="5" height="3" rx="1" transform="rotate(30 9 45)" fill={fill('blue')} />
      </g>
      <Spark x={57} y={17} s={4.5} />
    </>
  ),
  hustle_recess: (fill) => (
    <>
      <circle cx="32" cy="13" r="8.5" fill={fill('gold')} />
      <polygon points={starPoints(32, 13, 4.6, 2)} fill={fill('cream')} strokeWidth="1.4" />
      <path d="M32 5 V21" fill="none" stroke="#B45309" strokeWidth="1.4" opacity="0.55" />
      <path d="M18 31 Q32 39 46 31 L48 41 Q46 53 35 53 H26 Q15 48 18 31 Z" fill="#FCD7B0" />
      <ellipse cx="24" cy="40" rx="6" ry="4" transform="rotate(-28 24 40)" fill="#FCD7B0" strokeWidth="1.6" />
      <g fill="none" stroke="#92400E" strokeWidth="1.6">
        <path d="M24 43 Q32 39 40 43 M25 49 Q32 45 39 49 M20 36 Q18 42 21 47" />
      </g>
      <polygon points="6,28 19,26 20,39 7,42" fill={fill('blue')} />
      <polygon points="16,26 20,27 20,40 16,39" fill="#FFFFFF" strokeWidth="1.5" />
      <polygon points="58,28 45,26 44,39 57,42" fill={fill('purple')} />
      <polygon points="48,26 44,27 44,40 48,39" fill="#FFFFFF" strokeWidth="1.5" />
      <path d="M26 24 L29 20 M38 24 L35 20" fill="none" stroke={fill('gold')} strokeWidth="2" />
      <Spark x={10} y={14} s={4.5} />
      <Spark x={54} y={13} s={4} />
    </>
  ),
  diploma_doc: (fill) => (
    <>
      <g transform="rotate(-14 32 34)">
        <rect x="11" y="26" width="42" height="15" rx="7" fill={fill('cream')} />
        <ellipse cx="11" cy="33.5" rx="6" ry="7.5" fill="#F5D48B" strokeWidth="1.8" />
        <ellipse cx="11" cy="33.5" rx="3" ry="4" fill="none" stroke="#B45309" strokeWidth="1.5" />
        <path d="M19 31 H50 M19 36 H50" fill="none" stroke="#D6A94B" strokeWidth="1.6" />
        <rect x="29" y="24.5" width="7" height="18" rx="2" fill={fill('red')} strokeWidth="1.6" />
        <polygon points="28,40 31,40 29,50 27,46" fill={fill('red')} strokeWidth="1.4" />
        <polygon points="37,40 34,40 36,50 38,46" fill={fill('red')} strokeWidth="1.4" />
        <circle cx="32.5" cy="45" r="6" fill={fill('gold')} strokeWidth="1.6" />
        <polygon points={starPoints(32.5, 45, 3, 1.4)} fill={fill('cream')} strokeWidth="1" />
        <Hi cx={22} cy={29.5} rx={7} ry={1.8} op={0.5} />
      </g>
      <Spark x={52} y={12} s={5} />
      <Spark x={10} y={16} s={4} color="#EF4444" />
    </>
  ),
  summer_school: (fill) => (
    <>
      <polygon points={gearPoints(32, 22, 20, 14)} fill={fill('orange')} />
      <circle cx="32" cy="22" r="13" fill={fill('yellow')} />
      <rect x="20" y="19" width="9" height="6" rx="3" fill="#0F172A" strokeWidth="1.5" />
      <rect x="35" y="19" width="9" height="6" rx="3" fill="#0F172A" strokeWidth="1.5" />
      <path d="M29 21.5 H35 M20 21 L14 18 M44 21 L50 18" fill="none" stroke="#0F172A" strokeWidth="2" />
      <path d="M27 28 Q32 32 37 28" fill="none" stroke="#92400E" strokeWidth="1.8" />
      <circle cx="22" cy="27" r="2.4" fill="#F9A8D4" stroke="none" opacity="0.75" />
      <circle cx="42" cy="27" r="2.4" fill="#F9A8D4" stroke="none" opacity="0.75" />
      <g transform="translate(11.2 25) scale(0.65)">
        <OpenBook cover={fill('red')} />
      </g>
      <Spark x={8} y={12} s={4.5} color="#F97316" />
      <Spark x={56} y={14} s={4} color="#F97316" />
    </>
  ),
  held_back: (fill) => (
    <>
      <rect x="13" y="13" width="38" height="41" rx="5" fill={fill('cream')} />
      <rect x="13" y="13" width="38" height="9" rx="4" fill={fill('red')} strokeWidth="1.6" />
      <rect x="20.5" y="6" width="3" height="11" rx="1.5" fill={fill('silver')} strokeWidth="1.4" />
      <rect x="40.5" y="6" width="3" height="11" rx="1.5" fill={fill('silver')} strokeWidth="1.4" />
      <g stroke="#CBD5E1" strokeWidth="1.5">
        <path d="M22 22 V54 M32 22 V54 M42 22 V54 M13 34 H51 M13 44 H51" />
      </g>
      <g fill="#EF4444" stroke="none">
        <circle cx="17.5" cy="28" r="1.6" /><circle cx="46.5" cy="39" r="1.6" /><circle cx="27" cy="49" r="1.6" />
      </g>
      <path d="M22 33 A11 11 0 0 1 40 31" fill="none" stroke={fill('purple')} strokeWidth="2.8" />
      <polygon points="40,25 45.5,32 38,33" fill={fill('purple')} strokeWidth="1.4" />
      <path d="M42 45 A11 11 0 0 1 24 47" fill="none" stroke={fill('teal')} strokeWidth="2.8" />
      <polygon points="24,53 18.5,46 26,45" fill={fill('teal')} strokeWidth="1.4" />
      <circle cx="32" cy="39" r="2.2" fill={fill('dark')} stroke="none" />
      <Sh d="M13 47 Q32 54 51 47 V49 a5 5 0 0 1 -5 5 H18 a5 5 0 0 1 -5 -5 Z" op={0.12} />
    </>
  ),
  shop_cart: (fill) => (
    <>
      <g transform="translate(1 6) scale(0.38)">
        <BookClosed cover={fill('red')} dark="#991B1B" />
      </g>
      <circle cx="28" cy="16" r="6" fill={fill('red')} />
      <path d="M28 11 Q29 7 32 6 L33 8 Q31 10 31 12 Z" fill={fill('brown')} strokeWidth="1.3" />
      <path d="M30 10 Q34 6 37 8 Q35 12 31 11 Z" fill={fill('green')} strokeWidth="1.3" />
      <Hi cx={26} cy={14} rx={2} ry={1.2} op={0.7} />
      <g transform="rotate(8 43 17)">
        <rect x="37" y="10" width="12" height="14" rx="2" fill={fill('teal')} />
        <path d="M40 16 H46 M40 20 H44" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
      </g>
      <path d="M11 23 H45 L41 42 H16 Z" fill={fill('sky')} opacity="0.5" />
      <g fill="none" stroke="#0284C7" strokeWidth="1.6">
        <path d="M19 23 L21 42 M27 23 L28 42 M35 23 L34 42 M42 23 L38 42" />
        <path d="M13.5 30 H43.5 M15 36 H42" />
      </g>
      <rect x="9" y="21" width="38" height="4" rx="2" fill={fill('silver')} strokeWidth="1.5" />
      <path d="M45 23 L54 19" fill="none" strokeWidth="3" />
      <path d="M52 20 L57 18" fill="none" stroke={fill('red')} strokeWidth="3.2" />
      <path d="M20 42 L18 50 M38 42 L40 50 M18 50 H40" fill="none" strokeWidth="2.4" />
      <circle cx="18" cy="52" r="5" fill={fill('dark')} />
      <circle cx="40" cy="52" r="5" fill={fill('dark')} />
      <circle cx="18" cy="52" r="2" fill={fill('silver')} strokeWidth="1.2" />
      <circle cx="40" cy="52" r="2" fill={fill('silver')} strokeWidth="1.2" />
    </>
  ),
  shady_dealer: (fill) => (
    <>
      <path d="M32 7 C18 7 11 19 12 33 C13 48 21 57 32 57 C43 57 51 48 52 33 C53 19 46 7 32 7 Z" fill="#334155" />
      <ellipse cx="32" cy="32" rx="12.5" ry="14.5" fill="#FCD7B0" />
      <path d="M20 24 Q32 13 44 24" fill="none" stroke="#64748B" strokeWidth="1.6" />
      <path d="M13 30 Q15 44 22 52 M51 30 Q49 44 42 52" fill="none" stroke="#64748B" strokeWidth="1.6" />
      <rect x="20" y="28" width="9.5" height="6.4" rx="3" fill="#0F172A" strokeWidth="1.4" />
      <rect x="34.5" y="28" width="9.5" height="6.4" rx="3" fill="#0F172A" strokeWidth="1.4" />
      <path d="M29.5 30.5 H34.5 M32 34.5 V38" fill="none" stroke="#92400E" strokeWidth="1.7" />
      <path d="M26 43 Q33 46.5 39 42" fill="none" stroke="#92400E" strokeWidth="1.9" />
      <circle cx="19.5" cy="38" r="1.9" fill={fill('gold')} strokeWidth="1.2" />
      <path d="M19 42 Q32 57 45 42" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeDasharray="0.1 4.6" />
      <circle cx="32" cy="52.5" r="4.2" fill={fill('gold')} strokeWidth="1.5" />
      <polygon points={starPoints(32, 52.5, 2.4, 1.1)} fill={fill('cream')} strokeWidth="0.9" />
      <Spark x={55} y={13} s={4.5} color="#F59E0B" />
    </>
  ),
  room_classroom: (fill) => (
    <>
      <rect x="9" y="9" width="46" height="25" rx="3" fill={fill('wood')} />
      <rect x="12" y="12" width="40" height="19" rx="2" fill="#166534" strokeWidth="1.5" />
      <g fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.9">
        <path d="M16 18 H30 M16 23 H38 M16 28 H27" />
      </g>
      <polygon points="45,17.5 46.4,20.2 49.2,20.4 47,22.2 47.7,25 45,23.4 42.3,25 43,22.2 40.8,20.4 43.6,20.2" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
      <rect x="14" y="34" width="36" height="3" fill={fill('wood')} strokeWidth="1.3" />
      <rect x="20" y="32.6" width="6" height="1.8" fill="#FFFFFF" strokeWidth="1" />
      <rect x="34" y="32.6" width="6" height="1.8" fill={fill('sky')} strokeWidth="1" />
      <g transform="rotate(-4 28 40)">
        <rect x="21" y="37.5" width="13" height="5" rx="1" fill="#FFFFFF" strokeWidth="1.4" />
        <path d="M24 40 H31" fill="none" stroke="#94A3B8" strokeWidth="1.3" />
      </g>
      <circle cx="43" cy="39" r="4" fill={fill('red')} strokeWidth="1.5" />
      <path d="M43 36 Q44 33 46 33 L46.6 35 Q45 36 44.4 37.4 Z" fill={fill('brown')} strokeWidth="1.2" />
      <rect x="15" y="42" width="34" height="5" rx="2" fill={fill('wood')} />
      <rect x="19" y="47" width="26" height="7" fill={fill('brown')} strokeWidth="1.5" />
      <rect x="17" y="47" width="3.4" height="9" fill={fill('dark')} strokeWidth="1.3" />
      <rect x="43.6" y="47" width="3.4" height="9" fill={fill('dark')} strokeWidth="1.3" />
      <Hi cx={24} cy={43.6} rx={6} ry={1.4} op={0.35} />
    </>
  ),
  room_art_science: (fill) => (
    <>
      <Flask liquid={fill('purple')} x={43} y={30} s={0.78} />
      <circle cx="36" cy="9" r="2.2" fill={fill('sky')} strokeWidth="1.3" />
      <circle cx="50" cy="12" r="1.7" fill={fill('mint')} strokeWidth="1.3" />
      <path d="M27 29 C18 22 7 29 9 40 C11 52 21 58 31 56 C39 55 43 50 41 44 C44 36 37 26 27 29 Z" fill={fill('wood')} />
      <ellipse cx="22" cy="44" rx="5" ry="3.4" fill="#FFFFFF" opacity="0.55" strokeWidth="1.5" />
      <circle cx="16" cy="35" r="4" fill={fill('red')} strokeWidth="1.4" />
      <circle cx="28" cy="31" r="3.6" fill={fill('blue')} strokeWidth="1.4" />
      <circle cx="36" cy="39" r="3.4" fill={fill('yellow')} strokeWidth="1.4" />
      <circle cx="31" cy="51" r="3.4" fill={fill('green')} strokeWidth="1.4" />
      <circle cx="15" cy="48" r="2.8" fill={fill('purple')} strokeWidth="1.3" />
      <path d="M36 49 L49 35" fill="none" stroke={fill('brown')} strokeWidth="3" />
      <g transform="rotate(-45 51 33)">
        <rect x="48" y="30" width="6" height="5" fill={fill('silver')} strokeWidth="1.3" />
      </g>
      <polygon points="50,33 55,29 53,37" fill={fill('teal')} strokeWidth="1.4" />
      <Spark x={11} y={16} s={4.5} color="#A855F7" />
    </>
  ),
  room_woodshop: (fill) => (
    <>
      <g transform="rotate(28 32 32)">
        <path d="M8 27 H44 V34 L41 37 L38 34 L35 37 L32 34 L29 37 L26 34 L23 37 L20 34 L17 37 L14 34 L11 37 L8 34 Z" fill={fill('silver')} />
        <path d="M44 24 H52 Q57 25 56 33 Q55 40 48 39 H44 Z" fill={fill('brown')} />
        <ellipse cx="50" cy="32" rx="3" ry="4" fill={fill('cream')} strokeWidth="1.4" />
      </g>
      <g transform="rotate(-28 32 32)">
        <rect x="29" y="20" width="6" height="34" rx="3" fill={fill('wood')} />
        <path d="M19 13 Q9 14 8 23 Q13 20 19 21 Z" fill="#64748B" />
        <rect x="19" y="12" width="24" height="9" rx="2" fill="#64748B" />
        <rect x="39" y="12" width="5" height="9" fill={fill('silver')} strokeWidth="1.4" />
        <circle cx="31" cy="16.5" r="2" fill={fill('dark')} stroke="none" />
        <Hi cx={24} cy={14.5} rx={4} ry={1.4} op={0.5} />
      </g>
      <circle cx="14" cy="52" r="2" fill={fill('silver')} strokeWidth="1.3" />
      <circle cx="50" cy="54" r="1.7" fill={fill('silver')} strokeWidth="1.3" />
      <rect x="10" y="54" width="44" height="4" rx="1" fill={fill('wood')} strokeWidth="1.3" />
      <Spark x={56} y={10} s={4} color="#B45309" />
    </>
  ),
  room_music_bio: (fill) => (
    <>
      <g fill="none" strokeWidth="2.2">
        <path d="M16 12 C22 16 22 18 21 22 C20 26 12 26 16 30 C20 34 22 36 21 38 C20 42 12 42 16 46 C20 50 22 52 21 55" stroke={fill('purple')} />
        <path d="M34 12 C28 16 28 18 29 22 C30 26 38 26 34 30 C30 34 28 36 29 38 C30 42 38 42 34 46 C30 50 28 52 29 55" stroke={fill('teal')} />
      </g>
      <g stroke={fill('teal')} strokeWidth="2">
        <path d="M16 14 H34 M21 22 H29 M16 30 H34 M21 38 H29 M16 46 H34 M21 54 H29" />
      </g>
      <g strokeWidth="1.5">
        <circle cx="16" cy="14" r="3.2" fill={fill('purple')} /><circle cx="34" cy="14" r="3.2" fill={fill('teal')} />
        <circle cx="21" cy="22" r="3" fill={fill('purple')} /><circle cx="29" cy="22" r="3" fill={fill('teal')} />
        <circle cx="16" cy="30" r="3.2" fill={fill('purple')} /><circle cx="34" cy="30" r="3.2" fill={fill('teal')} />
        <circle cx="21" cy="38" r="3" fill={fill('purple')} /><circle cx="29" cy="38" r="3" fill={fill('teal')} />
        <circle cx="16" cy="46" r="3.2" fill={fill('purple')} /><circle cx="34" cy="46" r="3.2" fill={fill('teal')} />
        <circle cx="21" cy="54" r="3" fill={fill('purple')} /><circle cx="29" cy="54" r="3" fill={fill('teal')} />
      </g>
      <ellipse cx="42" cy="45" rx="6" ry="4.4" transform="rotate(-20 42 45)" fill={fill('dark')} strokeWidth="1.4" />
      <line x1="47.5" y1="24" x2="47.5" y2="45" strokeWidth="2.6" />
      <ellipse cx="53" cy="39" rx="4.4" ry="3.2" transform="rotate(-20 53 39)" fill={fill('purple')} strokeWidth="1.3" />
      <line x1="56.8" y1="21" x2="56.8" y2="39" strokeWidth="2.4" />
      <polygon points="47.5,24 56.8,21 56.8,26 47.5,29" fill={fill('dark')} strokeWidth="1.3" />
      <Spark x={42} y={12} s={4.5} color="#A855F7" />
    </>
  ),
  room_computer: (fill) => (
    <>
      <rect x="9" y="12" width="46" height="31" rx="4" fill="#334155" />
      <rect x="13" y="16" width="38" height="23" rx="2" fill="#0F172A" strokeWidth="1.4" />
      <g stroke="none">
        <circle cx="16.5" cy="19.5" r="1.4" fill="#F87171" />
        <circle cx="20.5" cy="19.5" r="1.4" fill="#FACC15" />
        <circle cx="24.5" cy="19.5" r="1.4" fill="#4ADE80" />
        <rect x="16" y="23" width="13" height="2.6" rx="1.3" fill="#2DD4BF" />
        <rect x="31" y="23" width="8" height="2.6" rx="1.3" fill="#F472B6" />
        <rect x="19" y="28" width="20" height="2.6" rx="1.3" fill="#2DD4BF" />
        <rect x="16" y="33" width="9" height="2.6" rx="1.3" fill="#FACC15" />
        <rect x="27" y="33" width="14" height="2.6" rx="1.3" fill="#38BDF8" />
      </g>
      <polygon points="27,43 37,43 40,49 24,49" fill={fill('silver')} strokeWidth="1.5" />
      <rect x="18" y="49" width="28" height="3.6" rx="1.8" fill="#475569" strokeWidth="1.4" />
      <rect x="15" y="53" width="34" height="5" rx="2" fill={fill('silver')} strokeWidth="1.4" />
      <path d="M20 55.5 H24 M28 55.5 H33 M37 55.5 H44" fill="none" stroke="#64748B" strokeWidth="1.4" />
      <ellipse cx="53" cy="55" rx="3.4" ry="2.4" fill="#FFFFFF" strokeWidth="1.3" />
      <Spark x={7} y={50} s={4} color="#38BDF8" />
    </>
  ),
  room_lockers: (fill) => (
    <>
      <rect x="10" y="10" width="44" height="42" rx="4" fill={fill('blue')} />
      <g fill={fill('sky')} strokeWidth="1.6">
        <rect x="13" y="13" width="11" height="36" rx="2" />
        <rect x="26.5" y="13" width="11" height="36" rx="2" />
        <rect x="40" y="13" width="11" height="36" rx="2" />
      </g>
      <g fill="none" stroke="#075985" strokeWidth="1.6">
        <path d="M15.5 20 H21.5 M15.5 23.5 H21.5 M15.5 27 H21.5" />
        <path d="M29 20 H35 M29 23.5 H35 M29 27 H35" />
        <path d="M42.5 20 H48.5 M42.5 23.5 H48.5 M42.5 27 H48.5" />
      </g>
      <g fill={fill('dark')} strokeWidth="1.2">
        <rect x="21" y="33" width="2.2" height="6" rx="1" />
        <rect x="34.5" y="33" width="2.2" height="6" rx="1" />
        <rect x="48" y="33" width="2.2" height="6" rx="1" />
      </g>
      <g fill="#FFFFFF" strokeWidth="1.3">
        <circle cx="18.5" cy="16.5" r="1.6" /><circle cx="32" cy="16.5" r="1.6" /><circle cx="45.5" cy="16.5" r="1.6" />
      </g>
      <rect x="12" y="52" width="40" height="4" fill={fill('dark')} strokeWidth="1.3" />
      <Hi cx={17} cy={30} rx={2} ry={10} rot={0} op={0.4} />
    </>
  ),
  room_library: (fill) => (
    <>
      <rect x="9" y="10" width="46" height="44" rx="3" fill={fill('brown')} />
      <rect x="12" y="13" width="40" height="38" fill="#FEF3C7" strokeWidth="1.5" />
      <rect x="12" y="25" width="40" height="3" fill={fill('brown')} strokeWidth="1.3" />
      <rect x="12" y="38" width="40" height="3" fill={fill('brown')} strokeWidth="1.3" />
      <g strokeWidth="1.4">
        <rect x="14" y="14" width="5" height="11" fill={fill('red')} />
        <rect x="20" y="14" width="6" height="11" fill={fill('blue')} />
        <rect x="27" y="15" width="5" height="10" fill={fill('green')} />
        <rect x="33" y="14" width="6" height="11" fill={fill('purple')} />
      </g>
      <g transform="rotate(12 43 25)">
        <rect x="40.5" y="14" width="5" height="11" fill={fill('yellow')} strokeWidth="1.4" />
      </g>
      <g strokeWidth="1.4">
        <rect x="15" y="28" width="6" height="10" fill={fill('teal')} />
        <rect x="22" y="27" width="5" height="11" fill={fill('orange')} />
        <rect x="29" y="28" width="6" height="10" fill={fill('red')} />
        <rect x="38" y="34.5" width="11" height="3.5" fill={fill('blue')} />
        <rect x="39" y="31" width="9" height="3.5" fill={fill('purple')} />
      </g>
      <g strokeWidth="1.4">
        <rect x="14" y="41" width="5" height="10" fill={fill('green')} />
        <rect x="20" y="41" width="6" height="10" fill={fill('yellow')} />
        <rect x="27" y="42" width="5" height="9" fill={fill('red')} />
        <rect x="33" y="41" width="6" height="10" fill={fill('blue')} />
      </g>
      <g transform="rotate(-12 45 51)">
        <rect x="42.5" y="41" width="5" height="10" fill={fill('purple')} strokeWidth="1.4" />
      </g>
      <Spark x={8} y={8} s={4} color="#B45309" />
    </>
  ),
  room_nurse: (fill) => (
    <>
      <path d="M24 22 V16 Q24 9 32 9 Q40 9 40 16 V22" fill="none" stroke="#475569" strokeWidth="3" />
      <rect x="11" y="22" width="42" height="30" rx="7" fill="#FFFFFF" />
      <path d="M11 31 H53" fill="none" stroke="#CBD5E1" strokeWidth="1.6" />
      <rect x="28" y="26.5" width="8" height="7" rx="2" fill={fill('silver')} strokeWidth="1.5" />
      <rect x="24" y="36" width="16" height="16" rx="3" fill={fill('red')} strokeWidth="1.6" />
      <path d="M30 38 H34 V42 H38 V46 H34 V50 H30 V46 H26 V42 H30 Z" fill="#FFFFFF" strokeWidth="1.3" />
      <path d="M18 36 V48 M46 36 V48" fill="none" stroke="#CBD5E1" strokeWidth="1.6" />
      <Hi cx={19} cy={27} rx={4} ry={2} op={0.6} />
      <Spark x={55} y={13} s={5} color="#EF4444" />
      <circle cx="9" cy="44" r="1.8" fill="#FCA5A5" stroke="none" />
    </>
  ),
  room_principal: (fill) => (
    <>
      <rect x="10" y="50" width="44" height="4" fill={fill('wood')} strokeWidth="1.4" />
      <rect x="7" y="54" width="50" height="4" fill={fill('silver')} strokeWidth="1.4" />
      <rect x="13" y="27" width="38" height="23" fill={fill('cream')} />
      <rect x="11" y="22" width="42" height="5" fill={fill('wood')} />
      <polygon points="32,8 56,22 8,22" fill={fill('cream')} />
      <polygon points="32,12 50,21 14,21" fill="none" stroke="#B45309" strokeWidth="1.6" />
      <polygon points={starPoints(32, 17.5, 3.4, 1.6)} fill={fill('gold')} strokeWidth="1.1" />
      <g fill="#FFFFFF" strokeWidth="1.4">
        <rect x="15" y="30" width="5" height="20" /><rect x="22" y="30" width="5" height="20" />
        <rect x="37" y="30" width="5" height="20" /><rect x="44" y="30" width="5" height="20" />
      </g>
      <g fill={fill('wood')} strokeWidth="1.2">
        <rect x="14" y="27" width="7" height="3" /><rect x="21" y="27" width="7" height="3" />
        <rect x="36" y="27" width="7" height="3" /><rect x="43" y="27" width="7" height="3" />
        <rect x="14" y="47" width="7" height="3" /><rect x="21" y="47" width="7" height="3" />
        <rect x="36" y="47" width="7" height="3" /><rect x="43" y="47" width="7" height="3" />
      </g>
      <rect x="28" y="35" width="8" height="15" rx="3" fill={fill('brown')} />
      <circle cx="34" cy="43" r="1.2" fill={fill('gold')} stroke="none" />
      <Hi cx={20} cy={18} rx={5} ry={1.8} op={0.4} />
    </>
  ),
  room_gym: (fill) => (
    <>
      <Spark x={10} y={12} s={5} color="#F97316" />
      <rect x="17" y="7" width="30" height="19" rx="3" fill="#FFFFFF" />
      <rect x="24" y="12" width="16" height="10" fill="none" stroke={fill('orange')} strokeWidth="2" />
      <rect x="29" y="26" width="6" height="3" fill={fill('dark')} strokeWidth="1.3" />
      <ellipse cx="32" cy="30" rx="9" ry="3" fill="none" stroke="#EA580C" strokeWidth="2.6" />
      <g fill="none" stroke="#64748B" strokeWidth="1.6">
        <path d="M24 31 L28 42 M29 32 L30 43 M35 32 L34 43 M40 31 L36 42 M25 37 Q32 40 39 37 M28 42 Q32 44 36 42" />
      </g>
      <circle cx="44" cy="47" r="10" fill={fill('orange')} />
      <g fill="none" stroke="#7C2D12" strokeWidth="1.6">
        <path d="M34 47 H54 M44 37 V57 M37 40 Q44 47 37 54 M51 40 Q44 47 51 54" />
      </g>
      <path d="M26 40 Q21 44 24 49" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
      <Hi cx={40} cy={42} rx={3.4} ry={1.8} op={0.5} />
      <path d="M8 57 H56" fill="none" stroke={fill('brown')} strokeWidth="2.2" />
    </>
  ),
  trophy: (fill) => (
    <>
      <path d="M20 20 C8 19 9 35 22 33" fill="none" stroke={fill('gold')} strokeWidth="3.2" />
      <path d="M44 20 C56 19 55 35 42 33" fill="none" stroke={fill('gold')} strokeWidth="3.2" />
      <rect x="18" y="12" width="28" height="5" rx="2" fill={fill('gold')} strokeWidth="1.6" />
      <path d="M20 16 H44 C44 30 38 39 32 39 C26 39 20 30 20 16 Z" fill={fill('gold')} />
      <polygon points={starPoints(32, 27, 7, 3.1)} fill={fill('cream')} strokeWidth="1.6" />
      <rect x="29" y="39" width="6" height="5" fill={fill('gold')} strokeWidth="1.5" />
      <rect x="24" y="44" width="16" height="4" rx="1" fill={fill('brown')} strokeWidth="1.4" />
      <rect x="19" y="48" width="26" height="5" rx="2" fill={fill('brown')} strokeWidth="1.5" />
      <Hi cx={25} cy={21} rx={3} ry={6} rot={8} op={0.5} />
      <Sh d="M38 39 C42 34 44 26 44 16 H38 C39 26 38 33 38 39 Z" op={0.14} />
      <Spark x={9} y={13} s={5} />
      <Spark x={55} y={15} s={4.5} />
    </>
  ),
  locked_ending: (fill) => (
    <>
      <path d="M23 29 V20 a9 9 0 0 1 18 0 V29" fill="none" stroke="#94A3B8" strokeWidth="5.4" />
      <path d="M23 29 V20 a9 9 0 0 1 18 0 V29" fill="none" stroke="#475569" strokeWidth="1.6" />
      <rect x="16" y="28" width="32" height="27" rx="7" fill={fill('silver')} />
      <rect x="16" y="28" width="32" height="6" fill={fill('gold')} stroke="none" opacity="0.9" />
      <path d="M16 34 H48" fill="none" stroke="#64748B" strokeWidth="1.6" />
      <circle cx="32" cy="40" r="4.2" fill={fill('dark')} strokeWidth="1.6" />
      <polygon points="29.8,42.5 34.2,42.5 35.6,50 28.4,50" fill={fill('dark')} strokeWidth="1.5" />
      <Hi cx={23} cy={42} rx={2.6} ry={7} rot={0} op={0.55} />
      <Sh d="M16 46 Q32 52 48 46 V48 a7 7 0 0 1 -7 7 H23 a7 7 0 0 1 -7 -7 Z" op={0.16} />
      <Spark x={54} y={18} s={5} />
      <Spark x={10} y={22} s={4} color="#A855F7" />
    </>
  ),
};
