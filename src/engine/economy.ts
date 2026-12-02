import shopItemsData from '../data/shopItems.json';
import { clamp } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import type {
  ConsumableItemId,
  GearItemId,
  HustleId,
  HustleOutcomeSummary,
  ShopItemDefinition,
  ShopItemId,
} from './types';

export const SHOP_ITEMS = shopItemsData as ShopItemDefinition[];

export function getShopItem(id: ShopItemId): ShopItemDefinition {
  const found = SHOP_ITEMS.find((i) => i.id === id);
  if (!found) {
    throw new Error(`Unknown shop item: ${id}`);
  }
  return found;
}

export function getMaxConsumables(ownedGear: GearItemId[]): number {
  return ownedGear.includes('item_backpack') ? 3 : 2;
}

export function calculateDiplomaAllowance(gpa: number, teacherRep: number): number {
  const teacherRepBonus = Math.round(clamp(teacherRep, 0, 100) / 10);
  return 15 + Math.round((gpa - 4) * 5) + teacherRepBonus;
}

export function getShopRotation(
  ownedGear: GearItemId[],
  seed: number
): { items: ShopItemDefinition[]; nextSeed: number } {
  const availableGear = SHOP_ITEMS.filter(
    (item) => item.type === 'gear' && !ownedGear.includes(item.id as GearItemId)
  );
  const consumables = SHOP_ITEMS.filter((item) => item.type === 'consumable');

  const shuffledGear = shuffleWithSeed(availableGear, seed);
  const selectedGear = shuffledGear.items.slice(0, 3);
  const neededConsumables = Math.min(consumables.length, 6 - selectedGear.length);
  const shuffledConsumables = shuffleWithSeed(consumables, shuffledGear.nextSeed);
  const selectedConsumables = shuffledConsumables.items.slice(0, neededConsumables);

  return {
    items: [...selectedGear, ...selectedConsumables],
    nextSeed: shuffledConsumables.nextSeed,
  };
}

export function getHustleMultiplier(ownedGear: GearItemId[]): number {
  return ownedGear.includes('item_backpack') ? 1.35 : 1.0;
}

export function resolveRecessHustle(
  hustleId: HustleId,
  ownedGear: GearItemId[],
  seed: number
): { outcome: HustleOutcomeSummary; nextSeed: number } {
  const mult = getHustleMultiplier(ownedGear);

  if (hustleId === 'hustle_skip') {
    return {
      outcome: {
        hustleId,
        creditsDelta: 0,
        teacherRepDelta: 0,
        classRepDelta: 0,
        behaviorDelta: 0,
        busted: false,
      },
      nextSeed: seed,
    };
  }

  if (hustleId === 'hustle_candy') {
    return {
      outcome: {
        hustleId,
        creditsDelta: Math.round(15 * mult),
        teacherRepDelta: -5,
        classRepDelta: 0,
        behaviorDelta: 0,
        busted: false,
      },
      nextSeed: seed,
    };
  }

  if (hustleId === 'hustle_homework') {
    const roll = nextRandom(seed);
    const busted = roll.value < 0.25;
    return {
      outcome: {
        hustleId,
        creditsDelta: Math.round(25 * mult),
        teacherRepDelta: busted ? -15 : 0,
        classRepDelta: 5,
        behaviorDelta: 0,
        busted,
      },
      nextSeed: roll.nextSeed,
    };
  }

  // hustle_stickers
  const roll = nextRandom(seed);
  const busted = roll.value < 0.30;
  return {
    outcome: {
      hustleId,
      creditsDelta: Math.round(35 * mult),
      teacherRepDelta: 0,
      classRepDelta: 10,
      behaviorDelta: busted ? -1 : 0,
      busted,
    },
    nextSeed: roll.nextSeed,
  };
}

export function rollCheatCatch(
  teacherRep: number,
  seed: number
): { caught: boolean; nextSeed: number } {
  const odds = teacherRep < 30 ? 0.35 : 0.20;
  const roll = nextRandom(seed);
  return {
    caught: roll.value < odds,
    nextSeed: roll.nextSeed,
  };
}

export function rollCalculatorConfiscation(
  grade: number,
  seed: number
): { caught: boolean; nextSeed: number } {
  if (grade >= 5) {
    return { caught: false, nextSeed: seed };
  }
  const roll = nextRandom(seed);
  return {
    caught: roll.value < 0.25,
    nextSeed: roll.nextSeed,
  };
}

export function rollCandyConfiscation(seed: number): { caught: boolean; nextSeed: number } {
  const roll = nextRandom(seed);
  return {
    caught: roll.value < 0.20,
    nextSeed: roll.nextSeed,
  };
}

export function isSocialConsumable(id: ConsumableItemId): boolean {
  return id === 'item_apple' || id === 'item_candy';
}
