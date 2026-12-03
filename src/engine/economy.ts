import hustlesData from '../data/hustles.json';
import seatingData from '../data/seating.json';
import shopItemsData from '../data/shopItems.json';
import type { MiniGameModifiers } from '../minigames/types';
import { clamp, getSubjectCategory } from './grading';
import { nextRandom } from './prng';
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
  ShopOfferSlot,
  SubjectGearModifier,
  SubjectId,
  SubjectMomentum,
} from './types';

export const SHOP_ITEMS = shopItemsData as ShopItemDefinition[];
export const HUSTLES = hustlesData as HustleDefinition[];
export const SEATING_OPTIONS = seatingData as SeatingDefinition[];

export const BASE_CONSUMABLE_SLOTS = 2;
export const SHOP_SLOTS_COUNT = 3;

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

export function getHustleRiskMultiplier(ownedGear: GearItemId[]): number {
  let mult = 1.0;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    if (def?.passive?.hustleRiskMultiplier) {
      mult *= def.passive.hustleRiskMultiplier;
    }
  }
  return mult;
}

export function getGlobalCatchMultiplier(ownedGear: GearItemId[]): number {
  let mult = 1.0;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    if (def?.passive?.catchMultiplier) {
      mult *= def.passive.catchMultiplier;
    }
  }
  return mult;
}

export function getCampusSpeedMultiplier(ownedGear: GearItemId[]): number {
  let mult = 1.0;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    if (def?.passive?.campusSpeedMultiplier) {
      mult *= def.passive.campusSpeedMultiplier;
    }
  }
  return mult;
}

export function getStealthConeMultiplier(ownedGear: GearItemId[]): number {
  let mult = 1.0;
  for (const gearId of ownedGear) {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    if (def?.passive?.stealthConeMultiplier) {
      mult *= def.passive.stealthConeMultiplier;
    }
  }
  return mult;
}

export function hasPatrolRadar(ownedGear: GearItemId[]): boolean {
  return ownedGear.some((gearId) => {
    const def = SHOP_ITEMS.find((i) => i.id === gearId);
    return Boolean(def?.passive?.patrolRadar);
  });
}

export function getEffectiveHustleMultiplier(
  ownedGear: GearItemId[],
  seating?: SeatingPosition
): number {
  return getHustleMultiplier(ownedGear) * getSeatingDefinition(seating).hustleMultiplier;
}

export function calculateDiplomaAllowance(gpa: number, teacherRep: number): number {
  const teacherRepBonus = Math.round(clamp(teacherRep, 0, 100) / 20);
  return 6 + Math.round((gpa - 4) * 3) + teacherRepBonus;
}

function pickWeightedItems(
  pool: ShopItemDefinition[],
  count: number,
  seed: number
): { picked: ShopItemDefinition[]; nextSeed: number } {
  const remaining = [...pool];
  const picked: ShopItemDefinition[] = [];
  let currentSeed = seed;

  while (picked.length < count && remaining.length > 0) {
    const totalWeight = remaining.reduce((sum, item) => sum + (item.shopWeight ?? 1), 0);
    const roll = nextRandom(currentSeed);
    currentSeed = roll.nextSeed;
    let cursor = roll.value * totalWeight;
    let chosenIdx = 0;
    for (let i = 0; i < remaining.length; i++) {
      cursor -= remaining[i].shopWeight ?? 1;
      if (cursor <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(remaining[chosenIdx]);
    remaining.splice(chosenIdx, 1);
  }

  return { picked, nextSeed: currentSeed };
}

export function getShopRotation(
  ownedGear: GearItemId[],
  seed: number,
  grade: GradeLevel = 1,
  vendorFilter?: 'kiosk' | 'shady'
): { items: ShopItemDefinition[]; offers: ShopOfferSlot[]; nextSeed: number } {
  const isGradeEligible = (item: ShopItemDefinition) =>
    (item.minGrade === undefined || grade >= item.minGrade) &&
    (item.maxGrade === undefined || grade <= item.maxGrade);

  const isVendorEligible = (item: ShopItemDefinition) => {
    if (!vendorFilter) return true;
    const v = item.vendor ?? 'both';
    return v === 'both' || v === vendorFilter;
  };

  const availableGear = SHOP_ITEMS.filter(
    (item) =>
      item.type === 'gear' &&
      !ownedGear.includes(item.id) &&
      isGradeEligible(item) &&
      isVendorEligible(item)
  );
  const consumables = SHOP_ITEMS.filter(
    (item) =>
      item.type === 'consumable' &&
      isGradeEligible(item) &&
      isVendorEligible(item)
  );

  // Strictly 3 items per shop visit: prefer 1-2 gear + 1-2 consumables
  const gearTarget = availableGear.length > 0 ? (seed % 2 === 0 ? 2 : 1) : 0;
  const gearPick = pickWeightedItems(availableGear, Math.min(gearTarget, SHOP_SLOTS_COUNT), seed);
  const neededConsumables = SHOP_SLOTS_COUNT - gearPick.picked.length;
  const consPick = pickWeightedItems(consumables, neededConsumables, gearPick.nextSeed);

  let combined = [...gearPick.picked, ...consPick.picked];
  let nextSeed = consPick.nextSeed;

  // Backfill if consumables pool was smaller than needed
  if (combined.length < SHOP_SLOTS_COUNT) {
    const usedIds = new Set(combined.map((i) => i.id));
    const extraPool = [...availableGear, ...consumables].filter((i) => !usedIds.has(i.id));
    const backfill = pickWeightedItems(extraPool, SHOP_SLOTS_COUNT - combined.length, nextSeed);
    combined = [...combined, ...backfill.picked];
    nextSeed = backfill.nextSeed;
  }

  return {
    items: combined,
    offers: combined.map((i) => ({ itemId: i.id, sold: false })),
    nextSeed,
  };
}

export function getKioskRotation(
  ownedGear: GearItemId[],
  seed: number,
  grade: GradeLevel = 1
): { items: ShopItemDefinition[]; offers: ShopOfferSlot[]; nextSeed: number } {
  return getShopRotation(ownedGear, seed, grade, 'kiosk');
}

export function getShadyRotation(
  ownedGear: GearItemId[],
  seed: number,
  grade: GradeLevel = 1
): {
  offers: Array<{ itemId: ShopItemId; price: number; discounted: boolean; sold: boolean }>;
  nextSeed: number;
} {
  const rot = getShopRotation(ownedGear, seed, grade, 'shady');
  let currentSeed = rot.nextSeed;
  const offers = rot.items.map((item) => {
    const discountRoll = nextRandom(currentSeed);
    currentSeed = discountRoll.nextSeed;
    const discounted = item.type === 'gear' && discountRoll.value < 0.45;
    const price = discounted ? Math.max(8, Math.round(item.cost * 0.8)) : item.cost;
    return {
      itemId: item.id,
      price,
      discounted,
      sold: false,
    };
  });
  return { offers, nextSeed: currentSeed };
}

export function resolveRecessHustle(
  hustleId: HustleId,
  ownedGear: GearItemId[],
  seed: number,
  seating?: SeatingPosition,
  monitorNearby?: boolean
): { outcome: HustleOutcomeSummary; nextSeed: number } {
  const def = getHustleById(hustleId);
  const mult = getEffectiveHustleMultiplier(ownedGear, seating);
  const proximityMult = monitorNearby === undefined ? 1.0 : monitorNearby ? 1.45 : 0.75;
  const riskMult = getHustleRiskMultiplier(ownedGear) * proximityMult;

  let nextSeed = seed;
  let busted = false;
  if (def.riskChance > 0) {
    const roll = nextRandom(seed);
    nextSeed = roll.nextSeed;
    busted = roll.value < clamp(def.riskChance * riskMult, 0.03, 0.9);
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

export function getInGameActionConsumables(ownedConsumables: ShopItemId[]): ShopItemDefinition[] {
  return ownedConsumables
    .map((id) => SHOP_ITEMS.find((i) => i.id === id))
    .filter((def): def is ShopItemDefinition => Boolean(def?.inGameAction));
}

export function getInGameSkipConsumables(ownedConsumables: ShopItemId[]): ShopItemDefinition[] {
  return getInGameActionConsumables(ownedConsumables).filter(
    (def) => def.inGameAction?.type === 'skip_question'
  );
}

export function getGearModifiersForSubject(
  item: ShopItemDefinition,
  subject: SubjectId
): SubjectGearModifier[] {
  const passive = item.passive;
  if (!passive) return [];
  const mods: SubjectGearModifier[] = [];
  if (passive.allSubjects) mods.push(passive.allSubjects);
  const category = getSubjectCategory(subject);
  const catMod = passive.categoryModifiers?.[category];
  if (catMod) mods.push(catMod);
  const subMod = passive.subjectModifiers?.[subject];
  if (subMod) mods.push(subMod);
  return mods;
}

export function getToggleableGearForSubject(
  ownedGear: GearItemId[],
  subject: SubjectId
): Array<{ item: ShopItemDefinition; mod: SubjectGearModifier }> {
  const result: Array<{ item: ShopItemDefinition; mod: SubjectGearModifier }> = [];
  for (const gearId of ownedGear) {
    const item = SHOP_ITEMS.find((i) => i.id === gearId);
    if (!item) continue;
    const mods = getGearModifiersForSubject(item, subject);
    for (const mod of mods) {
      if (mod.toggleableUntilGrade !== undefined) {
        result.push({ item, mod });
        break;
      }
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
  const category = getSubjectCategory(subject);
  const grades: number[] = [];
  for (const record of history.gradeRecords) {
    const direct = record.subjectGrades[subject];
    if (direct !== undefined) {
      grades.push(direct);
      continue;
    }
    for (const [subKey, val] of Object.entries(record.subjectGrades)) {
      if (val !== undefined && getSubjectCategory(subKey as SubjectId) === category) {
        grades.push(val);
      }
    }
  }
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
  mutator?: LessonMutatorId,
  ownedGear: GearItemId[] = []
): number {
  if (baseChance <= 0) return 0;
  const seatingMult = getSeatingDefinition(seating).catchMultiplier;
  const mutatorMult = mutator ? (getMutatorById(mutator)?.catchMultiplier ?? 1.0) : 1.0;
  const gearMult = getGlobalCatchMultiplier(ownedGear);
  return clamp(baseChance * seatingMult * mutatorMult * gearMult, 0.03, 0.85);
}

export function computeMiniGameModifiers(
  run: RunState,
  subject: SubjectId,
  mutator?: LessonMutatorId
): MiniGameModifiers {
  let timeMultiplier = 1.0;
  let zoneMultiplier = 1.0;
  let mistakeShields = 0;
  let scoreBonus = 0;

  for (const gearId of run.ownedGear) {
    if (run.gradeState.gearCaughtThisLesson === gearId) continue;

    const item = SHOP_ITEMS.find((i) => i.id === gearId);
    if (!item) continue;
    const mods = getGearModifiersForSubject(item, subject);
    for (const mod of mods) {
      if (!isGearActiveForSubject(gearId, mod, run.grade, run.gearToggles)) {
        continue;
      }
      if (mod.timeMultiplier) timeMultiplier *= mod.timeMultiplier;
      if (mod.zoneMultiplier) zoneMultiplier *= mod.zoneMultiplier;
      if (mod.mistakeShields) mistakeShields += mod.mistakeShields;
      if (mod.scoreBonus) scoreBonus += mod.scoreBonus;
    }
  }

  if (run.activeBoostNext) {
    timeMultiplier *= run.activeBoostNext.timeMultiplier;
    zoneMultiplier *= run.activeBoostNext.zoneMultiplier;
    mistakeShields += run.activeBoostNext.mistakeShields ?? 0;
  }

  if (run.pendingCrash) {
    timeMultiplier *= run.pendingCrash.timeMultiplier;
    zoneMultiplier *= run.pendingCrash.zoneMultiplier;
  }

  if (run.gradeState.campus?.tardyPenaltyActive) {
    timeMultiplier *= 0.9;
  } else {
    timeMultiplier *= getSeatingDefinition(run.gradeState.seating).timeMultiplier;
  }

  const period = run.gradeState.campus?.period;
  if (
    run.gradeState.campus?.hungryDebuff &&
    (period === 'CLASS_4' || period === 'CLASS_5')
  ) {
    timeMultiplier *= 0.95;
  }

  const mutDef = mutator ? getMutatorById(mutator) : undefined;
  if (mutDef) {
    timeMultiplier *= mutDef.timeMultiplier;
    zoneMultiplier *= mutDef.zoneMultiplier;
  }

  const momentum = getSubjectMomentum(run.history, subject);
  if (momentum === 'star') {
    timeMultiplier *= 1.04;
    zoneMultiplier *= 1.04;
  }

  return {
    timeMultiplier,
    zoneMultiplier,
    mistakeShields,
    scoreBonus,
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
  teacherLooking?: boolean,
  ownedGear: GearItemId[] = []
): number {
  const cfg = item.inGameAction;
  if (!cfg) return 0;
  let odds =
    teacherRep < cfg.lowRepThreshold ? cfg.lowRepCatchChance : cfg.baseCatchChance;
  odds *= getSeatingDefinition(seating).catchMultiplier;
  const mutDef = mutator ? getMutatorById(mutator) : undefined;
  if (mutDef) odds *= mutDef.catchMultiplier;
  odds *= getGlobalCatchMultiplier(ownedGear);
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
  teacherLooking?: boolean,
  ownedGear: GearItemId[] = []
): { caught: boolean; nextSeed: number } {
  const cfg = item.inGameAction;
  if (!cfg) return { caught: false, nextSeed: seed };
  const odds = getEffectiveCheatCatchChance(
    item,
    teacherRep,
    seating,
    mutator,
    teacherLooking,
    ownedGear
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
