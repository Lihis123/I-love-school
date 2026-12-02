import hustlesData from '../data/hustles.json';
import shopItemsData from '../data/shopItems.json';
import type { MiniGameModifiers } from '../minigames/types';
import { clamp } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import type {
  GearItemId,
  GradeLevel,
  HustleDefinition,
  HustleId,
  HustleOutcomeSummary,
  RunState,
  ShopItemDefinition,
  ShopItemId,
  SubjectGearModifier,
  SubjectId,
} from './types';

export const SHOP_ITEMS = shopItemsData as ShopItemDefinition[];
export const HUSTLES = hustlesData as HustleDefinition[];

export const BASE_CONSUMABLE_SLOTS = 2;

export function getShopItem(id: ShopItemId): ShopItemDefinition {
  const found = SHOP_ITEMS.find((i) => i.id === id);
  if (!found) {
    throw new Error(`Unknown shop item: ${id}`);
  }
  return found;
}

export function getHustleById(id: HustleId): HustleDefinition {
  const found = HUSTLES.find((h) => h.id === id);
  if (!found) {
    throw new Error(`Unknown hustle: ${id}`);
  }
  return found;
}

export function getMinHustleUnlockRep(): number {
  const active = HUSTLES.filter((h) => h.minClassRep > 0);
  if (active.length === 0) return 0;
  return Math.min(...active.map((h) => h.minClassRep));
}

export function getMaxConsumables(ownedGear: GearItemId[]): number {
  let slots = BASE_CONSUMABLE_SLOTS;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    slots += def?.passive?.extraConsumableSlots ?? 0;
  }
  return slots;
}

export function getHustleMultiplier(ownedGear: GearItemId[]): number {
  let mult = 1.0;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    if (def?.passive?.hustlePayoutMultiplier) {
      mult *= def.passive.hustlePayoutMultiplier;
    }
  }
  return mult;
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
    (item) => item.type === 'gear' && !ownedGear.includes(item.id)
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

export function resolveRecessHustle(
  hustleId: HustleId,
  ownedGear: GearItemId[],
  seed: number
): { outcome: HustleOutcomeSummary; nextSeed: number } {
  const def = getHustleById(hustleId);
  const mult = getHustleMultiplier(ownedGear);

  let nextSeed = seed;
  let busted = false;
  if (def.riskChance > 0) {
    const roll = nextRandom(seed);
    nextSeed = roll.nextSeed;
    busted = roll.value < def.riskChance;
  }

  return {
    outcome: {
      hustleId,
      creditsDelta: Math.round(def.baseCredits * mult),
      teacherRepDelta: def.teacherRepDelta + (busted ? def.riskTeacherRepDelta : 0),
      classRepDelta: def.classRepDelta,
      behaviorDelta: def.behaviorDelta + (busted ? def.riskBehaviorDelta : 0),
      busted,
    },
    nextSeed,
  };
}

export function isInstantConsumable(id: ShopItemId): boolean {
  const def = SHOP_ITEMS.find((i) => i.id === id);
  return Boolean(def?.instantUse);
}

export function getPreGameBoostConsumables(ownedConsumables: ShopItemId[]): ShopItemDefinition[] {
  const uniqueIds = Array.from(new Set(ownedConsumables));
  return uniqueIds
    .map((id) => SHOP_ITEMS.find((i) => i.id === id))
    .filter((def): def is ShopItemDefinition => Boolean(def?.onUse?.nextMiniGameBoost));
}

export function getInGameSkipConsumables(ownedConsumables: ShopItemId[]): ShopItemDefinition[] {
  return ownedConsumables
    .map((id) => SHOP_ITEMS.find((i) => i.id === id))
    .filter((def): def is ShopItemDefinition => def?.inGameAction?.type === 'skip_question');
}

export function getToggleableGearForSubject(
  ownedGear: GearItemId[],
  subject: SubjectId
): Array<{ item: ShopItemDefinition; mod: SubjectGearModifier }> {
  const result: Array<{ item: ShopItemDefinition; mod: SubjectGearModifier }> = [];
  for (const gearId of ownedGear) {
    const item = SHOP_ITEMS.find((i) => i.id === gearId);
    const mod = item?.passive?.subjectModifiers?.[subject];
    if (item && mod && mod.toggleableUntilGrade !== undefined) {
      result.push({ item, mod });
    }
  }
  return result;
}

export function isGearActiveForSubject(
  gearId: GearItemId,
  mod: SubjectGearModifier,
  grade: GradeLevel,
  gearToggles: Record<GearItemId, boolean>
): boolean {
  if (mod.toggleableUntilGrade === undefined || grade > mod.toggleableUntilGrade) {
    return true;
  }
  return gearToggles[gearId] ?? true;
}

export function computeMiniGameModifiers(
  run: RunState,
  subject: SubjectId
): MiniGameModifiers {
  let timeMultiplier = 1.0;
  let zoneMultiplier = 1.0;
  let mistakeShields = 0;

  for (const gearId of run.ownedGear) {
    // If this gear was confiscated at the start of this lesson, its bonus is disabled
    if (run.gradeState.gearCaughtThisLesson === gearId) continue;

    const item = SHOP_ITEMS.find((i) => i.id === gearId);
    const mod = item?.passive?.subjectModifiers?.[subject];
    if (!mod) continue;

    if (!isGearActiveForSubject(gearId, mod, run.grade, run.gearToggles)) {
      continue;
    }

    if (mod.timeMultiplier) timeMultiplier *= mod.timeMultiplier;
    if (mod.zoneMultiplier) zoneMultiplier *= mod.zoneMultiplier;
    if (mod.mistakeShields) mistakeShields += mod.mistakeShields;
  }

  if (run.activeBoostNext) {
    timeMultiplier *= run.activeBoostNext.timeMultiplier;
    zoneMultiplier *= run.activeBoostNext.zoneMultiplier;
  }

  if (run.pendingCrash) {
    timeMultiplier *= run.pendingCrash.timeMultiplier;
    zoneMultiplier *= run.pendingCrash.zoneMultiplier;
  }

  return {
    timeMultiplier,
    zoneMultiplier,
    mistakeShields,
    boostActiveItemId: run.activeBoostNext?.itemId,
    sugarCrashActive: Boolean(run.pendingCrash),
  };
}

export function rollInGameActionCatch(
  item: ShopItemDefinition,
  teacherRep: number,
  seed: number
): { caught: boolean; nextSeed: number } {
  const cfg = item.inGameAction;
  if (!cfg) return { caught: false, nextSeed: seed };
  const odds =
    teacherRep < cfg.lowRepThreshold ? cfg.lowRepCatchChance : cfg.baseCatchChance;
  const roll = nextRandom(seed);
  return {
    caught: roll.value < odds,
    nextSeed: roll.nextSeed,
  };
}

export function rollProbability(
  chance: number,
  seed: number
): { hit: boolean; nextSeed: number } {
  if (chance <= 0) return { hit: false, nextSeed: seed };
  const roll = nextRandom(seed);
  return {
    hit: roll.value < chance,
    nextSeed: roll.nextSeed,
  };
}
