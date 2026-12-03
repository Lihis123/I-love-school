import type { PlayerMood } from './environments';
import { randomInt } from './prng';
import type {
  AccessoryId,
  BackpackColorId,
  CharacterExpression,
  CharacterProfile,
  ConfrontationNpcId,
  EyeColorId,
  HairColorId,
  HairStyleId,
  OutfitColorId,
  OutfitStyleId,
  SkinToneId,
} from './types';

export interface SkinToneOption {
  id: SkinToneId;
  fill: string;
  shade: string;
  blush: string;
}

export interface HairColorOption {
  id: HairColorId;
  fill: string;
  highlight: string;
}

export interface EyeColorOption {
  id: EyeColorId;
  fill: string;
}

export interface OutfitColorOption {
  id: OutfitColorId;
  primary: string;
  accent: string;
}

export interface BackpackColorOption {
  id: BackpackColorId;
  fill: string;
  trim: string;
}

export const SKIN_TONES: SkinToneOption[] = [
  { id: 'fair', fill: '#FDE6D2', shade: '#F3C7A5', blush: '#FCA5A5' },
  { id: 'light', fill: '#FDE68A', shade: '#F3C969', blush: '#F87171' },
  { id: 'warm', fill: '#F3C69F', shade: '#DBA172', blush: '#EA580C' },
  { id: 'tan', fill: '#D99B66', shade: '#B87B49', blush: '#C2410C' },
  { id: 'brown', fill: '#9C633B', shade: '#7C4B2A', blush: '#B45309' },
  { id: 'deep', fill: '#6B4226', shade: '#4E2E19', blush: '#9A3412' },
];

export const HAIR_STYLES: HairStyleId[] = [
  'short',
  'spiky',
  'bob',
  'long',
  'curly',
  'ponytail',
];

export const HAIR_COLORS: HairColorOption[] = [
  { id: 'brown', fill: '#92400E', highlight: '#B45309' },
  { id: 'blonde', fill: '#EAB308', highlight: '#FEF08A' },
  { id: 'black', fill: '#1E293B', highlight: '#475569' },
  { id: 'auburn', fill: '#B91C1C', highlight: '#EF4444' },
  { id: 'dark_brown', fill: '#451A03', highlight: '#78350F' },
  { id: 'pink', fill: '#EC4899', highlight: '#F9A8D4' },
  { id: 'blue', fill: '#0284C7', highlight: '#38BDF8' },
];

export const EYE_COLORS: EyeColorOption[] = [
  { id: 'dark', fill: '#1E293B' },
  { id: 'blue', fill: '#2563EB' },
  { id: 'green', fill: '#16A34A' },
  { id: 'hazel', fill: '#92400E' },
  { id: 'violet', fill: '#7C3AED' },
];

export const OUTFIT_STYLES: OutfitStyleId[] = ['tshirt', 'hoodie', 'sweater', 'jacket'];

export const OUTFIT_COLORS: OutfitColorOption[] = [
  { id: 'blue', primary: '#2563EB', accent: '#93C5FD' },
  { id: 'red', primary: '#DC2626', accent: '#FCA5A5' },
  { id: 'green', primary: '#16A34A', accent: '#86EFAC' },
  { id: 'purple', primary: '#7C3AED', accent: '#DDD6FE' },
  { id: 'amber', primary: '#D97706', accent: '#FDE68A' },
  { id: 'teal', primary: '#0D9488', accent: '#99F6E4' },
  { id: 'charcoal', primary: '#334155', accent: '#CBD5E1' },
];

export const ACCESSORIES: AccessoryId[] = [
  'none',
  'glasses',
  'round_glasses',
  'cap',
  'beanie',
  'freckles',
];

export const BACKPACK_COLORS: BackpackColorOption[] = [
  { id: 'amber', fill: '#D97706', trim: '#FDE68A' },
  { id: 'navy', fill: '#1E40AF', trim: '#93C5FD' },
  { id: 'crimson', fill: '#B91C1C', trim: '#FCA5A5' },
  { id: 'mint', fill: '#0D9488', trim: '#99F6E4' },
  { id: 'charcoal', fill: '#334155', trim: '#CBD5E1' },
];

export const MAX_CHARACTER_NAME_LEN = 18;

export const DEFAULT_CHARACTER: CharacterProfile = {
  name: '',
  skinTone: 'light',
  hairStyle: 'short',
  hairColor: 'brown',
  eyeColor: 'dark',
  outfitStyle: 'hoodie',
  outfitColor: 'blue',
  accessory: 'none',
  backpackColor: 'amber',
};

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  // Strip control characters and collapse surrounding whitespace
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, MAX_CHARACTER_NAME_LEN);
}

function pickFromList<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback;
}

function pickFromCatalog<T extends { id: string }>(
  raw: unknown,
  catalog: readonly T[],
  fallback: T['id']
): T['id'] {
  return typeof raw === 'string' && catalog.some((item) => item.id === raw)
    ? raw
    : fallback;
}

/**
 * Validates and normalizes an untrusted or partial CharacterProfile into a complete profile.
 */
export function sanitizeCharacterProfile(raw: unknown): CharacterProfile {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CHARACTER };
  }
  const obj = raw as Record<string, unknown>;
  return {
    name: sanitizeName(obj.name),
    skinTone: pickFromCatalog(obj.skinTone, SKIN_TONES, DEFAULT_CHARACTER.skinTone),
    hairStyle: pickFromList(obj.hairStyle, HAIR_STYLES, DEFAULT_CHARACTER.hairStyle),
    hairColor: pickFromCatalog(obj.hairColor, HAIR_COLORS, DEFAULT_CHARACTER.hairColor),
    eyeColor: pickFromCatalog(obj.eyeColor, EYE_COLORS, DEFAULT_CHARACTER.eyeColor),
    outfitStyle: pickFromList(obj.outfitStyle, OUTFIT_STYLES, DEFAULT_CHARACTER.outfitStyle),
    outfitColor: pickFromCatalog(obj.outfitColor, OUTFIT_COLORS, DEFAULT_CHARACTER.outfitColor),
    accessory: pickFromList(obj.accessory, ACCESSORIES, DEFAULT_CHARACTER.accessory),
    backpackColor: pickFromCatalog(
      obj.backpackColor,
      BACKPACK_COLORS,
      DEFAULT_CHARACTER.backpackColor
    ),
  };
}

export interface ResolvedCharacterVisuals {
  profile: CharacterProfile;
  skin: SkinToneOption;
  hair: HairColorOption;
  eye: EyeColorOption;
  outfit: OutfitColorOption;
  backpack: BackpackColorOption;
}

/**
 * Resolves a CharacterProfile (or partial profile) to concrete hex palettes for SVG and Canvas2D.
 */
export function resolveCharacterVisuals(
  input?: Partial<CharacterProfile>
): ResolvedCharacterVisuals {
  const profile = sanitizeCharacterProfile(input);
  const skin = SKIN_TONES.find((s) => s.id === profile.skinTone) ?? SKIN_TONES[1];
  const hair = HAIR_COLORS.find((h) => h.id === profile.hairColor) ?? HAIR_COLORS[0];
  const eye = EYE_COLORS.find((e) => e.id === profile.eyeColor) ?? EYE_COLORS[0];
  const outfit = OUTFIT_COLORS.find((o) => o.id === profile.outfitColor) ?? OUTFIT_COLORS[0];
  const backpack =
    BACKPACK_COLORS.find((b) => b.id === profile.backpackColor) ?? BACKPACK_COLORS[0];

  return { profile, skin, hair, eye, outfit, backpack };
}

/**
 * Generates a deterministic randomized CharacterProfile using the project PRNG.
 */
export function randomizeCharacter(seed: number, keepName = ''): CharacterProfile {
  const r1 = randomInt(seed, 0, SKIN_TONES.length - 1);
  const r2 = randomInt(r1.nextSeed, 0, HAIR_STYLES.length - 1);
  const r3 = randomInt(r2.nextSeed, 0, HAIR_COLORS.length - 1);
  const r4 = randomInt(r3.nextSeed, 0, EYE_COLORS.length - 1);
  const r5 = randomInt(r4.nextSeed, 0, OUTFIT_STYLES.length - 1);
  const r6 = randomInt(r5.nextSeed, 0, OUTFIT_COLORS.length - 1);
  const r7 = randomInt(r6.nextSeed, 0, ACCESSORIES.length - 1);
  const r8 = randomInt(r7.nextSeed, 0, BACKPACK_COLORS.length - 1);

  return {
    name: sanitizeName(keepName),
    skinTone: SKIN_TONES[r1.value].id,
    hairStyle: HAIR_STYLES[r2.value],
    hairColor: HAIR_COLORS[r3.value].id,
    eyeColor: EYE_COLORS[r4.value].id,
    outfitStyle: OUTFIT_STYLES[r5.value],
    outfitColor: OUTFIT_COLORS[r6.value].id,
    accessory: ACCESSORIES[r7.value],
    backpackColor: BACKPACK_COLORS[r8.value].id,
  };
}

/**
 * Maps high-level game mood to a concrete facial expression.
 */
export function moodToExpression(mood: PlayerMood): CharacterExpression {
  switch (mood) {
    case 'happy':
      return 'happy';
    case 'stressed':
      return 'stressed';
    case 'tired':
      return 'tired';
    case 'boosted':
      return 'boosted';
    case 'sneaky':
      return 'sneaky';
    case 'busted':
      return 'busted';
    case 'focus':
    default:
      return 'neutral';
  }
}

/**
 * Maps an event's assetId to the NPC archetype confronting or interacting with the student.
 */
export function getEventConfrontationNpc(assetId: string): ConfrontationNpcId {
  switch (assetId) {
    case 'event_food':
      return 'lunch_staff';
    case 'event_snow':
    case 'event_bus':
    case 'event_sports':
      return 'monitor';
    case 'event_party':
    case 'event_phone':
      return 'classmate';
    default:
      return 'teacher';
  }
}
