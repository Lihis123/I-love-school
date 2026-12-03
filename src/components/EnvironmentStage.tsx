import { moodToExpression } from '../engine/character';
import type { EnvironmentId, PlayerMood, SeasonId, TeacherState } from '../engine/environments';
import type {
  CharacterProfile,
  ConfrontationNpcId,
  GearItemId,
  LessonMutatorId,
  SchoolPhase,
  SeatingPosition,
} from '../engine/types';
import type { ActionFeedbackKind } from '../minigames/types';
import { CharacterFigureSvg, ConfrontationNpcSvg } from './CharacterAvatar';
import styles from './EnvironmentStage.module.css';

export interface ConfrontationInfo {
  npc: ConfrontationNpcId;
  mood?: 'neutral' | 'angry' | 'happy' | 'sneaky';
}

export interface EnvironmentStageProps {
  environment: EnvironmentId;
  schoolPhase?: SchoolPhase;
  season?: SeasonId;
  seating?: SeatingPosition;
  mutator?: LessonMutatorId;
  playerMood?: PlayerMood;
  actionPulse?: ActionFeedbackKind | null;
  teacherState?: TeacherState;
  character?: CharacterProfile;
  ownedGear?: GearItemId[];
  confrontation?: ConfrontationInfo;
  compact?: boolean;
  label?: string;
  className?: string;
}

function SeasonWindow({ x, y, season }: { x: number; y: number; season: SeasonId }) {
  const sky =
    season === 'winter' ? '#DBEAFE' : season === 'spring' ? '#BAE6FD' : '#FEF3C7';
  const accent =
    season === 'winter' ? '#FFFFFF' : season === 'spring' ? '#F472B6' : '#F97316';

  return (
    <g>
      <rect x={x} y={y} width="52" height="44" rx="4" fill={sky} stroke="#475569" strokeWidth="2.4" />
      {season === 'winter' ? (
        <>
          <circle cx={x + 14} cy={y + 14} r="2.2" fill="#FFFFFF" />
          <circle cx={x + 36} cy={y + 18} r="2" fill="#FFFFFF" />
          <path d={`M${x} ${y + 36} Q${x + 26} ${y + 28} ${x + 52} ${y + 36} L${x + 52} ${y + 44} L${x} ${y + 44} Z`} fill="#FFFFFF" />
        </>
      ) : (
        <>
          <circle cx={x + 38} cy={y + 12} r="5.5" fill="#FBBF24" />
          <path d={`M${x} ${y + 35} Q${x + 26} ${y + 29} ${x + 52} ${y + 35} L${x + 52} ${y + 44} L${x} ${y + 44} Z`} fill="#86EFAC" />
          <circle cx={x + 14} cy={y + 22} r="3" fill={accent} opacity="0.85" />
          <circle cx={x + 22} cy={y + 27} r="2.5" fill={accent} opacity="0.85" />
        </>
      )}
      <line x1={x + 26} y1={y} x2={x + 26} y2={y + 44} stroke="#475569" strokeWidth="2" />
      <line x1={x} y1={y + 22} x2={x + 52} y2={y + 22} stroke="#475569" strokeWidth="2" />
    </g>
  );
}

function PlayerFigure({
  x,
  y,
  mood = 'focus',
  actionPulse,
  character,
  ownedGear,
  facing = 'front',
  goggles = false,
  withBackpack = false,
  sitting = false,
}: {
  x: number;
  y: number;
  mood?: PlayerMood;
  actionPulse?: ActionFeedbackKind | null;
  character?: CharacterProfile;
  ownedGear?: GearItemId[];
  facing?: 'front' | 'left' | 'right';
  goggles?: boolean;
  withBackpack?: boolean;
  sitting?: boolean;
}) {
  const isErr = actionPulse === 'err' || mood === 'busted' || mood === 'stressed';
  const isHappy = actionPulse === 'ok' || actionPulse === 'perfect' || mood === 'happy';
  const effectiveMood: PlayerMood = isErr
    ? mood === 'busted'
      ? 'busted'
      : 'stressed'
    : isHappy
      ? 'happy'
      : mood;
  const expression = moodToExpression(effectiveMood);

  return (
    <CharacterFigureSvg
      transform={`translate(${x}, ${y})`}
      className={mood === 'boosted' ? styles.sprint : styles.playerBob}
      character={character}
      ownedGear={ownedGear}
      variant="stage"
      expression={expression}
      facing={facing}
      sitting={sitting}
      withBackpack={withBackpack}
      goggles={goggles}
    />
  );
}

function ConfrontationBadge({ x, y, mood }: { x: number; y: number; mood?: ConfrontationInfo['mood'] }) {
  const glyph = mood === 'angry' ? '💢' : mood === 'sneaky' ? '🕶️' : mood === 'happy' ? '✨' : '💬';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="0" r="11" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="900">
        {glyph}
      </text>
    </g>
  );
}

export function EnvironmentStage({
  environment,
  schoolPhase = 'alakoulu',
  season = 'autumn',
  seating = 'middle',
  mutator,
  playerMood = 'focus',
  actionPulse,
  teacherState = 'none',
  character,
  ownedGear,
  confrontation,
  compact = false,
  label,
  className,
}: EnvironmentStageProps) {
  const pulseClass =
    actionPulse === 'ok' || actionPulse === 'perfect'
      ? styles.pulseOk
      : actionPulse === 'err'
        ? styles.pulseErr
        : actionPulse === 'shield'
          ? styles.pulseShield
          : '';

  const renderScene = () => {
    switch (environment) {
      case 'school_exterior': {
        const ground = season === 'winter' ? '#F8FAFC' : '#BBF7D0';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#BAE6FD" />
            <g className={styles.cloudDrift}>
              <ellipse cx="78" cy="24" rx="22" ry="9" fill="#FFFFFF" opacity="0.9" />
              <ellipse cx="94" cy="20" rx="14" ry="8" fill="#FFFFFF" opacity="0.9" />
              <ellipse cx="330" cy="26" rx="24" ry="9" fill="#FFFFFF" opacity="0.85" />
            </g>
            <circle cx="372" cy="24" r="13" fill="#FDE047" />
            <rect x="0" y="84" width="420" height="28" fill={ground} />
            {/* Finnish brick/yellow school building */}
            <rect x="135" y="34" width="150" height="54" rx="4" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.5" />
            <polygon points="126,36 210,10 294,36" fill="#DC2626" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="210" cy="25" r="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <line x1="210" y1="25" x2="210" y2="21" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="210" y1="25" x2="213" y2="25" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="198" y="60" width="24" height="28" rx="3" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
            <rect x="150" y="46" width="22" height="18" rx="2" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2" />
            <rect x="248" y="46" width="22" height="18" rx="2" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2" />
            {/* Flagpole */}
            <line x1="322" y1="20" x2="322" y2="86" stroke="#475569" strokeWidth="2.5" />
            <rect x="322" y="22" width="24" height="14" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
            <rect x="322" y="27" width="24" height="4" fill="#2563EB" />
            <rect x="329" y="22" width="4" height="14" fill="#2563EB" />
            {/* Trees */}
            <rect x="52" y="64" width="8" height="22" fill="#78350F" />
            <circle cx="56" cy="54" r="16" fill={season === 'autumn' ? '#F97316' : '#22C55E'} stroke="#1E293B" strokeWidth="2" />
            <PlayerFigure x={105} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
          </svg>
        );
      }

      case 'hallway_lockers':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill={schoolPhase === 'ylakoulu' ? '#E2E8F0' : '#FEF9C3'} />
            <rect x="0" y="86" width="420" height="26" fill="#CBD5E1" />
            {/* Lockers */}
            {[24, 62, 100, 290, 328, 366].map((lx) => (
              <g key={lx}>
                <rect x={lx} y="18" width="34" height="70" rx="3" fill="#64748B" stroke="#1E293B" strokeWidth="2.2" />
                <line x1={lx + 8} y1="28" x2={lx + 26} y2="28" stroke="#CBD5E1" strokeWidth="2" />
                <line x1={lx + 8} y1="34" x2={lx + 26} y2="34" stroke="#CBD5E1" strokeWidth="2" />
                <circle cx={lx + 28} cy="56" r="2" fill="#FACC15" />
              </g>
            ))}
            {/* Bulletin board */}
            <rect x="155" y="16" width="110" height="46" rx="4" fill="#D97706" stroke="#78350F" strokeWidth="3" />
            <rect x="163" y="22" width="28" height="20" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="198" y="24" width="24" height="22" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.5" />
            <rect x="230" y="22" width="26" height="18" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="1.5" />
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={86} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" withBackpack />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={86} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={86} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
            )}
          </svg>
        );

      case 'classroom_desk': {
        const wall = schoolPhase === 'ylakoulu' ? '#E2E8F0' : '#FEF9C3';
        const deskX = seating === 'front' ? 148 : seating === 'back' ? 278 : 210;
        const teacherAlert = teacherState === 'watching' || teacherState === 'angry';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill={wall} />
            <rect x="0" y="86" width="420" height="26" fill="#E5C08D" />
            {/* Window with live season */}
            <SeasonWindow x={20} y={14} season={season} />
            {/* Chalkboard */}
            <rect x="115" y="10" width="190" height="52" rx="4" fill="#14532D" stroke="#92400E" strokeWidth="4" />
            <text x="130" y="32" fill="#BBF7D0" fontSize="11" fontWeight="700">
              {mutator === 'exam_week' ? 'KOE / EXAM!' : '2 + 2 = 4   a·x = b'}
            </text>
            <line x1="130" y1="44" x2="215" y2="44" stroke="#BBF7D0" strokeWidth="2.2" strokeDasharray="5 4" opacity="0.7" />
            {/* Wall clock */}
            <circle cx="356" cy="28" r="14" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
            <line x1="356" y1="28" x2="356" y2="19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
            <line x1="356" y1="28" x2="363" y2="30" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
            {/* Teacher at board */}
            {teacherState !== 'none' && (
              <g transform="translate(278, 66)">
                <circle cx="0" cy="-16" r="10" fill={teacherAlert ? '#FCA5A5' : '#78350F'} stroke="#1E293B" strokeWidth="2" />
                <path d="M-11 8 C-9 -4, 9 -4, 11 8 Z" fill="#334155" stroke="#1E293B" strokeWidth="2" />
                {teacherAlert && (
                  <>
                    <circle cx="-3.5" cy="-16" r="1.8" fill="#B91C1C" />
                    <circle cx="3.5" cy="-16" r="1.8" fill="#B91C1C" />
                    <line x1="-18" y1="-16" x2="-12" y2="-16" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
                  </>
                )}
              </g>
            )}
            {/* Neighbor desks */}
            <rect x="86" y="76" width="44" height="10" rx="2" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="320" y="76" width="44" height="10" rx="2" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" />
            {/* Player seated at their exam desk */}
            <PlayerFigure x={deskX} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            {confrontation && (
              <>
                <ConfrontationBadge x={deskX + 46} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={Math.min(358, deskX + 86)} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
            <rect x={deskX - 28} y="75" width="56" height="12" rx="3" fill="#B45309" stroke="#1E293B" strokeWidth="2.2" />
            {/* Exam paper & pencil */}
            <rect x={deskX - 12} y="69" width="22" height="6" rx="1" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
            <line
              x1={deskX + 10}
              y1="72"
              x2={deskX + 18}
              y2="63"
              stroke="#F59E0B"
              strokeWidth="2.6"
              strokeLinecap="round"
              className={styles.writeFast}
            />
          </svg>
        );
      }

      case 'art_science_room':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#ECFDF5" />
            <rect x="0" y="86" width="420" height="26" fill="#D1FAE5" />
            <SeasonWindow x={24} y={14} season={season} />
            {/* Science/Art posters */}
            <rect x="112" y="14" width="56" height="40" rx="4" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="2" />
            <circle cx="140" cy="34" r="10" fill="#F59E0B" />
            <ellipse cx="140" cy="34" rx="18" ry="5" stroke="#6D28D9" strokeWidth="1.8" fill="none" />
            <rect x="262" y="14" width="56" height="40" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <circle cx="282" cy="32" r="7" fill="#EF4444" />
            <circle cx="298" cy="36" r="7" fill="#3B82F6" />
            {/* Potted plant */}
            <polygon points="354,86 376,86 372,70 358,70" fill="#C2410C" stroke="#1E293B" strokeWidth="1.8" />
            <circle cx="365" cy="60" r="11" fill="#16A34A" stroke="#1E293B" strokeWidth="1.8" />
            {/* Player at craft/science table */}
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            <rect x="166" y="75" width="88" height="12" rx="3" fill="#A16207" stroke="#1E293B" strokeWidth="2.2" />
            <rect x="178" y="65" width="9" height="10" rx="2" fill="#EC4899" stroke="#1E293B" strokeWidth="1.6" />
            <rect x="232" y="65" width="9" height="10" rx="2" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.6" />
          </svg>
        );

      case 'woodshop_workshop':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FEF3C7" />
            <rect x="0" y="86" width="420" height="26" fill="#D97706" opacity="0.35" />
            {/* Tool pegboard */}
            <rect x="34" y="12" width="130" height="48" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
            {/* Saw & Ruler on pegboard */}
            <path d="M52 22 L92 22 L92 34 L52 34 Z" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="44" y="20" width="12" height="16" rx="3" fill="#EF4444" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="116" y="18" width="10" height="34" rx="2" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.8" />
            <SeasonWindow x={340} y={14} season={season} />
            {/* Player with safety goggles at workbench */}
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} goggles sitting />
            {/* Workbench */}
            <rect x="140" y="75" width="140" height="14" rx="3" fill="#92400E" stroke="#1E293B" strokeWidth="2.4" />
            <rect x="155" y="68" width="38" height="7" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
            {/* Hammer */}
            <g className={actionPulse === 'ok' || actionPulse === 'perfect' ? styles.hammerSwing : ''}>
              <rect x="220" y="56" width="5" height="18" rx="2" fill="#D97706" stroke="#1E293B" strokeWidth="1.6" />
              <rect x="213" y="51" width="19" height="7" rx="2" fill="#64748B" stroke="#1E293B" strokeWidth="1.6" />
            </g>
          </svg>
        );

      case 'gym_track':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#EFF6FF" />
            <rect x="0" y="82" width="420" height="30" fill="#FDBA74" />
            <line x1="0" y1="94" x2="420" y2="94" stroke="#FFFFFF" strokeWidth="2.5" />
            {/* Puolapuut (gym wall bars) */}
            <rect x="24" y="12" width="66" height="70" fill="none" stroke="#92400E" strokeWidth="3.5" />
            {[22, 34, 46, 58, 70].map((ry) => (
              <line key={ry} x1="24" y1={ry} x2="90" y2={ry} stroke="#B45309" strokeWidth="2.5" />
            ))}
            {/* Scoreboard */}
            <rect x="312" y="14" width="82" height="34" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="2.4" />
            <text x="328" y="36" fill="#22C55E" fontSize="14" fontWeight="900">GO!</text>
            {/* Basketball hoop */}
            <rect x="184" y="12" width="52" height="34" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
            <rect x="198" y="22" width="24" height="16" fill="none" stroke="#EF4444" strokeWidth="2" />
            <ellipse cx="210" cy="44" rx="12" ry="4" fill="none" stroke="#EA580C" strokeWidth="2.5" />
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood="boosted" actionPulse={actionPulse} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood="boosted" actionPulse={actionPulse} character={character} ownedGear={ownedGear} />
            )}
          </svg>
        );

      case 'music_bio_lab':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#F5F3FF" />
            <rect x="0" y="86" width="420" height="26" fill="#DDD6FE" />
            {/* Bio side: microscope & specimen shelf */}
            <rect x="26" y="22" width="84" height="10" rx="3" fill="#7C3AED" />
            <rect x="38" y="8" width="12" height="14" rx="2" fill="#22C55E" stroke="#1E293B" strokeWidth="1.8" />
            <rect x="64" y="8" width="12" height="14" rx="2" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.8" />
            <path d="M72 75 L72 56 L84 56" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <rect x="60" y="74" width="24" height="6" rx="2" fill="#334155" />
            {/* Music side: speaker & floating notes */}
            <rect x="324" y="34" width="38" height="52" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
            <circle cx="343" cy="52" r="8" fill="#475569" />
            <circle cx="343" cy="72" r="10" fill="#475569" />
            <text x="290" y="34" fill="#7C3AED" fontSize="18" fontWeight="900" className={styles.noteFloat}>♪</text>
            <text x="372" y="28" fill="#EC4899" fontSize="16" fontWeight="900" className={styles.noteFloat}>♫</text>
            {/* Player sorting between Bio & Music */}
            <PlayerFigure x={210} y={84} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} />
            {confrontation && (
              <>
                <ConfrontationBadge x={252} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={288} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
          </svg>
        );

      case 'computer_lab': {
        const screenColor =
          actionPulse === 'ok' || actionPulse === 'perfect'
            ? '#22C55E'
            : actionPulse === 'err'
              ? '#EF4444'
              : '#38BDF8';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#1E293B" />
            <rect x="0" y="86" width="420" height="26" fill="#334155" />
            {/* Side monitors */}
            <rect x="34" y="34" width="60" height="40" rx="4" fill="#0F172A" stroke="#64748B" strokeWidth="2.5" />
            <rect x="40" y="40" width="48" height="26" rx="2" fill="#0EA5E9" opacity="0.55" />
            <rect x="326" y="34" width="60" height="40" rx="4" fill="#0F172A" stroke="#64748B" strokeWidth="2.5" />
            <rect x="332" y="40" width="48" height="26" rx="2" fill="#0EA5E9" opacity="0.55" />
            {/* Server LEDs */}
            <circle cx="28" cy="20" r="3" fill="#22C55E" className={styles.flicker} />
            <circle cx="40" cy="20" r="3" fill="#38BDF8" className={styles.flicker} />
            {/* Player at center terminal */}
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            {confrontation && (
              <>
                <ConfrontationBadge x={254} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={294} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
            <rect x="150" y="75" width="120" height="12" rx="3" fill="#475569" stroke="#0F172A" strokeWidth="2" />
            <rect x="180" y="42" width="60" height="32" rx="4" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.2" />
            <rect x="185" y="47" width="50" height="22" rx="2" fill={screenColor} className={styles.flicker} />
          </svg>
        );
      }

      case 'recess_yard': {
        const ground = season === 'winter' ? '#F8FAFC' : '#86EFAC';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#BAE6FD" />
            <g className={styles.cloudDrift}>
              <ellipse cx="90" cy="24" rx="22" ry="9" fill="#FFFFFF" opacity="0.9" />
              <ellipse cx="320" cy="20" rx="20" ry="8" fill="#FFFFFF" opacity="0.9" />
            </g>
            <rect x="0" y="82" width="420" height="30" fill={ground} />
            {/* Schoolyard fence */}
            <line x1="0" y1="62" x2="420" y2="62" stroke="#64748B" strokeWidth="3" />
            {[20, 60, 100, 140, 280, 320, 360, 400].map((fx) => (
              <line key={fx} x1={fx} y1="54" x2={fx} y2="84" stroke="#475569" strokeWidth="3" />
            ))}
            {/* Snowball / bush */}
            <circle cx="62" cy="78" r="14" fill={season === 'winter' ? '#FFFFFF' : '#22C55E'} stroke="#1E293B" strokeWidth="2" />
            {/* Player sneaking / trading */}
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" withBackpack />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
            )}
            {/* Yard monitor silhouette in distance */}
            <circle cx="350" cy="64" r="7" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
            <path d="M341 82 C343 72, 357 72, 359 82 Z" fill="#334155" stroke="#1E293B" strokeWidth="1.8" />
          </svg>
        );
      }

      case 'cafeteria':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FFFBEB" />
            <rect x="0" y="84" width="420" height="28" fill="#FDE68A" />
            {/* Menu board */}
            <rect x="135" y="10" width="150" height="36" rx="4" fill="#14532D" stroke="#92400E" strokeWidth="3" />
            <text x="150" y="32" fill="#FEF08A" fontSize="11" fontWeight="800">
              PINAATTILETUT 🥞
            </text>
            {/* Serving counter */}
            <rect x="24" y="64" width="120" height="22" rx="3" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            <rect x="276" y="64" width="120" height="22" rx="3" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} />
            )}
            {/* Lunch tray */}
            <rect x={confrontation ? 136 : 190} y="68" width="40" height="7" rx="2" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.8" />
          </svg>
        );

      case 'kiosk_shop':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FEF9C3" />
            <rect x="0" y="86" width="420" height="26" fill="#FDE68A" />
            {/* Striped kiosk awning */}
            <rect x="85" y="10" width="250" height="22" rx="4" fill="#EF4444" stroke="#1E293B" strokeWidth="2.4" />
            {[105, 145, 185, 225, 265, 305].map((sx) => (
              <rect key={sx} x={sx} y="10" width="20" height="22" fill="#FFFFFF" />
            ))}
            {/* Shop counter */}
            <rect x="100" y="66" width="220" height="22" rx="4" fill="#B45309" stroke="#1E293B" strokeWidth="2.4" />
            <circle cx="140" cy="60" r="6" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
            <rect x="266" y="52" width="14" height="14" rx="2" fill="#06B6D4" stroke="#1E293B" strokeWidth="1.8" />
            <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
          </svg>
        );

      case 'nurse_office':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FFF5F5" />
            <rect x="0" y="86" width="420" height="26" fill="#FECACA" />
            <rect x="176" y="14" width="68" height="36" rx="6" fill="#FFFFFF" stroke="#EF4444" strokeWidth="2.4" />
            <rect x="205" y="21" width="10" height="22" rx="2" fill="#EF4444" />
            <rect x="199" y="27" width="22" height="10" rx="2" fill="#EF4444" />
            <rect x="28" y="66" width="110" height="20" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
            <rect x="30" y="60" width="28" height="8" rx="3" fill="#FCA5A5" stroke="#475569" strokeWidth="1.6" />
            <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} />
          </svg>
        );

      case 'library_study':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#EFF6FF" />
            <rect x="0" y="86" width="420" height="26" fill="#BFDBFE" />
            {[30, 310].map((bx) => (
              <g key={bx}>
                <rect x={bx} y="16" width="76" height="70" rx="4" fill="#92400E" stroke="#1E293B" strokeWidth="2.2" />
                <rect x={bx + 6} y="24" width="12" height="18" fill="#EF4444" />
                <rect x={bx + 20} y="22" width="12" height="20" fill="#3B82F6" />
                <rect x={bx + 34} y="26" width="12" height="16" fill="#22C55E" />
                <rect x={bx + 48} y="24" width="14" height="18" fill="#F59E0B" />
                <line x1={bx} y1="46" x2={bx + 76} y2="46" stroke="#78350F" strokeWidth="3" />
              </g>
            ))}
            <PlayerFigure x={210} y={82} mood={playerMood} character={character} ownedGear={ownedGear} sitting />
            <rect x="166" y="75" width="88" height="12" rx="3" fill="#B45309" stroke="#1E293B" strokeWidth="2.2" />
            <rect x="192" y="68" width="36" height="7" rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
          </svg>
        );

      case 'principals_office':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#F1F5F9" />
            <rect x="0" y="86" width="420" height="26" fill="#CBD5E1" />
            <rect x="165" y="14" width="90" height="36" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2.2" />
            <circle cx="210" cy="32" r="10" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
            <rect x="290" y="64" width="90" height="24" rx="4" fill="#78350F" stroke="#1E293B" strokeWidth="2.2" />
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <>
                <PlayerFigure x={180} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationNpcSvg x={335} y={64} npc="principal" mood="neutral" />
              </>
            )}
          </svg>
        );

      case 'summer_classroom':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FEF3C7" />
            <rect x="0" y="86" width="420" height="26" fill="#FCD34D" opacity="0.5" />
            {/* Blazing July sun window */}
            <rect x="28" y="12" width="64" height="46" rx="4" fill="#7DD3FC" stroke="#92400E" strokeWidth="2.5" />
            <circle cx="64" cy="28" r="11" fill="#FACC15" />
            {/* Sunbeam */}
            <polygon points="92,12 180,86 110,86 28,58" fill="#FEF08A" opacity="0.35" />
            {/* Buzzing fly */}
            <circle cx="290" cy="34" r="3" fill="#0F172A" className={styles.flyBuzz} />
            {/* Empty desks */}
            <rect x="98" y="76" width="42" height="10" rx="2" fill="#D97706" opacity="0.45" />
            <rect x="290" y="76" width="42" height="10" rx="2" fill="#D97706" opacity="0.45" />
            {/* Sweating player alone at desk */}
            <PlayerFigure x={210} y={82} mood="stressed" character={character} ownedGear={ownedGear} sitting />
            <rect x="182" y="75" width="56" height="12" rx="3" fill="#B45309" stroke="#1E293B" strokeWidth="2.2" />
          </svg>
        );

      case 'auditorium_ceremony':
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            <rect width="420" height="112" fill="#FFF1F2" />
            {/* Stage floor */}
            <rect x="0" y="84" width="420" height="28" fill="#B45309" />
            {/* Red curtains */}
            <path d="M0 0 L76 0 L52 84 L0 84 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
            <path d="M420 0 L344 0 L368 84 L420 84 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
            {/* Spotlight */}
            <polygon points="210,0 140,84 280,84" fill="#FEF08A" opacity="0.4" />
            {/* Birch branches (Finnish kevätjuhla) */}
            <circle cx="112" cy="54" r="14" fill="#22C55E" stroke="#1E293B" strokeWidth="2" />
            <circle cx="308" cy="54" r="14" fill="#22C55E" stroke="#1E293B" strokeWidth="2" />
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood="happy" character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood="happy" character={character} ownedGear={ownedGear} />
            )}
            {/* Diploma scroll */}
            <rect x="224" y="64" width="16" height="6" rx="2" fill="#FEF9C3" stroke="#D97706" strokeWidth="1.6" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`${styles.stage} ${compact ? styles.compact : ''} ${pulseClass} ${className ?? ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div key={environment} className={styles.sceneWrap}>
        {renderScene()}
      </div>
    </div>
  );
}
