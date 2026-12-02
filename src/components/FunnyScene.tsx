import styles from './FunnyScene.module.css';

export type FunnySceneId =
  | 'teacher_angry'
  | 'prank_success'
  | 'busted'
  | 'sneaky_peek'
  | 'teacher_patrol_watching'
  | 'teacher_patrol_writing'
  | 'grade_ace'
  | 'grade_fail'
  | 'sugar_rush'
  | 'sugar_crash';

interface FunnySceneProps {
  scene: FunnySceneId;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

export function FunnyScene({
  scene,
  size = 'md',
  label,
  className,
}: FunnySceneProps) {
  const renderArtwork = () => {
    switch (scene) {
      case 'teacher_angry':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            {/* Warm danger backdrop */}
            <circle cx="60" cy="60" r="54" fill="#FEE2E2" stroke="#FCA5A5" strokeWidth="3" />
            <path d="M18 36 L26 42 M102 36 L94 42 M20 84 L28 78 M100 84 L92 78" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" opacity="0.55" />

            {/* Steam puffs shooting from both ears */}
            <g className={styles.steamLeft}>
              <circle cx="20" cy="54" r="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="14" cy="46" r="8" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="22" cy="41" r="5" fill="#F1F5F9" />
            </g>
            <g className={styles.steamRight}>
              <circle cx="100" cy="54" r="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="106" cy="46" r="8" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <circle cx="98" cy="41" r="5" fill="#F1F5F9" />
            </g>

            {/* Shaking furious teacher */}
            <g className={styles.angryShake}>
              {/* Hair bun & hair */}
              <circle cx="60" cy="24" r="11" fill="#78350F" stroke="#1E293B" strokeWidth="2.5" />
              <path d="M32 52 C32 32, 88 32, 88 52 L88 58 L32 58 Z" fill="#92400E" stroke="#1E293B" strokeWidth="2.5" />

              {/* Shoulders / collar */}
              <path d="M30 104 C33 88, 87 88, 90 104" fill="#334155" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M51 90 L60 99 L69 90" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />

              {/* Ears */}
              <circle cx="32" cy="64" r="6" fill="#F87171" stroke="#1E293B" strokeWidth="2.5" />
              <circle cx="88" cy="64" r="6" fill="#F87171" stroke="#1E293B" strokeWidth="2.5" />

              {/* Flushed angry face */}
              <rect x="35" y="40" width="50" height="50" rx="22" fill="#FCA5A5" stroke="#1E293B" strokeWidth="2.8" />
              {/* Extra red cheek heat */}
              <circle cx="44" cy="69" r="5.5" fill="#EF4444" opacity="0.55" />
              <circle cx="76" cy="69" r="5.5" fill="#EF4444" opacity="0.55" />

              {/* Glasses */}
              <circle cx="48" cy="60" r="8.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
              <circle cx="72" cy="60" r="8.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
              <line x1="56.5" y1="60" x2="63.5" y2="60" stroke="#1E293B" strokeWidth="2.5" />

              {/* Glaring eyes */}
              <circle cx="49" cy="61" r="2.6" fill="#B91C1C" />
              <circle cx="71" cy="61" r="2.6" fill="#B91C1C" />

              {/* Furrowed V-brows */}
              <line x1="39" y1="48" x2="55" y2="54" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="81" y1="48" x2="65" y2="54" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />

              {/* Yelling / gritted mouth */}
              <rect x="47" y="74" width="26" height="9" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
              <line x1="49" y1="78.5" x2="71" y2="78.5" stroke="#1E293B" strokeWidth="1.8" />
              <line x1="55" y1="74" x2="55" y2="83" stroke="#1E293B" strokeWidth="1.6" />
              <line x1="65" y1="74" x2="65" y2="83" stroke="#1E293B" strokeWidth="1.6" />

              {/* Shaking wooden ruler */}
              <g transform="translate(88, 72) rotate(18)">
                <rect x="0" y="0" width="9" height="28" rx="2" fill="#FBBF24" stroke="#1E293B" strokeWidth="2" />
                <line x1="0" y1="7" x2="4" y2="7" stroke="#1E293B" strokeWidth="1.5" />
                <line x1="0" y1="14" x2="5" y2="14" stroke="#1E293B" strokeWidth="1.5" />
                <line x1="0" y1="21" x2="4" y2="21" stroke="#1E293B" strokeWidth="1.5" />
              </g>
            </g>

            {/* Pulsing comic anger mark */}
            <g className={styles.angerMark}>
              <path d="M80 28 Q84 32 80 36" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
              <path d="M92 28 Q88 32 92 36" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
              <path d="M82 24 Q86 28 90 24" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
              <path d="M82 40 Q86 36 90 40" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
            </g>
          </svg>
        );

      case 'prank_success':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            {/* Victory mint/sun backdrop */}
            <circle cx="60" cy="60" r="54" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="3" />

            {/* Zooming paper airplane */}
            <g className={styles.planeFly}>
              <polygon points="16,32 38,24 28,40" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2" strokeLinejoin="round" />
              <line x1="22" y1="35" x2="38" y2="24" stroke="#93C5FD" strokeWidth="1.8" />
            </g>

            {/* Twinkling stars */}
            <g className={styles.sparkle}>
              <path d="M92 22 L95 29 L102 32 L95 35 L92 42 L89 35 L82 32 L89 29 Z" fill="#F59E0B" />
            </g>
            <g className={styles.sparkleDelay}>
              <path d="M22 76 L24 81 L29 83 L24 85 L22 90 L20 85 L15 83 L20 81 Z" fill="#F59E0B" />
            </g>

            {/* Cheeky bouncing prankster */}
            <g className={styles.prankBounce}>
              {/* Hoodie */}
              <path d="M30 105 C33 88, 83 88, 86 105" fill="#2563EB" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
              {/* Messy hair */}
              <path d="M35 48 C34 28, 52 22, 62 28 C70 21, 86 29, 85 48 L78 44 L66 39 L52 44 Z" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
              {/* Face */}
              <rect x="37" y="40" width="46" height="48" rx="21" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
              {/* Cheeky smirk */}
              <path d="M49 72 Q62 81 74 69" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
              <path d="M72 67 L76 71" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />

              {/* Deal-With-It Sunglasses dropping onto eyes */}
              <g className={styles.shadesDrop}>
                <rect x="38" y="51" width="20" height="12" rx="3" fill="#0F172A" stroke="#0F172A" strokeWidth="2" />
                <rect x="62" y="51" width="20" height="12" rx="3" fill="#0F172A" stroke="#0F172A" strokeWidth="2" />
                <line x1="58" y1="54" x2="62" y2="54" stroke="#0F172A" strokeWidth="3" />
                <line x1="42" y1="59" x2="48" y2="53" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="66" y1="59" x2="72" y2="53" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </g>

            {/* Bouncing thumbs-up */}
            <g className={styles.thumbBounce}>
              <rect x="86" y="70" width="17" height="15" rx="5" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.5" />
              <path d="M90 70 L90 59 C90 55, 97 55, 97 60 L97 70" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </svg>
        );

      case 'busted':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
            {/* Sweeping spotlight cone */}
            <g className={styles.spotlight}>
              <polygon points="60,8 22,102 98,102" fill="#FEF08A" opacity="0.28" />
            </g>

            {/* Startled student */}
            <path d="M32 104 C35 88, 85 88, 88 104" fill="#DC2626" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="38" y="42" width="44" height="46" rx="20" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.8" />
            <path d="M38 48 C40 31, 80 31, 82 48 L70 42 L56 44 L45 41 Z" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
            {/* Huge shocked eyes */}
            <circle cx="50" cy="59" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <circle cx="70" cy="59" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <circle cx="50" cy="59" r="2" fill="#0F172A" />
            <circle cx="70" cy="59" r="2" fill="#0F172A" />
            {/* Shocked O mouth */}
            <ellipse cx="60" cy="75" rx="5.5" ry="7" fill="#7F1D1D" stroke="#0F172A" strokeWidth="2" />

            {/* Hands up */}
            <circle cx="27" cy="74" r="6.5" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.2" />
            <circle cx="93" cy="74" r="6.5" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.2" />

            {/* Sweat drop */}
            <path
              className={styles.sweatDrop}
              d="M82 46 C86 52, 87 57, 82 59 C77 57, 78 52, 82 46 Z"
              fill="#38BDF8"
              stroke="#0284C7"
              strokeWidth="1.5"
            />

            {/* Popping ! alert badge */}
            <g className={styles.alertPop}>
              <circle cx="94" cy="28" r="12" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2.2" />
              <line x1="94" y1="21" x2="94" y2="29" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="94" cy="34" r="1.8" fill="#FFFFFF" />
            </g>
          </svg>
        );

      case 'sneaky_peek':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="3" />
            {/* Dark doorway / locker shadow */}
            <rect x="50" y="22" width="46" height="76" rx="6" fill="#1E293B" />
            {/* Locker / door frame */}
            <rect x="24" y="22" width="38" height="76" rx="6" fill="#64748B" stroke="#1E293B" strokeWidth="3" />
            <line x1="31" y1="34" x2="54" y2="34" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="31" y1="41" x2="54" y2="41" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />

            {/* Peeking eyes inside gap */}
            <ellipse cx="70" cy="54" rx="7" ry="8" fill="#FFFFFF" />
            <ellipse cx="86" cy="54" rx="7" ry="8" fill="#FFFFFF" />
            <g className={styles.eyeDart}>
              <circle cx="70" cy="54" r="3.4" fill="#0F172A" />
              <circle cx="86" cy="54" r="3.4" fill="#0F172A" />
              <circle cx="71.5" cy="52.5" r="1.2" fill="#FFFFFF" />
              <circle cx="87.5" cy="52.5" r="1.2" fill="#FFFFFF" />
            </g>

            {/* Little sneaky fingers gripping door edge */}
            <ellipse cx="62" cy="66" rx="4.5" ry="3.2" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
            <ellipse cx="62" cy="73" rx="4.5" ry="3.2" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
          </svg>
        );

      case 'teacher_patrol_watching':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#FEE2E2" stroke="#EF4444" strokeWidth="4" />
            <rect x="33" y="34" width="54" height="54" rx="24" fill="#FDE68A" stroke="#1E293B" strokeWidth="3.5" />
            <path d="M33 48 C35 28, 85 28, 87 48 Z" fill="#78350F" stroke="#1E293B" strokeWidth="3" />
            {/* Glasses */}
            <circle cx="47" cy="58" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
            <circle cx="73" cy="58" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
            <line x1="57" y1="58" x2="63" y2="58" stroke="#1E293B" strokeWidth="3" />
            {/* Scanning pupils */}
            <g className={styles.eyeDart}>
              <circle cx="47" cy="58" r="4" fill="#DC2626" />
              <circle cx="73" cy="58" r="4" fill="#DC2626" />
            </g>
            {/* Glint lines */}
            <g className={styles.gazeGlint}>
              <line x1="20" y1="58" x2="31" y2="58" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
              <line x1="89" y1="58" x2="100" y2="58" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
            </g>
            <line x1="38" y1="45" x2="55" y2="51" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
            <line x1="82" y1="45" x2="65" y2="51" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
            <line x1="49" y1="76" x2="71" y2="76" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        );

      case 'teacher_patrol_writing':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#DCFCE7" stroke="#22C55E" strokeWidth="4" />
            {/* Chalkboard */}
            <rect x="20" y="24" width="80" height="44" rx="6" fill="#14532D" stroke="#92400E" strokeWidth="4" />
            <line x1="30" y1="38" x2="64" y2="38" stroke="#BBF7D0" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 4" />
            <line x1="30" y1="49" x2="52" y2="49" stroke="#BBF7D0" strokeWidth="3" strokeLinecap="round" />
            {/* Back of teacher's head */}
            <circle cx="46" cy="78" r="18" fill="#78350F" stroke="#1E293B" strokeWidth="3.2" />
            <circle cx="46" cy="59" r="8" fill="#78350F" stroke="#1E293B" strokeWidth="3" />
            {/* Scribbling chalk hand */}
            <g className={styles.chalkWrite}>
              <circle cx="78" cy="70" r="7" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
              <rect x="77" y="54" width="6" height="16" rx="2" transform="rotate(28 77 54)" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
            </g>
          </svg>
        );

      case 'grade_ace':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#FEF9C3" stroke="#FACC15" strokeWidth="3" />
            <g className={styles.sparkle}>
              <path d="M60 12 L64 21 L74 23 L66 29 L68 39 L60 34 L52 39 L54 29 L46 23 L56 21 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
            <g className={styles.sparkleDelay}>
              <path d="M24 34 L26 39 L31 41 L26 43 L24 48 L22 43 L17 41 L22 39 Z" fill="#F59E0B" />
              <path d="M96 34 L98 39 L103 41 L98 43 L96 48 L94 43 L89 41 L94 39 Z" fill="#F59E0B" />
            </g>
            <g className={styles.cheerJump}>
              <path d="M32 104 C35 88, 85 88, 88 104" fill="#16A34A" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="38" y="44" width="44" height="46" rx="20" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
              <path d="M38 51 C41 34, 79 34, 82 51 L68 44 L50 47 Z" fill="#92400E" stroke="#1E293B" strokeWidth="2.5" />
              {/* Happy curved eyes */}
              <path d="M45 61 Q50 55 55 61" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
              <path d="M65 61 Q70 55 75 61" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
              {/* Big cheerful open smile */}
              <path d="M48 70 Q60 84 72 70 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </svg>
        );

      case 'grade_fail':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="3" />
            {/* Personal raincloud */}
            <g className={styles.cloudBob}>
              <path d="M38 35 C31 35, 29 25, 37 23 C40 15, 53 14, 58 20 C64 15, 76 17, 77 25 C84 26, 83 35, 75 35 Z" fill="#64748B" stroke="#334155" strokeWidth="2.2" />
            </g>
            {/* Falling raindrops */}
            <g className={styles.rainDrop}>
              <line x1="43" y1="39" x2="41" y2="46" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="65" y1="39" x2="63" y2="46" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
            </g>
            <g className={styles.rainDropDelay}>
              <line x1="54" y1="41" x2="52" y2="48" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="74" y1="41" x2="72" y2="48" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
            </g>

            {/* Deflated student */}
            <path d="M34 104 C37 90, 83 90, 86 104" fill="#64748B" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="38" y="50" width="44" height="44" rx="20" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
            {/* X_X dizzy eyes */}
            <path d="M46 63 L53 70 M53 63 L46 70" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M67 63 L74 70 M74 63 L67 70" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
            {/* Squiggly mouth */}
            <path d="M48 80 Q54 75 60 80 Q66 85 72 80" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        );

      case 'sugar_rush':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#E0F2FE" stroke="#06B6D4" strokeWidth="3" />
            <g className={styles.sparkle}>
              <polygon points="26,26 18,44 27,44 21,60 36,39 27,39" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="94,24 86,42 95,42 89,58 104,37 95,37" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.6" strokeLinejoin="round" />
            </g>
            <g className={styles.buzzVibe}>
              <path d="M32 104 C35 88, 85 88, 88 104" fill="#06B6D4" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="38" y="42" width="44" height="46" rx="20" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
              <path d="M37 46 L46 28 L57 40 L65 25 L75 39 L84 32 L82 48 Z" fill="#0F172A" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="50" cy="60" r="6.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <circle cx="70" cy="60" r="6.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <circle cx="50" cy="60" r="3" fill="#0284C7" />
              <circle cx="70" cy="60" r="3" fill="#0284C7" />
              <path d="M47 73 L53 77 L60 72 L67 77 L73 73" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        );

      case 'sugar_crash':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="54" fill="#EDE9FE" stroke="#A78BFA" strokeWidth="3" />
            {/* Spinning dizzy swirl */}
            <g className={styles.spinSlow}>
              <path d="M60 26 C64 26, 65 31, 60 32 C54 33, 52 25, 58 21 C66 17, 72 27, 66 35" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
            </g>
            {/* Floating Z */}
            <text className={styles.floatZ} x="83" y="42" fill="#6D28D9" fontSize="16" fontWeight="900">Z</text>

            {/* Sleepy student */}
            <path d="M32 104 C35 90, 85 90, 88 104" fill="#8B5CF6" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="38" y="46" width="44" height="46" rx="20" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
            {/* Half-lidded droopy eyes */}
            <path d="M44 63 Q50 67 56 63" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M64 63 Q70 67 76 63" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            <ellipse cx="60" cy="77" rx="4" ry="2.5" fill="#1E293B" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`${styles.scene} ${styles[size]} ${className ?? ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {renderArtwork()}
    </span>
  );
}
