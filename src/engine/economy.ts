import hustlesData from '../data/hustles.json';
import seatingData from '../data/seating.json';
import shopItemsData from '../data/shopItems.json';
import type { MiniGameModifiers } from '../minigames/types';
import { clamp } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import { getMutatorById } from './schedule';
import type {
  GearItemId,
  GradeLevel,
  HustleDefinition,
  HustleId,
  HustleOutcomeSummary,
  LessonMutatorId,
  RunHistory,
  RunState,
  SeatingDefinition,
  SeatingPosition,
  ShopItemDefinition,
  ShopItemId,
  SubjectGearModifier,
  SubjectId,
  SubjectMomentum,
} from './types';

export const SHOP_ITEMS = shopItemsData as ShopItemDefinition[];
export const HUSTLES = hustlesData as HustleDefinition[];
export const SEATING_OPTIONS = seatingData as SeatingDefinition[];

export const BASE_CONSUMABLE_SLOTS = 2;

const FALLBACK_SEATING: SeatingDefinition = {
  id: 'middle',
  teacherRepDelta: 0,
  timeMultiplier: 1.0,
  catchMultiplier: 1.0,
  hustleMultiplier: 1.0,
};

export function getSeatingDefinition(seating?: SeatingPosition): SeatingDefinition {
  if (!seating) return SEATING_OPTIONS.find((s) => s.id === 'middle') ?? FALLBACK_SEATING;
  return SEATING_OPTIONS.find((s) => s.id === seating) ?? FALLBACK_SEATING;
}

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

export function getEffectiveHustleMultiplier(
  ownedGear: GearItemId[],
  seating?: SeatingPosition
): number {
  return getHustleMultiplier(ownedGear) * getSeatingDefinition(seating).hustleMultiplier;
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
  seed: number,
  seating?: SeatingPosition
): { outcome: HustleOutcomeSummary; nextSeed: number } {
  const def = getHustleById(hustleId);
  const mult = getEffectiveHustleMultiplier(ownedGear, seating);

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
      clearsCrash: def.clearsCrash,
      grantsStudyBoost: Boolean(def.nextMiniGameBoost),
      canDoubleDown: def.riskChance > 0 && !busted && def.baseCredits > 0,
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

export function getSubjectMomentum(
  history: RunHistory,
  subject: SubjectId
): SubjectMomentum {
  const grades = history.gradeRecords
    .map((r) => r.subjectGrades[subject])
    .filter((g): g is NonNullable<typeof g> => g !== undefined);
  if (grades.length < 2) return null;
  const lastTwo = grades.slice(-2);
  if (lastTwo.every((g) => g >= 9)) return 'star';
  if (lastTwo.every((g) => g <= 4)) return 'target';
  return null;
}

export function getSeatingCatchMultiplier(seating?: SeatingPosition): number {
  return getSeatingDefinition(seating).catchMultiplier;
}

export function getEffectiveGearCatchChance(
  baseChance: number,
  seating?: SeatingPosition,
  mutator?: LessonMutatorId
): number {
  if (baseChance <= 0) return 0;
  const seatingMult = getSeatingDefinition(seating).catchMultiplier;
  const mutatorMult = mutator ? (getMutatorById(mutator)?.catchMultiplier ?? 1.0) : 1.0;
  return clamp(baseChance * seatingMult * mutatorMult, 0.03, 0.85);
}

export function computeMiniGameModifiers(
  run: RunState,
  subject: SubjectId,
  mutator?: LessonMutatorId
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

  // Data-driven seating modifier
  timeMultiplier *= getSeatingDefinition(run.gradeState.seating).timeMultiplier;

  // Data-driven lesson mutator modifier
  const mutDef = mutator ? getMutatorById(mutator) : undefined;
  if (mutDef) {
    timeMultiplier *= mutDef.timeMultiplier;
    zoneMultiplier *= mutDef.zoneMultiplier;
  }

  // Subject momentum perk
  const momentum = getSubjectMomentum(run.history, subject);
  if (momentum === 'star') {
    timeMultiplier *= 1.05;
    zoneMultiplier *= 1.05;
  }

  return {
    timeMultiplier,
    zoneMultiplier,
    mistakeShields,
    boostActiveItemId: run.activeBoostNext?.itemId,
    boostLabelKey:
      run.activeBoostNext?.labelKey ??
      (run.activeBoostNext ? `items.${run.activeBoostNext.itemId}.name` : undefined),
    boostVisualStyle: run.activeBoostNext?.visualStyle,
    sugarCrashActive: Boolean(run.pendingCrash),
  };
}

export function getEffectiveCheatCatchChance(
  item: ShopItemDefinition,
  teacherRep: number,
  seating?: SeatingPosition,
  mutator?: LessonMutatorId,
  teacherLooking?: boolean
): number {
  const cfg = item.inGameAction;
  if (!cfg) return 0;
  let odds =
    teacherRep < cfg.lowRepThreshold ? cfg.lowRepCatchChance : cfg.baseCatchChance;
  odds *= getSeatingDefinition(seating).catchMultiplier;
  const mutDef = mutator ? getMutatorById(mutator) : undefined;
  if (mutDef) odds *= mutDef.catchMultiplier;
  if (teacherLooking === false) odds *= 0.45;
  else if (teacherLooking === true) odds *= 1.8;
  return clamp(odds, 0.04, 0.85);
}

export function rollInGameActionCatch(
  item: ShopItemDefinition,
  teacherRep: number,
  seed: number,
  seating?: SeatingPosition,
  mutator?: LessonMutatorId,
  teacherLooking?: boolean
): { caught: boolean; nextSeed: number } {
  const cfg = item.inGameAction;
  if (!cfg) return { caught: false, nextSeed: seed };
  const odds = getEffectiveCheatCatchChance(
    item,
    teacherRep,
    seating,
    mutator,
    teacherLooking
  );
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

export function getHallwayRumorKey(run: RunState): string {
  if (run.history.energyDrinksConsumed >= 3) return 'rumors.energyLegend';
  if (run.history.timesCaughtCheating >= 2) return 'rumors.cheatSuspect';
  if (run.history.repeatedGrades.length >= 1) return 'rumors.repeatVeteran';
  if (run.teacherRep >= 80 && run.classRep < 40) return 'rumors.teachersPet';
  if (run.classRep >= 78) return 'rumors.classIcon';
  if (run.teacherRep < 30) return 'rumors.troublemaker';
  if (run.grade >= 7) return 'rumors.ylakouluVibe';
  if (run.ownedGear.length >= 2) return 'rumors.gearedUp';
  return 'rumors.default';
}
