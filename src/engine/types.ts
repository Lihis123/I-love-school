export type Language = string;

export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type GradeValue = 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type SchoolPhase = 'alakoulu' | 'ylakoulu';

export type SubjectId = 'math' | 'language' | 'pe' | 'memory' | 'homeEcChem';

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
  unlockGrade: GradeLevel;
  baseDurationSeconds: number;
  tierAssets: Record<'1' | '2' | '3', string>;
}

export interface NextMiniGameBoostEffect {
  timeMultiplier: number;
  zoneMultiplier: number;
  crashTimeMultiplier: number;
  crashZoneMultiplier: number;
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
  tracksStat?: 'energyDrinksConsumed';
  nextMiniGameBoost?: NextMiniGameBoostEffect;
}

export interface ItemPassiveEffect {
  extraConsumableSlots?: number;
  hustlePayoutMultiplier?: number;
  subjectModifiers?: Partial<Record<SubjectId, SubjectGearModifier>>;
}

export interface ItemInGameAction {
  type: 'skip_question';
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
  instantUse?: boolean;
  onPurchase?: ItemPurchaseEffect;
  onUse?: ItemUseEffect;
  passive?: ItemPassiveEffect;
  inGameAction?: ItemInGameAction;
}

export interface ActiveBoostState {
  itemId: ConsumableItemId;
  labelKey?: string;
  timeMultiplier: number;
  zoneMultiplier: number;
  crashTimeMultiplier: number;
  crashZoneMultiplier: number;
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
  gearCaughtThisLesson?: GearItemId;
  summerSchoolSubject?: SubjectId;
  mercyPassed?: boolean;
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
  unlockedTags?: string[];
}

export interface RunState {
  version: 1;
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
}

export interface UnlockedEndingEntry {
  unlockedAt: string;
  bestGPA: number;
  timesUnlocked: number;
}

export interface MetaState {
  version: 1;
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
  avgSubjectGrades: Record<SubjectId, number>;
  bestSubject: SubjectId;
  worstSubject: SubjectId;
  finalTeacherRep: number;
  finalClassRep: number;
  avgBehavior: number;
  timesCaughtCheating: number;
  cheatSheetsUsed: number;
  energyDrinksConsumed: number;
  timesRepeated: number;
  totalCreditsEarned: number;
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
  bestSubject?: SubjectId;
  subjectMinAvg?: Partial<Record<SubjectId, number>>;
  subjectMaxAvg?: Partial<Record<SubjectId, number>>;
}

export interface EndingDefinition {
  id: string;
  tier: 'secret' | 'specialist' | 'archetype';
  assetId: string;
  condition: EndingCondition;
}
