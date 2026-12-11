export type Language = string;

export type SkinToneId = 'fair' | 'light' | 'warm' | 'tan' | 'brown' | 'deep';
export type HairStyleId = 'short' | 'spiky' | 'bob' | 'long' | 'curly' | 'ponytail';
export type HairColorId = 'brown' | 'blonde' | 'black' | 'auburn' | 'dark_brown' | 'pink' | 'blue';
export type EyeColorId = 'dark' | 'blue' | 'green' | 'hazel' | 'violet';
export type OutfitStyleId = 'tshirt' | 'hoodie' | 'sweater' | 'jacket';
export type OutfitColorId = 'blue' | 'red' | 'green' | 'purple' | 'amber' | 'teal' | 'charcoal';
export type AccessoryId = 'none' | 'glasses' | 'round_glasses' | 'cap' | 'beanie' | 'freckles';
export type BackpackColorId = 'amber' | 'navy' | 'crimson' | 'mint' | 'charcoal';

export type CharacterExpression =
  | 'neutral'
  | 'happy'
  | 'smirk'
  | 'stressed'
  | 'shocked'
  | 'tired'
  | 'boosted'
  | 'sneaky'
  | 'dizzy'
  | 'busted';

export type ConfrontationNpcId =
  | 'teacher'
  | 'principal'
  | 'shady'
  | 'classmate'
  | 'monitor'
  | 'lunch_staff';

export interface CharacterProfile {
  name: string;
  skinTone: SkinToneId;
  hairStyle: HairStyleId;
  hairColor: HairColorId;
  eyeColor: EyeColorId;
  outfitStyle: OutfitStyleId;
  outfitColor: OutfitColorId;
  accessory: AccessoryId;
  backpackColor: BackpackColorId;
}

export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type GradeValue = 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type SchoolPhase = 'alakoulu' | 'ylakoulu';

export type SubjectCategory = 'stem' | 'verbal' | 'action' | 'practical';

export type SubjectId =
  | 'math_early'
  | 'language_early'
  | 'memory_early'
  | 'pe_mid'
  | 'english_mid'
  | 'crafts_mid'
  | 'bio_music_late'
  | 'algebra_late'
  | 'it_late';

export type RoomId =
  | 'hallway_lockers'
  | 'classroom_desk'
  | 'art_science_room'
  | 'woodshop_workshop'
  | 'gym_track'
  | 'music_bio_lab'
  | 'computer_lab'
  | 'recess_yard'
  | 'cafeteria'
  | 'kiosk_shop'
  | 'nurse_office'
  | 'library_study'
  | 'principals_office'
  | 'summer_classroom'
  | 'auditorium_ceremony';

export type VendorId = 'kiosk' | 'shady';

export type SchoolPeriod =
  | 'MORNING_ARRIVAL'
  | 'PASSING_1'
  | 'CLASS_1'
  | 'PASSING_2'
  | 'CLASS_2'
  | 'RECESS'
  | 'PASSING_3'
  | 'CLASS_3'
  | 'LUNCH'
  | 'PASSING_4'
  | 'CLASS_4'
  | 'PASSING_5'
  | 'CLASS_5'
  | 'DISMISSAL';

export type GearItemId = string;
export type ConsumableItemId = string;
export type ShopItemId = string;
export type HustleId = string;

export type GamePhase =
  | 'GRADE_INTRO'
  | 'CAMPUS_ROAM'
  | 'ROOM_VIEW'
  | 'PRE_MINIGAME'
  | 'MINIGAME'
  | 'MINIGAME_RESULT'
  | 'SCHOOL_EVENT'
  | 'EVENT_OUTCOME'
  | 'RECESS_HUSTLE'
  | 'RECESS_OUTCOME'
  | 'DIPLOMA'
  | 'SUMMER_SCHOOL'
  | 'HELD_BACK'
  | 'GRADUATION_DIPLOMA'
  | 'ENDING_REVEAL';

export type SeatingPosition = string;

export type LessonMutatorId = string;

export type YearlyDareId = string;

export type SubjectMomentum = 'star' | 'target' | null;

export interface SeatingDefinition {
  id: SeatingPosition;
  teacherRepDelta: number;
  timeMultiplier: number;
  catchMultiplier: number;
  hustleMultiplier: number;
}

export interface MutatorDefinition {
  id: LessonMutatorId;
  minGrade: GradeLevel;
  timeMultiplier: number;
  zoneMultiplier: number;
  catchMultiplier: number;
  bonusMinGrade?: GradeValue;
  bonusCredits?: number;
  bonusTeacherRep?: number;
}

export interface DareCondition {
  subjectMinGrade?: { subject: SubjectId; minGrade: GradeValue };
  categoryMinGrade?: { category: SubjectCategory; minGrade: GradeValue };
  maxConsumablesUsed?: number;
  requireHustle?: boolean;
  minGpa?: number;
}

export interface DareReward {
  credits?: number;
  teacherRep?: number;
  classRep?: number;
}

export interface DareDefinition {
  id: YearlyDareId;
  condition: DareCondition;
  reward: DareReward;
}

export type GradeStep =
  | { type: 'minigame'; subject: SubjectId; mutator?: LessonMutatorId }
  | { type: 'event'; eventId: string }
  | { type: 'hustle' };

export interface ScheduledClassSlot {
  slotIndex: 0 | 1 | 2 | 3 | 4;
  subject: SubjectId;
  roomId: RoomId;
  mutator?: LessonMutatorId;
  mutatorRevealed?: boolean;
  completed: boolean;
  tardy?: boolean;
  score?: number;
}

export interface SubjectDefinition {
  id: SubjectId;
  category: SubjectCategory;
  minGrade: GradeLevel;
  maxGrade: GradeLevel;
  baseDurationSeconds: number;
  tierAssets: Record<'1' | '2' | '3', string>;
}

export interface NextMiniGameBoostEffect {
  timeMultiplier: number;
  zoneMultiplier: number;
  crashTimeMultiplier: number;
  crashZoneMultiplier: number;
  mistakeShields?: number;
  visualStyle?: 'energy';
}

export interface HustleDefinition {
  id: HustleId;
  minClassRep: number;
  baseCredits: number;
  teacherRepDelta: number;
  classRepDelta: number;
  behaviorDelta: number;
  riskChance: number;
  riskTeacherRepDelta: number;
  riskBehaviorDelta: number;
  clearsCrash?: boolean;
  nextMiniGameBoost?: NextMiniGameBoostEffect;
}

export interface SubjectGearModifier {
  timeMultiplier?: number;
  zoneMultiplier?: number;
  mistakeShields?: number;
  scoreBonus?: number;
  toggleableUntilGrade?: GradeLevel;
  catchChance?: number;
  catchTeacherRepDelta?: number;
  catchBehaviorDelta?: number;
}

export interface ItemPurchaseEffect {
  teacherRepDelta?: number;
  classRepDelta?: number;
  behaviorDelta?: number;
}

export interface ItemUseEffect {
  teacherRepDelta?: number;
  classRepDelta?: number;
  behaviorDelta?: number;
  confiscationChance?: number;
  confiscationTeacherRepDelta?: number;
  clearsCrash?: boolean;
  tracksStat?: 'energyDrinksConsumed';
  nextMiniGameBoost?: NextMiniGameBoostEffect;
}

export interface ItemPassiveEffect {
  extraConsumableSlots?: number;
  hustlePayoutMultiplier?: number;
  hustleRiskMultiplier?: number;
  catchMultiplier?: number;
  campusSpeedMultiplier?: number;
  stealthConeMultiplier?: number;
  patrolRadar?: boolean;
  allSubjects?: SubjectGearModifier;
  categoryModifiers?: Partial<Record<SubjectCategory, SubjectGearModifier>>;
  subjectModifiers?: Partial<Record<SubjectId, SubjectGearModifier>>;
}

export interface ItemInGameAction {
  type: 'skip_question' | 'add_time';
  extraSeconds?: number;
  baseCatchChance: number;
  lowRepThreshold: number;
  lowRepCatchChance: number;
  caughtTeacherRepDelta: number;
}

export interface ShopItemDefinition {
  id: ShopItemId;
  type: 'gear' | 'consumable';
  cost: number;
  assetId: string;
  vendor?: 'kiosk' | 'shady' | 'both';
  minGrade?: GradeLevel;
  maxGrade?: GradeLevel;
  shopWeight?: number;
  instantUse?: boolean;
  onPurchase?: ItemPurchaseEffect;
  onUse?: ItemUseEffect;
  passive?: ItemPassiveEffect;
  inGameAction?: ItemInGameAction;
}

export interface ShopOfferSlot {
  itemId: ShopItemId;
  sold: boolean;
}

export interface ShadyOfferSlot {
  itemId: ShopItemId;
  price: number;
  discounted: boolean;
  sold: boolean;
}

export interface ActiveBoostState {
  itemId: ConsumableItemId;
  labelKey?: string;
  timeMultiplier: number;
  zoneMultiplier: number;
  crashTimeMultiplier: number;
  crashZoneMultiplier: number;
  mistakeShields?: number;
  visualStyle?: 'energy';
}

export interface PendingCrashState {
  timeMultiplier: number;
  zoneMultiplier: number;
}

export interface ShopPurchaseFeedback {
  itemId: ShopItemId;
  vendor?: VendorId;
  confiscated: boolean;
  teacherRepDelta: number;
  classRepDelta: number;
  storedInLocker?: boolean;
}

export interface RoomActionOutcome {
  actionId: string;
  roomId: RoomId;
  busted: boolean;
  creditsDelta: number;
  teacherRepDelta: number;
  classRepDelta: number;
  behaviorDelta: number;
  staminaDelta: number;
  clearsCrash?: boolean;
  clearsHungry?: boolean;
  marksAteLunch?: boolean;
  revealsMutators?: boolean;
}

export interface GradeRecord {
  grade: GradeLevel;
  subjectGrades: Partial<Record<SubjectId, GradeValue>>;
  behaviorGrade: GradeValue;
  gpa: number;
  allowanceEarned: number;
  caughtCheating: boolean;
  mercyPassed: boolean;
}

export interface EventOutcomeSummary {
  eventId: string;
  choiceIndex: number;
  teacherRepDelta: number;
  classRepDelta: number;
  behaviorDelta: number;
  creditsDelta: number;
}

export interface HustleOutcomeSummary {
  hustleId: HustleId;
  creditsDelta: number;
  teacherRepDelta: number;
  classRepDelta: number;
  behaviorDelta: number;
  busted: boolean;
  clearsCrash?: boolean;
  grantsStudyBoost?: boolean;
  canDoubleDown?: boolean;
  doubledDown?: boolean;
}

export interface LastMiniGameResult {
  subject: SubjectId;
  rawScore: number;
  grade: GradeValue;
  wasCaughtCheating: boolean;
  wasTardy?: boolean;
  gearCaughtItemId?: GearItemId;
  mutator?: LessonMutatorId;
  mutatorBonusCredits?: number;
  mutatorBonusTeacherRep?: number;
  comebackTeacherRep?: number;
}

export interface CampusState {
  period: SchoolPeriod;
  periodDurationMs: number;
  periodRemainingMs: number;
  playerPos: { x: number; y: number };
  stamina: number;
  activeRoomId: RoomId | null;
  activeVendor: VendorId | null;
  campusSprintBoostActive: boolean;
  scheduledClasses: ScheduledClassSlot[];
  activeClassIndex: number;
  shadySpawnSpotId: string | null;
  shadyOffers: ShadyOfferSlot[];
  kioskOffers: ShopOfferSlot[];
  visitedRecessYard: boolean;
  ateLunch: boolean;
  hungryDebuff: boolean;
  tardyPenaltyActive: boolean;
  tardiesThisGrade: number;
  nurseUsedThisGrade: boolean;
  libraryUsedThisGrade: boolean;
  gymWarmupUsedThisGrade: boolean;
  principalUsedThisGrade: boolean;
  recessUsedThisGrade?: boolean;
  shadyUsedInRecessThisGrade?: boolean;
  reactiveEventFiredThisBreak: boolean;
  patrolSpottedOnEntry?: boolean;
  pendingEventId: string | null;
  pendingEventReturnPhase: 'CAMPUS_ROAM' | 'ROOM_VIEW';
  triggeredActionIds: string[];
  hallwayRunWarnings: number;
  lastRoomActionOutcome?: RoomActionOutcome;
}

export interface CurrentGradeState {
  steps: GradeStep[];
  currentStepIndex: number;
  seating?: SeatingPosition;
  dareId?: YearlyDareId;
  dareCompleted?: boolean;
  consumablesUsedThisGrade?: number;
  hustledThisGrade?: boolean;
  subjectScoreHistory: Partial<Record<SubjectId, number[]>>;
  subjectScores: Partial<Record<SubjectId, number>>;
  subjectGrades: Partial<Record<SubjectId, GradeValue>>;
  behaviorDelta: number;
  caughtCheating: boolean;
  caughtCheatingThisLesson: boolean;
  cheatSuccessCount: number;
  extraTimeSecondsAdded: number;
  gearCaughtThisLesson?: GearItemId;
  summerSchoolSubject?: SubjectId;
  mercyPassed?: boolean;
  johnPorkAteDiploma?: boolean;
  shopOffers?: ShopOfferSlot[];
  lastMiniGameResult?: LastMiniGameResult;
  lastEventOutcome?: EventOutcomeSummary;
  lastHustleOutcome?: HustleOutcomeSummary;
  lastAllowanceEarned?: number;
  lastShopFeedback?: ShopPurchaseFeedback;
  campus: CampusState;
}

export interface RunHistory {
  gradeRecords: GradeRecord[];
  seenEventIds: string[];
  repeatedGrades: number[];
  timesCaughtCheating: number;
  cheatSheetsUsed: number;
  energyDrinksConsumed: number;
  hustlesSucceeded: number;
  hustleCreditsEarned: number;
  johnPorkEncounters?: number;
  unlockedTags?: string[];
  totalTardies?: number;
  lunchesEaten?: number;
  lunchesSkipped?: number;
  mischiefPulled?: number;
  shadyDealsMade?: number;
}

export interface RunState {
  version: 3;
  rngSeed: number;
  grade: GradeLevel;
  phase: GamePhase;
  character: CharacterProfile;
  credits: number;
  totalCreditsEarned: number;
  teacherRep: number;
  classRep: number;
  ownedGear: GearItemId[];
  consumables: ConsumableItemId[];
  lockerConsumables: ConsumableItemId[];
  gearToggles: Record<GearItemId, boolean>;
  itemUseCounts: Record<ShopItemId, number>;
  activeBoostNext: ActiveBoostState | null;
  pendingCrash: PendingCrashState | null;
  gradeState: CurrentGradeState;
  history: RunHistory;
  finalEndingId?: string;
  endingRecorded?: boolean;
}

export interface UnlockedEndingEntry {
  unlockedAt: string;
  bestGPA: number;
  timesUnlocked: number;
}

export interface MetaState {
  version: 2;
  language: Language;
  soundEnabled: boolean;
  totalRunsCompleted: number;
  unlockedEndings: Record<string, UnlockedEndingEntry>;
  lastCharacter?: CharacterProfile;
}

export interface AssetEntry {
  type: 'emoji' | 'image' | 'art';
  value: string;
  bg: string;
}

export interface EventChoiceDefinition {
  teacherRepDelta: number;
  classRepDelta: number;
  behaviorDelta: number;
  creditsDelta: number;
  grantsTag?: string;
}

export interface EventDefinition {
  id: string;
  minGrade: GradeLevel;
  maxGrade: GradeLevel;
  assetId: string;
  roomIds?: RoomId[];
  repeatBonusWeight?: number;
  requiresTag?: string;
  choices: EventChoiceDefinition[];
}

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomZoneDef {
  id: RoomId;
  bounds: TileRect;
  doorTrigger: TileRect;
  exitSpawn: { tx: number; ty: number };
  color: string;
  ylakouluOnly?: boolean;
  isOutdoor?: boolean;
  assetId: string;
}

export interface ShadySpawnSpot {
  id: string;
  tx: number;
  ty: number;
  areaHintRoom: RoomId;
}

export interface PatrolRouteDef {
  id: string;
  role: 'hall_teacher' | 'yard_monitor';
  waypoints: Array<{ tx: number; ty: number }>;
  speedPxPerSec: number;
  visionRangePx: number;
  visionHalfAngleDeg: number;
  activePeriods?: SchoolPeriod[];
}

export interface CampusMapData {
  cols: number;
  rows: number;
  tileSize: number;
  spawnTile: { tx: number; ty: number };
  layout: string[];
  rooms: RoomZoneDef[];
  shadySpots: ShadySpawnSpot[];
  patrols: PatrolRouteDef[];
}

export interface RoomActionDefinition {
  id: string;
  roomId: RoomId;
  activePeriods?: SchoolPeriod[];
  minGrade?: GradeLevel;
  timeCostSec: number;
  requiresStealth?: boolean;
  bustChanceBase?: number;
  oncePerGrade: boolean;
  effect: {
    creditsDelta?: number;
    teacherRepDelta?: number;
    classRepDelta?: number;
    behaviorDelta?: number;
    staminaDelta?: number;
    clearsCrash?: boolean;
    clearsHungry?: boolean;
    marksAteLunch?: boolean;
    revealsMutators?: boolean;
    nextExamBoost?: NextMiniGameBoostEffect;
  };
  bustEffect?: {
    teacherRepDelta: number;
    behaviorDelta: number;
    wilmaKey: string;
  };
}

export interface RunSummaryForEnding {
  finalGPA: number;
  avgSubjectGrades: Partial<Record<SubjectId, number>>;
  avgCategoryGrades: Record<SubjectCategory, number>;
  bestSubject: SubjectId;
  worstSubject: SubjectId;
  bestCategory: SubjectCategory;
  finalTeacherRep: number;
  finalClassRep: number;
  avgBehavior: number;
  timesCaughtCheating: number;
  cheatSheetsUsed: number;
  energyDrinksConsumed: number;
  timesRepeated: number;
  totalCreditsEarned: number;
  hustlesSucceeded: number;
  hustleCreditsEarned: number;
  favoriteItem: ShopItemId | null;
}

export interface EndingCondition {
  minFinalGPA?: number;
  maxFinalGPA?: number;
  minTeacherRep?: number;
  maxTeacherRep?: number;
  minClassRep?: number;
  maxClassRep?: number;
  minAvgBehavior?: number;
  maxAvgBehavior?: number;
  minTimesRepeated?: number;
  minEnergyDrinks?: number;
  minCheatSheetsUsed?: number;
  exactCaughtCheating?: number;
  minTotalCredits?: number;
  minHustlesSucceeded?: number;
  minHustleCredits?: number;
  bestSubject?: SubjectId;
  bestCategory?: SubjectCategory;
  subjectMinAvg?: Partial<Record<SubjectId, number>>;
  subjectMaxAvg?: Partial<Record<SubjectId, number>>;
  categoryMinAvg?: Partial<Record<SubjectCategory, number>>;
  categoryMaxAvg?: Partial<Record<SubjectCategory, number>>;
}

export interface EndingDefinition {
  id: string;
  tier: 'secret' | 'specialist' | 'archetype';
  assetId: string;
  condition: EndingCondition;
}
