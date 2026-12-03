import { resolveCharacterVisuals } from '../engine/character';
import type {
  CharacterExpression,
  CharacterProfile,
  ConfrontationNpcId,
  GearItemId,
  HairStyleId,
} from '../engine/types';
import styles from './CharacterAvatar.module.css';

export interface CharacterFigureSvgProps {
  character?: Partial<CharacterProfile>;
  variant?: 'bust' | 'stage';
  expression?: CharacterExpression;
  facing?: 'front' | 'left' | 'right';
  sitting?: boolean;
  withBackpack?: boolean;
  goggles?: boolean;
  shades?: boolean;
  shadesClassName?: string;
  handsUp?: boolean;
  ownedGear?: GearItemId[];
  className?: string;
  transform?: string;
}

function BackHair({
  style,
  fill,
}: {
  style: HairStyleId;
  fill: string;
}) {
  switch (style) {
    case 'long':
      return (
        <path
          d="M-15 -28 C-17 -12, -16 2, -11 5 L11 5 C16 2, 17 -12, 15 -28 Z"
          fill={fill}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'bob':
      return (
        <path
          d="M-15 -26 C-16 -14, -14 -9, -10 -10 L10 -10 C14 -9, 16 -14, 15 -26 Z"
          fill={fill}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'curly':
      return (
        <g fill={fill} stroke="#1E293B" strokeWidth="1.9">
          <circle cx="-13" cy="-22" r="5.5" />
          <circle cx="13" cy="-22" r="5.5" />
          <circle cx="-11" cy="-14" r="4.5" />
          <circle cx="11" cy="-14" r="4.5" />
        </g>
      );
    case 'ponytail':
      return (
        <path
          d="M9 -34 C19 -33, 21 -21, 15 -14 C13 -19, 12 -25, 8 -29 Z"
          fill={fill}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

function FrontHair({
  style,
  fill,
  highlight,
}: {
  style: HairStyleId;
  fill: string;
  highlight: string;
}) {
  switch (style) {
    case 'spiky':
      return (
        <g>
          <path
            d="M-14 -28 L-12 -40 L-5 -35 L0 -44 L6 -35 L13 -40 L14 -28 L7 -31 L0 -30 L-8 -32 Z"
            fill={fill}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-4 -38 L0 -41 L3 -37" stroke={highlight} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'bob':
      return (
        <g>
          <path
            d="M-14 -26 C-14 -42, 14 -42, 14 -26 L10 -31 L2 -29 L-6 -31 Z"
            fill={fill}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-7 -36 Q0 -39 7 -36" stroke={highlight} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'long':
      return (
        <g>
          <path
            d="M-14.5 -26 C-14 -42, 14 -42, 14.5 -26 C9 -32, 3 -33, 0 -30 C-3 -33, -9 -32, -14.5 -26 Z"
            fill={fill}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-6 -36 Q0 -39 6 -36" stroke={highlight} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'curly':
      return (
        <g fill={fill} stroke="#1E293B" strokeWidth="1.9">
          <circle cx="-10" cy="-34" r="5.5" />
          <circle cx="-3" cy="-38" r="6" />
          <circle cx="5" cy="-38" r="6" />
          <circle cx="11" cy="-33" r="5.2" />
        </g>
      );
    case 'ponytail':
      return (
        <g>
          <path
            d="M-13.5 -27 C-13 -41, 13 -41, 13.5 -27 L6 -32 L-4 -31 Z"
            fill={fill}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="-34" r="2.6" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.3" />
        </g>
      );
    case 'short':
    default:
      return (
        <g>
          <path
            d="M-13.5 -27 C-13 -40, 13 -40, 13.5 -27 L7 -31 L-2 -29 L-9 -32 Z"
            fill={fill}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-6 -35 Q0 -37 6 -35" stroke={highlight} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

/**
 * Reusable layered SVG student character.
 * Stage coordinates: head around (0, -26) r=13.5, torso down to y=6 (or y=-4 sitting).
 * Bust variant scales and centers the figure for 120x120 portrait/scene viewBoxes.
 */
export function CharacterFigureSvg({
  character,
  variant = 'stage',
  expression = 'neutral',
  facing = 'front',
  sitting = false,
  withBackpack = false,
  goggles = false,
  shades = false,
  shadesClassName,
  handsUp = false,
  ownedGear = [],
  className,
  transform,
}: CharacterFigureSvgProps) {
  const { profile, skin, hair, eye, outfit, backpack } = resolveCharacterVisuals(character);
  const hasHoodieGear = ownedGear.includes('item_hoodie');
  const hasHeadphones = ownedGear.includes('item_headphones');

  const isErr = expression === 'stressed' || expression === 'busted' || expression === 'shocked';
  const isBoosted = expression === 'boosted';

  const torsoPath = sitting
    ? 'M-13 -4 C-11 -18, 11 -18, 13 -4 Z'
    : 'M-13 6 C-11 -18, 11 -18, 13 6 Z';

  const eyeOffsetX = facing === 'right' ? 1.4 : facing === 'left' ? -1.4 : 0;
  const variantTransform =
    variant === 'bust' ? 'translate(0, 36) scale(2.05)' : undefined;
  const combinedTransform = [transform, variantTransform].filter(Boolean).join(' ') || undefined;

  return (
    <g
      transform={combinedTransform}
      className={className}
      data-character-outfit={outfit.primary}
      data-character-hair={hair.fill}
      data-character-skin={skin.fill}
      data-character-backpack={backpack.fill}
    >
      {isBoosted && (
        <circle cx="0" cy="-20" r="24" fill="#06B6D4" opacity="0.18" />
      )}

      {/* Back hair layer */}
      <BackHair style={profile.hairStyle} fill={hair.fill} />

      {/* Backpack */}
      {withBackpack && (
        <g>
          <rect
            x={facing === 'left' ? 8 : -18}
            y="-22"
            width="10"
            height="18"
            rx="4"
            fill={backpack.fill}
            stroke="#1E293B"
            strokeWidth="2"
          />
          <line
            x1={facing === 'left' ? 10 : -16}
            y1="-14"
            x2={facing === 'left' ? 16 : -10}
            y2="-14"
            stroke={backpack.trim}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Torso / Outfit */}
      <path
        d={torsoPath}
        fill={outfit.primary}
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {profile.outfitStyle === 'tshirt' && (
        <path
          d="M-5 -14 Q0 -10 5 -14"
          fill="none"
          stroke={outfit.accent}
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {profile.outfitStyle === 'hoodie' && (
        <g>
          <path
            d="M-8 -15 Q0 -9 8 -15"
            fill="none"
            stroke={hasHoodieGear ? '#DDD6FE' : outfit.accent}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line x1="-3" y1="-12" x2="-3" y2="-6" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="3" y1="-12" x2="3" y2="-6" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}

      {profile.outfitStyle === 'sweater' && (
        <g>
          <line x1="-10.5" y1="-7" x2="10.5" y2="-7" stroke={outfit.accent} strokeWidth="2.4" />
          <path d="M-5 -15 Q0 -12 5 -15" fill="none" stroke={outfit.accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {profile.outfitStyle === 'jacket' && (
        <g>
          <polygon points="-4,-15 4,-15 2,-3 -2,-3" fill="#FFFFFF" />
          <line x1="0" y1="-14" x2="0" y2={sitting ? -4 : 5} stroke="#1E293B" strokeWidth="1.4" />
          <path d="M-5 -15 L-2 -9 M5 -15 L2 -9" stroke={outfit.accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {/* Ears */}
      <circle cx="-13" cy="-26" r="3" fill={skin.shade} stroke="#1E293B" strokeWidth="1.6" />
      <circle cx="13" cy="-26" r="3" fill={skin.shade} stroke="#1E293B" strokeWidth="1.6" />

      {/* Head */}
      <circle
        cx="0"
        cy="-26"
        r="13.5"
        fill={skin.fill}
        stroke="#1E293B"
        strokeWidth="2.3"
      />

      {/* Subtle cheek warmth */}
      <circle cx="-8.5" cy="-22.5" r="2.2" fill={skin.blush} opacity="0.28" />
      <circle cx="8.5" cy="-22.5" r="2.2" fill={skin.blush} opacity="0.28" />

      {/* Freckles accessory */}
      {profile.accessory === 'freckles' && (
        <g fill="#92400E" opacity="0.7">
          <circle cx="-7.5" cy="-23" r="0.8" />
          <circle cx="-5.5" cy="-22" r="0.8" />
          <circle cx="-9" cy="-21.5" r="0.7" />
          <circle cx="7.5" cy="-23" r="0.8" />
          <circle cx="5.5" cy="-22" r="0.8" />
          <circle cx="9" cy="-21.5" r="0.7" />
        </g>
      )}

      {/* Eyes */}
      <g transform={`translate(${eyeOffsetX}, 0)`}>
        {expression === 'happy' ? (
          <g>
            <path d="M-8 -27 Q-5 -31 -2 -27" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" fill="none" />
            <path d="M2 -27 Q5 -31 8 -27" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          </g>
        ) : expression === 'tired' ? (
          <g>
            <path d="M-8 -27 Q-5 -24 -2 -27" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M2 -27 Q5 -24 8 -27" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        ) : expression === 'dizzy' ? (
          <g stroke="#1E293B" strokeWidth="2" strokeLinecap="round">
            <path d="M-7.5 -29 L-3 -24.5 M-3 -29 L-7.5 -24.5" />
            <path d="M3 -29 L7.5 -24.5 M7.5 -29 L3 -24.5" />
          </g>
        ) : expression === 'shocked' || expression === 'busted' ? (
          <g>
            <circle cx="-5" cy="-27" r="3.4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="5" cy="-27" r="3.4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="-5" cy="-27" r="1.4" fill={eye.fill} />
            <circle cx="5" cy="-27" r="1.4" fill={eye.fill} />
          </g>
        ) : expression === 'boosted' ? (
          <g>
            <circle cx="-5" cy="-27" r="3.3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="5" cy="-27" r="3.3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="-5" cy="-27" r="1.7" fill="#0284C7" />
            <circle cx="5" cy="-27" r="1.7" fill="#0284C7" />
          </g>
        ) : (
          <g>
            <circle cx="-5" cy="-27" r="2.1" fill={eye.fill} />
            <circle cx="5" cy="-27" r="2.1" fill={eye.fill} />
            <circle cx="-4.3" cy="-27.7" r="0.65" fill="#FFFFFF" />
            <circle cx="5.7" cy="-27.7" r="0.65" fill="#FFFFFF" />
          </g>
        )}
      </g>

      {/* Mouth */}
      {expression === 'shocked' || expression === 'busted' ? (
        <ellipse cx="0" cy="-19" rx="3.2" ry="3.8" fill="#7F1D1D" stroke="#1E293B" strokeWidth="1.4" />
      ) : expression === 'stressed' ? (
        <ellipse cx="0" cy="-19" rx="3" ry="2.4" fill="#7F1D1D" />
      ) : expression === 'dizzy' ? (
        <path d="M-5 -19 Q-2.5 -21 0 -19 Q2.5 -17 5 -19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : expression === 'happy' ? (
        <path d="M-5 -21 Q0 -15 5 -21 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
      ) : expression === 'smirk' || expression === 'sneaky' ? (
        <path d="M-4 -19 Q1 -16.5 6 -20.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : expression === 'boosted' ? (
        <path d="M-5 -20 L-2.5 -18 L0 -20.5 L2.5 -18 L5 -20" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : expression === 'tired' ? (
        <ellipse cx="0" cy="-19" rx="2.3" ry="1.5" fill="#1E293B" />
      ) : (
        <line x1="-4" y1="-19" x2="4" y2="-19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      )}

      {/* Eyewear: goggles > shades > glasses */}
      {goggles ? (
        <g>
          <rect x="-11" y="-31" width="10" height="7.5" rx="2.5" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="1" y="-31" width="10" height="7.5" rx="2.5" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.8" />
          <line x1="-1" y1="-27.5" x2="1" y2="-27.5" stroke="#0F172A" strokeWidth="2" />
        </g>
      ) : shades || expression === 'sneaky' ? (
        <g className={shadesClassName}>
          <rect x="-11.5" y="-30.5" width="10" height="6.2" rx="2" fill="#0F172A" />
          <rect x="1.5" y="-30.5" width="10" height="6.2" rx="2" fill="#0F172A" />
          <line x1="-1.5" y1="-28" x2="1.5" y2="-28" stroke="#0F172A" strokeWidth="2" />
          <line x1="-9.5" y1="-26" x2="-6.5" y2="-29" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="3.5" y1="-26" x2="6.5" y2="-29" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      ) : profile.accessory === 'glasses' ? (
        <g fill="none" stroke="#1E293B" strokeWidth="1.8">
          <rect x="-10" y="-30.5" width="8.5" height="6.5" rx="1.8" fill="rgba(255,255,255,0.22)" />
          <rect x="1.5" y="-30.5" width="8.5" height="6.5" rx="1.8" fill="rgba(255,255,255,0.22)" />
          <line x1="-1.5" y1="-27.5" x2="1.5" y2="-27.5" />
        </g>
      ) : profile.accessory === 'round_glasses' ? (
        <g fill="none" stroke="#1E293B" strokeWidth="1.8">
          <circle cx="-5.5" cy="-27" r="4.2" fill="rgba(255,255,255,0.22)" />
          <circle cx="5.5" cy="-27" r="4.2" fill="rgba(255,255,255,0.22)" />
          <line x1="-1.3" y1="-27" x2="1.3" y2="-27" />
        </g>
      ) : null}

      {/* Front hair */}
      <FrontHair style={profile.hairStyle} fill={hair.fill} highlight={hair.highlight} />

      {/* Headwear accessories */}
      {profile.accessory === 'cap' && (
        <g>
          <path
            d="M-13.5 -30 C-13 -43, 13 -43, 13.5 -30 Z"
            fill={outfit.primary}
            stroke="#1E293B"
            strokeWidth="2"
          />
          <path
            d="M-13 -30 L16 -29.5 C17 -27.5, 13 -27, 4 -27.5 L-13 -29 Z"
            fill={outfit.accent}
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      )}

      {profile.accessory === 'beanie' && (
        <g>
          <circle cx="0" cy="-42.5" r="3.4" fill={outfit.accent} stroke="#1E293B" strokeWidth="1.6" />
          <path
            d="M-13.5 -30 C-12 -43, 12 -43, 13.5 -30 Z"
            fill={outfit.primary}
            stroke="#1E293B"
            strokeWidth="2"
          />
          <rect
            x="-14"
            y="-33"
            width="28"
            height="5"
            rx="2.5"
            fill={outfit.accent}
            stroke="#1E293B"
            strokeWidth="1.8"
          />
        </g>
      )}

      {/* Optional equipped headphones */}
      {hasHeadphones && (
        <g>
          <path d="M-14 -26 C-15 -43, 15 -43, 14 -26" fill="none" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="-16" y="-29" width="4" height="7" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="12" y="-29" width="4" height="7" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
        </g>
      )}

      {/* Optional raised hands */}
      {handsUp && (
        <g>
          <circle cx="-16" cy="-11" r="3.4" fill={skin.fill} stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="16" cy="-11" r="3.4" fill={skin.fill} stroke="#1E293B" strokeWidth="1.8" />
        </g>
      )}

      {/* Sweat drop when stressed/busted/shocked */}
      {isErr && (
        <path
          d="M12 -33 C14 -29, 15 -26, 12 -25 C9 -26, 10 -29, 12 -33 Z"
          fill="#38BDF8"
          stroke="#0284C7"
          strokeWidth="0.9"
        />
      )}
    </g>
  );
}

export interface CharacterAvatarProps {
  character?: Partial<CharacterProfile>;
  expression?: CharacterExpression;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  bg?: string;
  label?: string;
  ownedGear?: GearItemId[];
  className?: string;
}

export function CharacterAvatar({
  character,
  expression = 'happy',
  size = 'md',
  bg = '#FEF3C7',
  label,
  ownedGear,
  className,
}: CharacterAvatarProps) {
  return (
    <span
      className={`${styles.avatar} ${styles[size]} ${className ?? ''}`}
      style={{ backgroundColor: bg }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg className={styles.svg} viewBox="0 0 120 120" fill="none">
        <g transform="translate(60, 60)">
          <CharacterFigureSvg
            character={character}
            variant="bust"
            expression={expression}
            ownedGear={ownedGear}
          />
        </g>
      </svg>
    </span>
  );
}

export interface ConfrontationNpcSvgProps {
  x: number;
  y: number;
  npc: ConfrontationNpcId;
  mood?: 'neutral' | 'angry' | 'happy' | 'sneaky';
}

/**
 * Stage-scaled NPC figure for two-character confrontation dioramas.
 */
export function ConfrontationNpcSvg({
  x,
  y,
  npc,
  mood = 'neutral',
}: ConfrontationNpcSvgProps) {
  const isAngry = mood === 'angry';
  const isHappy = mood === 'happy';

  const palette = (() => {
    switch (npc) {
      case 'principal':
        return { outfit: '#1E293B', skin: '#FDE68A', hair: '#94A3B8', glasses: true };
      case 'shady':
        return { outfit: '#0F172A', skin: '#F3C69F', hair: '#334155', glasses: false };
      case 'monitor':
        return { outfit: '#EA580C', skin: '#FDE68A', hair: '#92400E', glasses: false };
      case 'lunch_staff':
        return { outfit: '#FFFFFF', skin: '#FDE6D2', hair: '#78350F', glasses: false };
      case 'classmate':
        return { outfit: '#16A34A', skin: '#D99B66', hair: '#1E293B', glasses: false };
      case 'teacher':
      default:
        return { outfit: '#334155', skin: isAngry ? '#FCA5A5' : '#FDE68A', hair: '#78350F', glasses: true };
    }
  })();

  return (
    <g transform={`translate(${x}, ${y})`} data-confrontation-npc={npc}>
      {/* Torso */}
      <path
        d="M-14 6 C-12 -19, 12 -19, 14 6 Z"
        fill={palette.outfit}
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {npc === 'principal' && (
        <polygon points="-2,-14 2,-14 3,-2 0,2 -3,-2" fill="#DC2626" />
      )}
      {npc === 'lunch_staff' && (
        <path d="M-8 -13 L8 -13 L7 5 L-7 5 Z" fill="#E0F2FE" stroke="#64748B" strokeWidth="1.4" />
      )}

      {/* Teacher hair bun */}
      {npc === 'teacher' && (
        <circle cx="4" cy="-41" r="5" fill={palette.hair} stroke="#1E293B" strokeWidth="2" />
      )}

      {/* Head */}
      <circle cx="0" cy="-27" r="14" fill={palette.skin} stroke="#1E293B" strokeWidth="2.3" />

      {/* Hair */}
      {npc === 'lunch_staff' ? (
        <path d="M-13 -32 C-12 -44, 12 -44, 13 -32 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      ) : (
        <path
          d="M-14 -28 C-13 -42, 13 -42, 14 -28 L6 -33 L-6 -32 Z"
          fill={palette.hair}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {/* Eyes / Glasses / Shades */}
      {npc === 'shady' ? (
        <g>
          <rect x="-11" y="-31" width="9" height="6" rx="2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
          <rect x="1" y="-31" width="9" height="6" rx="2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
        </g>
      ) : (
        <g>
          <circle cx="-5.5" cy="-28" r="2" fill={isAngry ? '#B91C1C' : '#1E293B'} />
          <circle cx="4.5" cy="-28" r="2" fill={isAngry ? '#B91C1C' : '#1E293B'} />
          {palette.glasses && (
            <g fill="none" stroke="#1E293B" strokeWidth="1.7">
              <circle cx="-5.5" cy="-28" r="4.3" />
              <circle cx="4.5" cy="-28" r="4.3" />
              <line x1="-1.2" y1="-28" x2="0.2" y2="-28" />
            </g>
          )}
        </g>
      )}

      {/* Brows when angry */}
      {isAngry && (
        <g stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round">
          <line x1="-10" y1="-34" x2="-2" y2="-31" />
          <line x1="9" y1="-34" x2="1" y2="-31" />
        </g>
      )}

      {/* Mouth */}
      {isAngry ? (
        <rect x="-5" y="-21" width="10" height="4" rx="1.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
      ) : isHappy ? (
        <path d="M-5 -21 Q0 -16 5 -21" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : (
        <line x1="-4" y1="-20" x2="4" y2="-20" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      )}
    </g>
  );
}
