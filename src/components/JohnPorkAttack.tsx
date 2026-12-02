import styles from './JohnPorkAttack.module.css';

interface JohnPorkAttackProps {
  badgeText: string;
}

export function JohnPorkAttack({ badgeText }: JohnPorkAttackProps) {
  return (
    <div className={styles.stage} role="img" aria-label={badgeText}>
      <div className={styles.stampBadge}>{badgeText}</div>
      <svg className={styles.svg} viewBox="0 0 360 185" fill="none">
        {/* Dramatic stage floor & burst rays */}
        <rect width="360" height="185" fill="#FFE4E6" />
        <polygon points="100,95 10,20 45,0" fill="#FECDD3" opacity="0.7" />
        <polygon points="100,95 340,15 360,55" fill="#FECDD3" opacity="0.7" />
        <rect x="0" y="148" width="360" height="37" fill="#FDA4AF" opacity="0.45" />

        {/* Velvet cushion / podium */}
        <ellipse cx="95" cy="148" rx="64" ry="11" fill="#9F1239" opacity="0.25" />

        {/* Diploma scroll being progressively devoured */}
        <g className={styles.diploma}>
          <rect
            x="40"
            y="62"
            width="102"
            height="72"
            rx="8"
            fill="#FFFBEB"
            stroke="#D97706"
            strokeWidth="3"
          />
          {/* Gold seal & lines on diploma */}
          <line x1="54" y1="80" x2="112" y2="80" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
          <line x1="54" y1="92" x2="104" y2="92" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="54" y1="104" x2="96" y2="104" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="66" cy="120" r="8" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          <path d="M62 126 L60 137 L66 133 L72 137 L70 126" fill="#DC2626" />

          {/* Sequential chomp cutouts matching backdrop to show missing bites */}
          <g className={styles.bite1}>
            <circle cx="132" cy="84" r="18" fill="#FFE4E6" />
            <circle cx="122" cy="100" r="15" fill="#FFE4E6" />
            <path d="M116 70 Q112 84 114 96 Q106 105 118 114" stroke="#D97706" strokeWidth="2.5" fill="none" />
          </g>
          <g className={styles.bite2}>
            <circle cx="108" cy="116" r="21" fill="#FFE4E6" />
            <circle cx="116" cy="88" r="17" fill="#FFE4E6" />
          </g>
          <g className={styles.bite3}>
            <circle cx="88" cy="96" r="24" fill="#FFE4E6" />
            <circle cx="76" cy="120" r="18" fill="#FFE4E6" />
          </g>
        </g>

        {/* Flying torn paper crumbs */}
        <g className={styles.shredA}>
          <rect x="108" y="82" width="12" height="8" rx="1.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
          <polygon points="94,74 102,68 104,78" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
        </g>
        <g className={styles.shredB}>
          <rect x="96" y="106" width="10" height="10" rx="1.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.4" />
          <rect x="114" y="114" width="9" height="6" rx="1" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
        </g>
        <g className={styles.shredC}>
          <polygon points="118,86 128,80 124,92" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
          <rect x="102" y="70" width="8" height="7" rx="1" fill="#DC2626" />
        </g>

        {/* JOHN PORK: Dapper suit-wearing pig charging in to eat the diploma */}
        <g className={styles.pigBody}>
          {/* Curly pig tail */}
          <path
            d="M306 112 C320 105, 324 94, 314 91 C307 90, 309 100, 319 99"
            stroke="#F472B6"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Suit torso & tie (signature John Pork look) */}
          <rect x="206" y="108" width="100" height="50" rx="22" fill="#1E293B" stroke="#0F172A" strokeWidth="3" />
          {/* White shirt collar & red tie */}
          <polygon points="214,108 232,126 246,108" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <polygon points="228,118 224,142 230,148 236,142" fill="#EF4444" stroke="#0F172A" strokeWidth="1.8" />

          {/* Trotters / hooves */}
          <rect x="218" y="148" width="16" height="14" rx="5" fill="#F9A8D4" stroke="#0F172A" strokeWidth="2.4" />
          <rect x="266" y="148" width="16" height="14" rx="5" fill="#F9A8D4" stroke="#0F172A" strokeWidth="2.4" />

          {/* Pig head */}
          <circle cx="234" cy="82" r="40" fill="#FBCFE8" stroke="#0F172A" strokeWidth="3" />

          {/* Floppy ears */}
          <g className={styles.ear}>
            <path d="M214 50 C206 28, 228 24, 232 46 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M244 46 C252 24, 272 30, 264 52 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          </g>

          {/* Expressive mischievous eyes */}
          <circle cx="206" cy="72" r="6.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <circle cx="232" cy="72" r="6.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <circle cx="204" cy="72" r="3.2" fill="#0F172A" />
          <circle cx="230" cy="72" r="3.2" fill="#0F172A" />
          <circle cx="203" cy="70.5" r="1.2" fill="#FFFFFF" />
          <circle cx="229" cy="70.5" r="1.2" fill="#FFFFFF" />

          {/* Mischievous eyebrows */}
          <line x1="198" y1="62" x2="212" y2="65" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="238" y1="62" x2="225" y2="65" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />

          {/* Hinged chomping lower jaw */}
          <g className={styles.jaw}>
            <path d="M180 96 C180 116, 212 118, 218 102 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
            {/* Teeth + paper shred in mouth */}
            <polygon points="186,98 191,105 196,98" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <polygon points="198,98 203,105 208,98" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <rect x="180" y="96" width="12" height="6" rx="1" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.3" />
          </g>

          {/* Big pink snout facing left toward diploma */}
          <ellipse cx="188" cy="88" rx="16" ry="12" fill="#F9A8D4" stroke="#0F172A" strokeWidth="2.8" />
          <ellipse cx="183" cy="88" rx="3" ry="4.5" fill="#9D174D" />
          <ellipse cx="193" cy="88" rx="3" ry="4.5" fill="#9D174D" />

          {/* Speech bubble */}
          <g className={styles.speech}>
            <rect x="256" y="14" width="84" height="28" rx="12" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
            <polygon points="270,41 262,52 280,41" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
            <text x="298" y="33" textAnchor="middle" fill="#BE123C" fontSize="13" fontWeight="900">
              OINK!! 🐷
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
