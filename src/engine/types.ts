export type Language = string;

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

export type GearItemId = string;
export type ConsumableItemId = string;
export type ShopItemId = string;
export type HustleId = string;

export type GamePhase =
  | 'GRADE_INTRO'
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
  | 'SHOP'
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
  confiscated: boolean;
  teacherRepDelta: number;
  classRepDelta: number;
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
  gearCaughtItemId?: GearItemId;
  mutator?: LessonMutatorId;
  mutatorBonusCredits?: number;
  mutatorBonusTeacherRep?: number;
  comebackTeacherRep?: number;
}

export interface CurrentGradeState {
  steps: GradeStep[];
  currentStepIndex: number;
  seating?: SeatingPosition;
  dareId?: YearlyDareId;
  dareCompleted?: boolean;
  consumablesUsedThisGrade?: number;
  hustledThisGrade?: boolean;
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
}

export interface RunState {
  version: 2;
  rngSeed: number;
  grade: GradeLevel;
  phase: GamePhase;
  credits: number;
  totalCreditsEarned: number;
  teacherRep: number;
  classRep: number;
  ownedGear: GearItemId[];
  consumables: ConsumableItemId[];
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
}

export interface AssetEntry {
  type: 'emoji' | 'image';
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
  repeatBonusWeight?: number;
  requiresTag?: string;
  choices: EventChoiceDefinition[];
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
