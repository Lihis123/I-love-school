import { useId } from 'react';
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const skinFill = `url(#ch${uid}skin)`;
  const hairFill = `url(#ch${uid}hair)`;
  const outfitFill = `url(#ch${uid}outfit)`;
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
      <defs>
        <linearGradient id={`ch${uid}skin`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={skin.fill} />
          <stop offset="100%" stopColor={skin.shade} />
        </linearGradient>
        <linearGradient id={`ch${uid}hair`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={hair.highlight} />
          <stop offset="45%" stopColor={hair.fill} />
          <stop offset="100%" stopColor={hair.fill} />
        </linearGradient>
        <linearGradient id={`ch${uid}outfit`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor={outfit.primary} />
          <stop offset="100%" stopColor={outfit.accent} stopOpacity="0.55" />
        </linearGradient>
        <clipPath id={`ch${uid}head`}>
          <circle cx="0" cy="-26" r="13.5" />
        </clipPath>
      </defs>

      {isBoosted && (
        <circle cx="0" cy="-20" r="24" fill="#06B6D4" opacity="0.18" />
      )}

      {/* Back hair layer */}
      <BackHair style={profile.hairStyle} fill={hairFill} />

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
          <path
            d={facing === 'left' ? 'M8 -18 L18 -18 L18 -9 L8 -9 Z' : 'M-18 -18 L-8 -18 L-8 -9 L-18 -9 Z'}
            fill={backpack.trim}
            opacity="0.35"
            stroke="none"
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
          <line
            x1={facing === 'left' ? 12 : -14}
            y1="-19"
            x2={facing === 'left' ? 12 : -14}
            y2="-7"
            stroke="#1E293B"
            strokeWidth="1.1"
            opacity="0.45"
          />
        </g>
      )}

      {/* Neck + hood drape behind torso */}
      <rect x="-4.5" y="-19" width="9" height="8" rx="3" fill={skin.shade} stroke="#1E293B" strokeWidth="1.6" />
      {profile.outfitStyle === 'hoodie' && (
        <path
          d="M-9 -17 C-11 -11, -9 -8, -6 -9 C-7 -12, -7 -14, -9 -17 Z M9 -17 C11 -11, 9 -8, 6 -9 C7 -12, 7 -14, 9 -17 Z"
          fill={outfit.primary}
          stroke="#1E293B"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      )}

      {/* Torso / Outfit */}
      <path
        d={torsoPath}
        fill={outfitFill}
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Soft side shading on torso */}
      <path
        d={sitting ? 'M8 -16 C12 -12, 12 -7, 11 -3 L6 -3 C8 -8, 8 -12, 8 -16 Z' : 'M8 -16 C12 -11, 12 1, 11 6 L6 6 C8 0, 8 -9, 8 -16 Z'}
        fill="#0F172A"
        opacity="0.14"
        stroke="none"
      />

      {/* Sleeves + hands at sides */}
      <g strokeLinecap="round" fill="none">
        <path d="M-11 -13 C-14 -9, -15 -4, -14 1" stroke="#1E293B" strokeWidth="7" />
        <path d="M-11 -13 C-14 -9, -15 -4, -14 1" stroke={outfit.primary} strokeWidth="4.6" />
        <path d="M11 -13 C14 -9, 15 -4, 14 1" stroke="#1E293B" strokeWidth="7" />
        <path d="M11 -13 C14 -9, 15 -4, 14 1" stroke={outfit.primary} strokeWidth="4.6" />
      </g>
      <circle cx="-14" cy="2.5" r="2.9" fill={skin.fill} stroke="#1E293B" strokeWidth="1.6" />
      <circle cx="14" cy="2.5" r="2.9" fill={skin.fill} stroke="#1E293B" strokeWidth="1.6" />

      {/* Backpack shoulder straps */}
      {withBackpack && (
        <g fill="none" strokeLinecap="round">
          <path d="M-8 -14 C-9 -8, -8 -3, -6 1" stroke="#1E293B" strokeWidth="3.6" />
          <path d="M-8 -14 C-9 -8, -8 -3, -6 1" stroke={backpack.fill} strokeWidth="2.2" />
          <path d="M8 -14 C9 -8, 8 -3, 6 1" stroke="#1E293B" strokeWidth="3.6" />
          <path d="M8 -14 C9 -8, 8 -3, 6 1" stroke={backpack.fill} strokeWidth="2.2" />
        </g>
      )}

      {profile.outfitStyle === 'tshirt' && (
        <g>
          <path
            d="M-5 -14 Q0 -10 5 -14"
            fill="none"
            stroke={outfit.accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="4.5" y="-9" width="6" height="5" rx="1" fill="none" stroke={outfit.accent} strokeWidth="1.4" opacity="0.9" />
          <line x1="-11" y1={sitting ? -6 : 3} x2="11" y2={sitting ? -6 : 3} stroke={outfit.accent} strokeWidth="1.6" opacity="0.8" />
          <path d="M-9 -12 L-11 -7 M9 -12 L11 -7" stroke={outfit.accent} strokeWidth="1.6" strokeLinecap="round" />
        </g>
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
          <circle cx="-3" cy="-5.5" r="0.9" fill="#FFFFFF" />
          <circle cx="3" cy="-5.5" r="0.9" fill="#FFFFFF" />
          <path
            d={sitting ? 'M-7 -4 L7 -4 L5.5 -0.5 L-5.5 -0.5 Z' : 'M-7 -2 L7 -2 L6 4.5 L-6 4.5 Z'}
            fill="none"
            stroke={outfit.accent}
            strokeWidth="1.5"
            strokeLinejoin="round"
            opacity="0.95"
          />
        </g>
      )}

      {profile.outfitStyle === 'sweater' && (
        <g>
          <line x1="-10.5" y1="-7" x2="10.5" y2="-7" stroke={outfit.accent} strokeWidth="2.4" />
          <line x1="-10" y1="-4.5" x2="10" y2="-4.5" stroke={outfit.accent} strokeWidth="1.2" opacity="0.7" />
          <path d="M-5 -15 Q0 -12 5 -15" fill="none" stroke={outfit.accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-7 -14 L-7 -3 M7 -14 L7 -3" stroke="#0F172A" strokeWidth="0.9" opacity="0.18" />
        </g>
      )}

      {profile.outfitStyle === 'jacket' && (
        <g>
          <polygon points="-4,-15 4,-15 2,-3 -2,-3" fill="#FFFFFF" />
          <line x1="0" y1="-14" x2="0" y2={sitting ? -4 : 5} stroke="#1E293B" strokeWidth="1.4" />
          <path d="M-5 -15 L-2 -9 M5 -15 L2 -9" stroke={outfit.accent} strokeWidth="1.8" strokeLinecap="round" />
          <g fill="#CBD5E1">
            <circle cx="0" cy="-11" r="0.8" />
            <circle cx="0" cy="-8" r="0.8" />
            <circle cx="0" cy="-5" r="0.8" />
          </g>
          <path d="M-9 -2 L-5 -2 M9 -2 L5 -2" stroke={outfit.accent} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M-4 -15 L-6 -10 L-4 -6 M4 -15 L6 -10 L4 -6" fill="none" stroke="#0F172A" strokeWidth="1" opacity="0.25" />
        </g>
      )}

      {/* Ears */}
      <circle cx="-13" cy="-26" r="3" fill={skin.shade} stroke="#1E293B" strokeWidth="1.6" />
      <circle cx="13" cy="-26" r="3" fill={skin.shade} stroke="#1E293B" strokeWidth="1.6" />
      <path d="M-13.8 -27.5 Q-12.8 -26 -13.8 -24.5 M13.8 -27.5 Q12.8 -26 13.8 -24.5" fill="none" stroke="#0F172A" strokeWidth="0.9" opacity="0.4" />

      {/* Head */}
      <circle
        cx="0"
        cy="-26"
        r="13.5"
        fill={skinFill}
        stroke="#1E293B"
        strokeWidth="2.3"
      />
      <g clipPath={`url(#ch${uid}head)`}>
        <ellipse cx="7" cy="-16" rx="10" ry="7" fill={skin.shade} opacity="0.35" />
        <ellipse cx="-6" cy="-36" rx="8" ry="4.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-18 -6 -36)" />
      </g>

      {/* Nose */}
      <path d="M0.8 -24 Q2 -22.8 0.8 -21.8" fill="none" stroke="#0F172A" strokeWidth="1.1" strokeLinecap="round" opacity="0.35" />

      {/* Eyebrows by expression */}
      <g stroke="#1E293B" strokeLinecap="round" fill="none" opacity="0.72">
        {expression === 'stressed' || expression === 'busted' ? (
          <>
            <path d="M-9 -32.5 L-2.5 -30.5 M9 -32.5 L2.5 -30.5" strokeWidth="1.9" />
          </>
        ) : expression === 'shocked' ? (
          <>
            <path d="M-8.5 -33 Q-5 -35 -1.5 -33.2 M8.5 -33 Q5 -35 1.5 -33.2" strokeWidth="1.6" />
          </>
        ) : expression === 'sneaky' ? (
          <>
            <path d="M-8.5 -33.5 Q-5 -35 1.5 -33" strokeWidth="1.7" />
            <path d="M8.5 -32 L2 -31" strokeWidth="1.7" />
          </>
        ) : expression === 'tired' || expression === 'dizzy' ? (
          <>
            <path d="M-8.5 -31.5 L-1.5 -31.8 M8.5 -31.5 L1.5 -31.8" strokeWidth="1.6" />
          </>
        ) : expression === 'boosted' ? (
          <>
            <path d="M-8.5 -33 L-2 -31.2 M8.5 -33 L2 -31.2" strokeWidth="1.8" />
          </>
        ) : (
          <>
            <path d="M-8.5 -32.2 Q-5 -33.6 -1.5 -32.4 M8.5 -32.2 Q5 -33.6 1.5 -32.4" strokeWidth="1.6" />
          </>
        )}
      </g>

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
            <path d="M-8 -28.5 L-8.8 -30 M8 -28.5 L8.8 -30" stroke="#1E293B" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ) : expression === 'tired' ? (
          <g>
            <path d="M-8 -27 Q-5 -24 -2 -27" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M2 -27 Q5 -24 8 -27" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M-7.5 -23.8 Q-5 -22.8 -2.5 -23.8 M2.5 -23.8 Q5 -22.8 7.5 -23.8" stroke="#0F172A" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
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
            <circle cx="-5" cy="-27" r="1.5" fill={eye.fill} />
            <circle cx="5" cy="-27" r="1.5" fill={eye.fill} />
            <circle cx="-5" cy="-27" r="0.7" fill="#0F172A" />
            <circle cx="5" cy="-27" r="0.7" fill="#0F172A" />
            <circle cx="-4.2" cy="-27.8" r="0.5" fill="#FFFFFF" />
            <circle cx="5.8" cy="-27.8" r="0.5" fill="#FFFFFF" />
          </g>
        ) : expression === 'boosted' ? (
          <g>
            <circle cx="-5" cy="-27" r="3.3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="5" cy="-27" r="3.3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="-5" cy="-27" r="1.8" fill="#0284C7" />
            <circle cx="5" cy="-27" r="1.8" fill="#0284C7" />
            <circle cx="-5" cy="-27" r="0.9" fill="#0F172A" />
            <circle cx="5" cy="-27" r="0.9" fill="#0F172A" />
            <circle cx="-4.2" cy="-27.8" r="0.55" fill="#FFFFFF" />
            <circle cx="5.8" cy="-27.8" r="0.55" fill="#FFFFFF" />
          </g>
        ) : (
          <g>
            <ellipse cx="-5" cy="-27" rx="2.7" ry="3.1" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.9" />
            <ellipse cx="5" cy="-27" rx="2.7" ry="3.1" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.9" />
            <circle cx="-5" cy="-27" r="1.9" fill={eye.fill} />
            <circle cx="5" cy="-27" r="1.9" fill={eye.fill} />
            <circle cx="-5" cy="-27" r="0.95" fill="#0F172A" />
            <circle cx="5" cy="-27" r="0.95" fill="#0F172A" />
            <circle cx="-4.3" cy="-27.8" r="0.6" fill="#FFFFFF" />
            <circle cx="5.7" cy="-27.8" r="0.6" fill="#FFFFFF" />
            <path d="M-7.7 -29.2 Q-5 -30.4 -2.3 -29.2 M2.3 -29.2 Q5 -30.4 7.7 -29.2" stroke="#1E293B" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.8" />
          </g>
        )}
      </g>

      {/* Mouth */}
      {expression === 'shocked' || expression === 'busted' ? (
        <g>
          <ellipse cx="0" cy="-19" rx="3.2" ry="3.8" fill="#7F1D1D" stroke="#1E293B" strokeWidth="1.4" />
          <ellipse cx="0" cy="-17.2" rx="1.8" ry="1.2" fill="#F87171" />
        </g>
      ) : expression === 'stressed' ? (
        <g>
          <ellipse cx="0" cy="-19" rx="3" ry="2.4" fill="#7F1D1D" />
          <path d="M-2 -20.8 L-2 -18 M0 -21 L0 -17.8 M2 -20.8 L2 -18" stroke="#FFFFFF" strokeWidth="0.9" />
        </g>
      ) : expression === 'dizzy' ? (
        <path d="M-5 -19 Q-2.5 -21 0 -19 Q2.5 -17 5 -19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : expression === 'happy' ? (
        <g>
          <path d="M-5 -21 Q0 -15 5 -21 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M-3.6 -20.2 Q0 -21 3.6 -20.2 L2.6 -18.4 Q0 -17.8 -2.6 -18.4 Z" fill="#FFFFFF" />
          <ellipse cx="0" cy="-16.8" rx="2" ry="1.1" fill="#F9A8D4" />
        </g>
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
          <line x1="-10" y1="-28.5" x2="-13" y2="-27.5" strokeWidth="1.4" />
          <line x1="10" y1="-28.5" x2="13" y2="-27.5" strokeWidth="1.4" />
          <path d="M-8.5 -29.5 L-6 -26.5 M3 -29.5 L5.5 -26.5" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.75" />
        </g>
      ) : profile.accessory === 'round_glasses' ? (
        <g fill="none" stroke="#1E293B" strokeWidth="1.8">
          <circle cx="-5.5" cy="-27" r="4.2" fill="rgba(255,255,255,0.22)" />
          <circle cx="5.5" cy="-27" r="4.2" fill="rgba(255,255,255,0.22)" />
          <line x1="-1.3" y1="-27" x2="1.3" y2="-27" />
          <line x1="-9.7" y1="-27.5" x2="-13" y2="-26.8" strokeWidth="1.4" />
          <line x1="9.7" y1="-27.5" x2="13" y2="-26.8" strokeWidth="1.4" />
          <path d="M-7.5 -29.5 L-5.5 -25.5 M3.5 -29.5 L5.5 -25.5" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.75" />
        </g>
      ) : null}

      {/* Front hair */}
      <FrontHair style={profile.hairStyle} fill={hairFill} highlight={hair.highlight} />
      {/* Hair strand sheen */}
      <g fill="none" stroke={hair.highlight} strokeWidth="1.3" strokeLinecap="round" opacity="0.75">
        <path d="M-8 -37 Q-3 -40 3 -38" />
        <path d="M-10 -33 Q-4 -36 2 -34.5" opacity="0.6" />
      </g>
      <path d="M6 -38 Q10 -35 11 -31" fill="none" stroke="#0F172A" strokeWidth="1.4" strokeLinecap="round" opacity="0.18" />

      {/* Headwear accessories */}
      {profile.accessory === 'cap' && (
        <g>
          <path
            d="M-13.5 -30 C-13 -43, 13 -43, 13.5 -30 Z"
            fill={outfit.primary}
            stroke="#1E293B"
            strokeWidth="2"
          />
          <path d="M-13.5 -30 C-13 -43, 13 -43, 13.5 -30 L6 -31 C4 -38, -4 -38, -6 -31 Z" fill="#FFFFFF" opacity="0.18" stroke="none" />
          <path d="M-9 -40 Q-10 -35 -9 -30.5 M0 -42.5 L0 -31 M9 -40 Q10 -35 9 -30.5" fill="none" stroke={outfit.accent} strokeWidth="1.4" opacity="0.9" />
          <circle cx="0" cy="-42" r="1.8" fill={outfit.accent} stroke="#1E293B" strokeWidth="1.2" />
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
          <path d="M-2 -44 Q0 -46 2 -44 M-2.5 -41.5 Q0 -43 2.5 -41.5" fill="none" stroke="#0F172A" strokeWidth="0.8" opacity="0.35" />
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
          <g stroke="#0F172A" strokeWidth="0.9" opacity="0.3">
            <line x1="-9" y1="-32.5" x2="-9" y2="-28.5" />
            <line x1="-4.5" y1="-32.5" x2="-4.5" y2="-28.5" />
            <line x1="0" y1="-32.5" x2="0" y2="-28.5" />
            <line x1="4.5" y1="-32.5" x2="4.5" y2="-28.5" />
            <line x1="9" y1="-32.5" x2="9" y2="-28.5" />
          </g>
        </g>
      )}

      {/* Optional equipped headphones */}
      {hasHeadphones && (
        <g>
          <path d="M-14 -26 C-15 -43, 15 -43, 14 -26" fill="none" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M-14 -26 C-15 -43, 15 -43, 14 -26" fill="none" stroke={outfit.accent} strokeWidth="1.2" />
          <rect x="-16.5" y="-29.5" width="5" height="8" rx="2.2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="11.5" y="-29.5" width="5" height="8" rx="2.2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="-14" cy="-25.5" r="1" fill={outfit.accent} />
          <circle cx="14" cy="-25.5" r="1" fill={outfit.accent} />
        </g>
      )}

      {/* Optional raised hands with sleeves */}
      {handsUp && (
        <g>
          <path d="M-11 -11 C-14 -12, -15 -12, -16 -11" fill="none" stroke={outfit.primary} strokeWidth="4" strokeLinecap="round" />
          <path d="M11 -11 C14 -12, 15 -12, 16 -11" fill="none" stroke={outfit.primary} strokeWidth="4" strokeLinecap="round" />
          <circle cx="-16" cy="-11" r="3.4" fill={skin.fill} stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="16" cy="-11" r="3.4" fill={skin.fill} stroke="#1E293B" strokeWidth="1.8" />
          <path d="M-17.5 -13 L-17.5 -11.5 M-15.5 -13.8 L-15.5 -12 M17.5 -13 L17.5 -11.5 M15.5 -13.8 L15.5 -12" stroke="#1E293B" strokeWidth="1" strokeLinecap="round" />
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
      {/* Torso shading + arms */}
      <path d="M8 -17 C12 -12, 12 1, 11 6 L6 6 C8 0, 8 -9, 8 -17 Z" fill="#0F172A" opacity="0.16" stroke="none" />
      <g strokeLinecap="round" fill="none">
        <path d="M-12 -13 C-15 -9, -16 -4, -15 1" stroke="#1E293B" strokeWidth="6.5" />
        <path d="M-12 -13 C-15 -9, -16 -4, -15 1" stroke={palette.outfit} strokeWidth="4.2" />
        <path d="M12 -13 C15 -9, 16 -4, 15 1" stroke="#1E293B" strokeWidth="6.5" />
        <path d="M12 -13 C15 -9, 16 -4, 15 1" stroke={palette.outfit} strokeWidth="4.2" />
      </g>
      <circle cx="-15" cy="2.5" r="2.8" fill={palette.skin} stroke="#1E293B" strokeWidth="1.6" />
      <circle cx="15" cy="2.5" r="2.8" fill={palette.skin} stroke="#1E293B" strokeWidth="1.6" />

      {npc === 'principal' && (
        <g>
          <polygon points="-5,-16 5,-16 2,-4 -2,-4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
          <polygon points="-1.6,-15 1.6,-15 2.4,-11 0,-9 -2.4,-11" fill="#7F1D1D" stroke="#1E293B" strokeWidth="1" />
          <polygon points="-2.4,-11 2.4,-11 3,-2 0,2 -3,-2" fill="#DC2626" stroke="#1E293B" strokeWidth="1" />
          <path d="M-5 -16 L-2 -9 L-7 -4 M5 -16 L2 -9 L7 -4" fill="none" stroke="#475569" strokeWidth="1.4" />
          <rect x="6" y="-8" width="5" height="3" rx="1" fill="#FEF08A" stroke="#1E293B" strokeWidth="1" />
        </g>
      )}
      {npc === 'lunch_staff' && (
        <g>
          <path d="M-8 -13 L8 -13 L7 5 L-7 5 Z" fill="#E0F2FE" stroke="#64748B" strokeWidth="1.4" />
          <rect x="-5" y="-2" width="10" height="6" rx="1.5" fill="none" stroke="#64748B" strokeWidth="1.3" />
          <path d="M5 -6 L7 -1" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="5" cy="-6" r="1.6" fill="#94A3B8" stroke="#475569" strokeWidth="0.9" />
        </g>
      )}
      {npc === 'monitor' && (
        <g>
          <path d="M-12 -8 L12 -8 L12 -4 L-12 -4 Z" fill="#FDE047" opacity="0.9" stroke="none" />
          <path d="M-11 -14 L11 -14 L11 -11 L-11 -11 Z" fill="#FDE047" opacity="0.75" stroke="none" />
          <path d="M4 -12 L8 -6 L5 -3" fill="none" stroke="#1E293B" strokeWidth="1.3" />
          <rect x="4" y="-5" width="3.4" height="4.4" rx="1" fill="#FACC15" stroke="#1E293B" strokeWidth="1.1" />
        </g>
      )}
      {npc === 'shady' && (
        <g fill="none">
          <path d="M-7 -14 Q0 -6 7 -14" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3.5 2.2" />
          <circle cx="0" cy="-8.5" r="1.8" fill="#FACC15" stroke="#1E293B" strokeWidth="1" />
        </g>
      )}
      {npc === 'teacher' && (
        <g>
          <path d="M-6 -16 Q0 -11 6 -16" fill="none" stroke="#F9A8D4" strokeWidth="1.4" />
          <circle cx="0" cy="-11.5" r="1.5" fill="#F472B6" stroke="#1E293B" strokeWidth="1" />
        </g>
      )}
      {npc === 'classmate' && (
        <g>
          <path d="M-7 -3 L7 -3 L5.8 3.5 L-5.8 3.5 Z" fill="none" stroke="#BBF7D0" strokeWidth="1.5" />
        </g>
      )}

      {/* Teacher hair bun */}
      {npc === 'teacher' && (
        <g>
          <circle cx="4" cy="-41" r="5" fill={palette.hair} stroke="#1E293B" strokeWidth="2" />
          <path d="M1 -43 Q4 -45 7 -42" fill="none" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
      {npc === 'shady' && (
        <path d="M-15 -19 C-17 -33, -7 -40, 0 -40 C8 -40, 16 -34, 15 -19 C10 -24, -10 -24, -15 -19 Z" fill={palette.outfit} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      )}

      {/* Head */}
      <circle cx="0" cy="-27" r="14" fill={palette.skin} stroke="#1E293B" strokeWidth="2.3" />
      <ellipse cx="6" cy="-38" rx="7" ry="4" fill="#FFFFFF" opacity="0.25" transform="rotate(-16 6 -38)" />

      {/* Hair */}
      {npc === 'lunch_staff' ? (
        <g>
          <path d="M-13 -32 C-12 -44, 12 -44, 13 -32 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          <path d="M-9 -40 Q0 -44 9 -40 M-11 -35 Q0 -39 11 -35" fill="none" stroke="#CBD5E1" strokeWidth="1.4" />
        </g>
      ) : npc === 'principal' ? (
        <g>
          <path d="M-14 -28 C-13 -42, 13 -42, 14 -28 L10 -31 L-10 -31 Z" fill={palette.hair} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M-8 -22 Q0 -19.5 8 -22 L7 -19.8 Q0 -17.8 -7 -19.8 Z" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.2" />
        </g>
      ) : npc === 'classmate' ? (
        <g>
          <path d="M-14 -29 C-13 -43, 13 -43, 14 -29 Z" fill={palette.outfit} stroke="#1E293B" strokeWidth="2" />
          <path d="M-16 -29 L-2 -28.5 L-2 -26 L-15 -26.5 Z" fill={palette.outfit} stroke="#1E293B" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <path
            d="M-14 -28 C-13 -42, 13 -42, 14 -28 L6 -33 L-6 -32 Z"
            fill={palette.hair}
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-8 -37 Q-2 -40 4 -38" fill="none" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.35" strokeLinecap="round" />
        </g>
      )}

      {/* Eyes / Glasses / Shades */}
      {npc === 'shady' ? (
        <g>
          <rect x="-11" y="-31" width="9" height="6" rx="2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
          <rect x="1" y="-31" width="9" height="6" rx="2" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
          <line x1="-2" y1="-28.5" x2="1" y2="-28.5" stroke="#FACC15" strokeWidth="1.6" />
          <path d="M-8.5 -29.5 L-6 -26.8 M3.5 -29.5 L6 -26.8" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </g>
      ) : (
        <g>
          <ellipse cx="-5.5" cy="-28" rx="2.5" ry="2.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.8" />
          <ellipse cx="4.5" cy="-28" rx="2.5" ry="2.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.8" />
          <circle cx="-5.5" cy="-28" r="1.7" fill={isAngry ? '#B91C1C' : '#1E293B'} />
          <circle cx="4.5" cy="-28" r="1.7" fill={isAngry ? '#B91C1C' : '#1E293B'} />
          <circle cx="-4.9" cy="-28.6" r="0.5" fill="#FFFFFF" />
          <circle cx="5.1" cy="-28.6" r="0.5" fill="#FFFFFF" />
          {palette.glasses && (
            <g fill="none" stroke="#1E293B" strokeWidth="1.7">
              <circle cx="-5.5" cy="-28" r="4.3" fill="rgba(255,255,255,0.18)" />
              <circle cx="4.5" cy="-28" r="4.3" fill="rgba(255,255,255,0.18)" />
              <line x1="-1.2" y1="-28" x2="0.2" y2="-28" />
              <line x1="-9.8" y1="-28.5" x2="-13.5" y2="-27.8" strokeWidth="1.3" />
              <line x1="8.8" y1="-28.5" x2="12.5" y2="-27.8" strokeWidth="1.3" />
              <path d="M-7.5 -30.5 L-5.5 -26.5 M2.5 -30.5 L4.5 -26.5" stroke="#FFFFFF" strokeWidth="1" opacity="0.7" />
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
        <g>
          <rect x="-5" y="-21" width="10" height="4" rx="1.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.6" />
          <line x1="-2" y1="-21" x2="-2" y2="-17.2" stroke="#1E293B" strokeWidth="1.1" />
          <line x1="1" y1="-21" x2="1" y2="-17.2" stroke="#1E293B" strokeWidth="1.1" />
          <line x1="4" y1="-21" x2="4" y2="-17.4" stroke="#1E293B" strokeWidth="1.1" />
        </g>
      ) : npc === 'shady' ? (
        <g>
          <path d="M-5 -21 Q0 -16.5 6 -21.5" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <path d="M-3 -19.6 Q0 -17.8 3.5 -19.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ) : isHappy ? (
        <g>
          <path d="M-5 -21 Q0 -15.5 5 -21 Z" fill="#B91C1C" stroke="#1E293B" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M-3.4 -20.4 Q0 -21 3.4 -20.4 L2.2 -18.8 Q0 -18.2 -2.2 -18.8 Z" fill="#FFFFFF" />
          {npc === 'teacher' && <path d="M-5 -21 Q0 -19 5 -21" fill="none" stroke="#EC4899" strokeWidth="1.6" strokeLinecap="round" />}
        </g>
      ) : (
        <line x1="-4" y1="-20" x2="4" y2="-20" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      )}
    </g>
  );
}
