import { resolveCharacterVisuals } from '../engine/character';
import type { CharacterProfile, GearItemId } from '../engine/types';
import { CharacterFigureSvg } from './CharacterAvatar';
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
  character?: CharacterProfile;
  ownedGear?: GearItemId[];
  label?: string;
  className?: string;
}

export function FunnyScene({
  scene,
  size = 'md',
  character,
  ownedGear,
  label,
  className,
}: FunnySceneProps) {
  const visuals = resolveCharacterVisuals(character);
  const renderArtwork = () => {
    switch (scene) {
      case 'teacher_angry':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fsangry" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#FFF5F5" />
                <stop offset="100%" stopColor="#FECACA" />
              </radialGradient>
            </defs>
            {/* Warm danger backdrop */}
            <circle cx="60" cy="60" r="54" fill="url(#fsangry)" stroke="#FCA5A5" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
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

            {/* Confrontation foreground: startled player bust when character is provided */}
            {character && (
              <g transform="translate(24, 96) scale(0.75)">
                <CharacterFigureSvg
                  character={character}
                  ownedGear={ownedGear}
                  variant="stage"
                  expression="shocked"
                  facing="right"
                />
              </g>
            )}
          </svg>
        );

      case 'prank_success':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fsprank" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F0FDF4" />
                <stop offset="100%" stopColor="#BBF7D0" />
              </radialGradient>
            </defs>
            {/* Victory mint/sun backdrop */}
            <circle cx="60" cy="60" r="54" fill="url(#fsprank)" stroke="#86EFAC" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />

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
            <g transform="translate(58, 60)">
              <g className={styles.prankBounce}>
                <CharacterFigureSvg
                  character={character}
                  ownedGear={ownedGear}
                  variant="bust"
                  expression="smirk"
                  shades
                  shadesClassName={styles.shadesDrop}
                />
              </g>
            </g>

            {/* Bouncing thumbs-up */}
            <g className={styles.thumbBounce}>
              <rect x="86" y="70" width="17" height="15" rx="5" fill={visuals.skin.fill} stroke="#1E293B" strokeWidth="2.5" />
              <path d="M90 70 L90 59 C90 55, 97 55, 97 60 L97 70" fill={visuals.skin.fill} stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </svg>
        );

      case 'busted':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fsbusted" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="100%" stopColor="#0F172A" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fsbusted)" stroke="#F59E0B" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
            {/* Sweeping spotlight cone */}
            <g className={styles.spotlight}>
              <polygon points="60,8 22,102 98,102" fill="#FEF08A" opacity="0.28" />
            </g>

            {/* Startled student */}
            <g transform="translate(60, 60)">
              <CharacterFigureSvg
                character={character}
                ownedGear={ownedGear}
                variant="bust"
                expression="busted"
                handsUp
              />
            </g>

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
            <defs>
              <radialGradient id="fssneaky" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fssneaky)" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
            {/* Dark doorway / locker shadow */}
            <rect x="50" y="22" width="46" height="76" rx="6" fill="#1E293B" />
            {/* Locker / door frame */}
            <rect x="24" y="22" width="38" height="76" rx="6" fill="#64748B" stroke="#1E293B" strokeWidth="3" />
            <line x1="31" y1="34" x2="54" y2="34" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="31" y1="41" x2="54" y2="41" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />

            {/* Hair tuft peeking above eyes */}
            <path d="M64 44 C68 34, 88 34, 92 44 L82 41 L72 42 Z" fill={visuals.hair.fill} />

            {/* Peeking eyes inside gap */}
            <ellipse cx="70" cy="54" rx="7" ry="8" fill="#FFFFFF" />
            <ellipse cx="86" cy="54" rx="7" ry="8" fill="#FFFFFF" />
            <g className={styles.eyeDart}>
              <circle cx="70" cy="54" r="3.4" fill={visuals.eye.fill} />
              <circle cx="86" cy="54" r="3.4" fill={visuals.eye.fill} />
              <circle cx="71.5" cy="52.5" r="1.2" fill="#FFFFFF" />
              <circle cx="87.5" cy="52.5" r="1.2" fill="#FFFFFF" />
            </g>

            {/* Little sneaky fingers gripping door edge */}
            <ellipse cx="62" cy="66" rx="4.5" ry="3.2" fill={visuals.skin.fill} stroke="#1E293B" strokeWidth="2" />
            <ellipse cx="62" cy="73" rx="4.5" ry="3.2" fill={visuals.skin.fill} stroke="#1E293B" strokeWidth="2" />
          </svg>
        );

      case 'teacher_patrol_watching':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fswatching" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#FFF5F5" />
                <stop offset="100%" stopColor="#FECACA" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fswatching)" stroke="#EF4444" strokeWidth="4" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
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
            <defs>
              <radialGradient id="fswriting" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F0FDF4" />
                <stop offset="100%" stopColor="#BBF7D0" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fswriting)" stroke="#22C55E" strokeWidth="4" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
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
            <defs>
              <radialGradient id="fsace" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#FEFCE8" />
                <stop offset="100%" stopColor="#FEF08A" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fsace)" stroke="#FACC15" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
            <g className={styles.sparkle}>
              <path d="M60 12 L64 21 L74 23 L66 29 L68 39 L60 34 L52 39 L54 29 L46 23 L56 21 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
            <g className={styles.sparkleDelay}>
              <path d="M24 34 L26 39 L31 41 L26 43 L24 48 L22 43 L17 41 L22 39 Z" fill="#F59E0B" />
              <path d="M96 34 L98 39 L103 41 L98 43 L96 48 L94 43 L89 41 L94 39 Z" fill="#F59E0B" />
            </g>
            <g transform="translate(60, 62)">
              <g className={styles.cheerJump}>
                <CharacterFigureSvg
                  character={character}
                  ownedGear={ownedGear}
                  variant="bust"
                  expression="happy"
                />
              </g>
            </g>
          </svg>
        );

      case 'grade_fail':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fsfail" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fsfail)" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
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
            <g transform="translate(60, 66)">
              <CharacterFigureSvg
                character={character}
                ownedGear={ownedGear}
                variant="bust"
                expression="dizzy"
              />
            </g>
          </svg>
        );

      case 'sugar_rush':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fsrush" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F0F9FF" />
                <stop offset="100%" stopColor="#BAE6FD" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fsrush)" stroke="#06B6D4" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
            <g className={styles.sparkle}>
              <polygon points="26,26 18,44 27,44 21,60 36,39 27,39" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.6" strokeLinejoin="round" />
              <polygon points="94,24 86,42 95,42 89,58 104,37 95,37" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.6" strokeLinejoin="round" />
            </g>
            <g transform="translate(60, 62)">
              <g className={styles.buzzVibe}>
                <CharacterFigureSvg
                  character={character}
                  ownedGear={ownedGear}
                  variant="bust"
                  expression="boosted"
                />
              </g>
            </g>
          </svg>
        );

      case 'sugar_crash':
        return (
          <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
            <defs>
              <radialGradient id="fscrash" cx="0.38" cy="0.3" r="0.85">
                <stop offset="0%" stopColor="#F5F3FF" />
                <stop offset="100%" stopColor="#DDD6FE" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#fscrash)" stroke="#A78BFA" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
            {/* Spinning dizzy swirl */}
            <g className={styles.spinSlow}>
              <path d="M60 26 C64 26, 65 31, 60 32 C54 33, 52 25, 58 21 C66 17, 72 27, 66 35" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
            </g>
            {/* Floating Z */}
            <text className={styles.floatZ} x="83" y="42" fill="#6D28D9" fontSize="16" fontWeight="900">Z</text>

            {/* Sleepy student */}
            <g transform="translate(60, 64)">
              <CharacterFigureSvg
                character={character}
                ownedGear={ownedGear}
                variant="bust"
                expression="tired"
              />
            </g>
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
