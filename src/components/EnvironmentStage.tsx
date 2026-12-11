import { useId } from 'react';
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

const O = '#1E293B';

/* ---------- shared detailed helpers ---------- */

function Clouds({ className, light = '#FFFFFF' }: { className?: string; light?: string }) {
  return (
    <g className={className}>
      <g opacity="0.95">
        <ellipse cx="70" cy="22" rx="24" ry="9" fill={light} />
        <ellipse cx="86" cy="17" rx="16" ry="10" fill={light} />
        <ellipse cx="56" cy="18" rx="13" ry="8" fill={light} />
        <ellipse cx="74" cy="27" rx="22" ry="6" fill="#E2E8F0" opacity="0.55" />
      </g>
      <g opacity="0.85">
        <ellipse cx="322" cy="26" rx="22" ry="8" fill={light} />
        <ellipse cx="336" cy="21" rx="14" ry="9" fill={light} />
        <ellipse cx="326" cy="30" rx="20" ry="5" fill="#E2E8F0" opacity="0.5" />
      </g>
    </g>
  );
}

function Sun({ x, y, r = 12 }: { x: number; y: number; r?: number }) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const x1 = x + Math.cos(a) * (r + 2);
    const y1 = y + Math.sin(a) * (r + 2);
    const x2 = x + Math.cos(a) * (r + 6);
    const y2 = y + Math.sin(a) * (r + 6);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />;
  });
  return (
    <g>
      {rays}
      <circle cx={x} cy={y} r={r} fill="#FDE047" stroke="#F59E0B" strokeWidth="2" />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.35} rx={r * 0.4} ry={r * 0.28} fill="#FFFFFF" opacity="0.55" transform={`rotate(-20 ${x - r * 0.3} ${y - r * 0.35})`} />
    </g>
  );
}

function RoundTree({ x, y, season, s = 1 }: { x: number; y: number; season: SeasonId; s?: number }) {
  const leaf = season === 'winter' ? '#E8EEF4' : season === 'autumn' ? '#F97316' : '#22C55E';
  const leaf2 = season === 'winter' ? '#FFFFFF' : season === 'autumn' ? '#EA580C' : '#16A34A';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="-6" width="6" height="16" rx="2" fill="#78350F" stroke={O} strokeWidth="1.6" />
      <path d="M0 -4 L-9 -12 M0 -2 L9 -10" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="0" cy="-20" r="15" fill={leaf} stroke={O} strokeWidth="2" />
      <circle cx="-10" cy="-13" r="9" fill={leaf2} opacity="0.85" />
      <circle cx="10" cy="-14" r="9" fill={leaf2} opacity="0.7" />
      <ellipse cx="-6" cy="-26" rx="7" ry="4" fill="#FFFFFF" opacity={season === 'winter' ? 0.95 : 0.35} transform="rotate(-18 -6 -26)" />
      {season === 'autumn' && (
        <g fill="#FACC15">
          <circle cx="-6" cy="-16" r="2" />
          <circle cx="7" cy="-22" r="2" />
          <circle cx="2" cy="-10" r="1.8" />
        </g>
      )}
      {season === 'spring' && (
        <g fill="#F9A8D4">
          <circle cx="-8" cy="-18" r="2.2" />
          <circle cx="6" cy="-24" r="2.2" />
          <circle cx="3" cy="-12" r="2" />
        </g>
      )}
    </g>
  );
}

function PineTree({ x, y, season, s = 1 }: { x: number; y: number; season: SeasonId; s?: number }) {
  const green = season === 'winter' ? '#166534' : '#15803D';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={O} strokeWidth="1.8" strokeLinejoin="round">
      <rect x="-3" y="-4" width="6" height="12" rx="2" fill="#78350F" />
      <polygon points="0,-34 -12,-14 12,-14" fill={green} />
      <polygon points="0,-26 -15,-6 15,-6" fill={green} />
      <polygon points="0,-18 -17,4 17,4" fill={green} />
      {season === 'winter' && (
        <g fill="#FFFFFF" stroke="none">
          <polygon points="0,-34 -6,-24 6,-24" />
          <polygon points="0,-26 -8,-16 8,-16" opacity="0.9" />
          <polygon points="0,-18 -9,-8 9,-8" opacity="0.8" />
        </g>
      )}
      <path d="M-6 -20 L-3 -12 M6 -14 L4 -7" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.35" fill="none" />
    </g>
  );
}

function SeasonWindow({ x, y, season }: { x: number; y: number; season: SeasonId }) {
  const sky = season === 'winter' ? '#DBEAFE' : season === 'spring' ? '#BAE6FD' : '#FDE68A';
  return (
    <g>
      {/* Curtains */}
      <path d={`M${x - 2} ${y - 2} L${x + 8} ${y - 2} L${x + 6} ${y + 30} Q${x} ${y + 34} ${x - 1} ${y + 28} Z`} fill="#F472B6" stroke={O} strokeWidth="1.6" opacity="0.95" />
      <path d={`M${x + 54} ${y - 2} L${x + 44} ${y - 2} L${x + 46} ${y + 30} Q${x + 52} ${y + 34} ${x + 53} ${y + 28} Z`} fill="#F472B6" stroke={O} strokeWidth="1.6" opacity="0.95" />
      <rect x={x} y={y} width="52" height="44" rx="4" fill={sky} stroke="#475569" strokeWidth="2.6" />
      <polygon points={`${x + 4},${y + 40} ${x + 24},${y + 4} ${x + 34},${y + 4} ${x + 14},${y + 40}`} fill="#FFFFFF" opacity="0.28" />
      {season === 'winter' ? (
        <g>
          <path d={`M${x} ${y + 36} Q${x + 13} ${y + 27} ${x + 26} ${y + 34} Q${x + 39} ${y + 28} ${x + 52} ${y + 36} L${x + 52} ${y + 44} L${x} ${y + 44} Z`} fill="#FFFFFF" />
          <g stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round">
            <path d={`M${x + 13} ${y + 9} L${x + 13} ${y + 17} M${x + 9} ${y + 13} L${x + 17} ${y + 13} M${x + 10.5} ${y + 10.5} L${x + 15.5} ${y + 15.5} M${x + 15.5} ${y + 10.5} L${x + 10.5} ${y + 15.5}`} />
            <path d={`M${x + 37} ${y + 15} L${x + 37} ${y + 21} M${x + 34} ${y + 18} L${x + 40} ${y + 18}`} />
          </g>
          <polygon points={`${x + 38},${y + 24} ${x + 44},${y + 34} ${x + 32},${y + 34}`} fill="#166534" />
          <polygon points={`${x + 38},${y + 24} ${x + 41},${y + 28} ${x + 35},${y + 28}`} fill="#FFFFFF" />
        </g>
      ) : season === 'spring' ? (
        <g>
          <circle cx={x + 40} cy={y + 11} r="5" fill="#FDE047" stroke="#F59E0B" strokeWidth="1.4" />
          <path d={`M${x} ${y + 35} Q${x + 26} ${y + 27} ${x + 52} ${y + 35} L${x + 52} ${y + 44} L${x} ${y + 44} Z`} fill="#86EFAC" />
          <g fill="#F472B6">
            <circle cx={x + 12} cy={y + 22} r="3" />
            <circle cx={x + 20} cy={y + 27} r="2.5" />
            <circle cx={x + 33} cy={y + 31} r="2.4" />
          </g>
          <g fill="#FBCFE8">
            <circle cx={x + 8} cy={y + 7} r="3" />
            <circle cx={x + 14} cy={y + 5} r="2.4" />
            <circle cx={x + 18} cy={y + 9} r="2" />
          </g>
          <path d={`M${x + 26} ${y + 18} q4 -3 7 0 M${x + 31} ${y + 22} q4 -3 7 0`} stroke="#475569" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx={x + 38} cy={y + 12} r="5.5" fill="#FBBF24" stroke="#F59E0B" strokeWidth="1.4" />
          <path d={`M${x} ${y + 36} Q${x + 26} ${y + 29} ${x + 52} ${y + 36} L${x + 52} ${y + 44} L${x} ${y + 44} Z`} fill="#F59E0B" opacity="0.75" />
          <path d={`M${x + 6} ${y + 26} q3 -1 4 2 q-3 1 -4 -2 Z M${x + 20} ${y + 18} q3 -1 4 2 q-3 1 -4 -2 Z M${x + 30} ${y + 30} q3 -1 4 2 q-3 1 -4 -2 Z`} fill="#EA580C" />
          <path d={`M${x + 34} ${y + 34} L${x + 42} ${y + 24} M${x + 38} ${y + 28} L${x + 36} ${y + 24}`} stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      <line x1={x + 26} y1={y} x2={x + 26} y2={y + 44} stroke="#475569" strokeWidth="2" />
      <line x1={x} y1={y + 22} x2={x + 52} y2={y + 22} stroke="#475569" strokeWidth="2" />
      <rect x={x - 3} y={y + 44} width="58" height="4" rx="2" fill="#92400E" stroke={O} strokeWidth="1.4" />
    </g>
  );
}

function DeskUnit({ x, y, w = 58, paper = true, tone = '#D97706' }: { x: number; y: number; w?: number; paper?: boolean; tone?: string }) {
  return (
    <g>
      <rect x={x + 3} y={y + 11} width="5" height="8" fill="#78350F" stroke={O} strokeWidth="1.3" />
      <rect x={x + w - 8} y={y + 11} width="5" height="8" fill="#78350F" stroke={O} strokeWidth="1.3" />
      <rect x={x} y={y} width={w} height="12" rx="3" fill={tone} stroke={O} strokeWidth="2" />
      <rect x={x} y={y} width={w} height="4" rx="2" fill="#FFFFFF" opacity="0.28" stroke="none" />
      <line x1={x + 4} y1={y + 8} x2={x + w - 4} y2={y + 8} stroke="#78350F" strokeWidth="1.2" opacity="0.6" />
      {paper && (
        <g>
          <rect x={x + w / 2 - 11} y={y - 6} width="22" height="7" rx="1.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          <path d={`M${x + w / 2 - 7} ${y - 3.5} L${x + w / 2 + 6} ${y - 3.5} M${x + w / 2 - 7} ${y - 1.2} L${x + w / 2 + 3} ${y - 1.2}`} stroke="#94A3B8" strokeWidth="0.9" fill="none" />
        </g>
      )}
    </g>
  );
}

function GroundShadow({ x, y, rx = 17 }: { x: number; y: number; rx?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry="4" fill="#0F172A" opacity="0.2" />;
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
    <g>
      <GroundShadow x={x} y={y + 5} />
      <g transform={`translate(${x}, ${y})`}>
        <CharacterFigureSvg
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
      </g>
    </g>
  );
}

function ConfrontationBadge({ x, y, mood }: { x: number; y: number; mood?: ConfrontationInfo['mood'] }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="0" r="11" fill="#FFFFFF" stroke={O} strokeWidth="2" />
      <circle cx="-3" cy="-4" r="7" fill="#FFFFFF" opacity="0.5" stroke="none" />
      {mood === 'angry' ? (
        <g fill="#DC2626">
          <path d="M0 -7 C2.5 -4, 2.5 -1, 0 0 C-2.5 -1, -2.5 -4, 0 -7 Z" />
          <path d="M0 7 C2.5 4, 2.5 1, 0 0 C-2.5 1, -2.5 4, 0 7 Z" />
          <path d="M-7 0 C-4 2.5, -1 2.5, 0 0 C-1 -2.5, -4 -2.5, -7 0 Z" />
          <path d="M7 0 C4 2.5, 1 2.5, 0 0 C1 -2.5, 4 -2.5, 7 0 Z" />
        </g>
      ) : mood === 'sneaky' ? (
        <g>
          <rect x="-8" y="-4" width="7" height="4.5" rx="1.6" fill={O} />
          <rect x="1" y="-4" width="7" height="4.5" rx="1.6" fill={O} />
          <line x1="-1" y1="-2.5" x2="1" y2="-2.5" stroke={O} strokeWidth="1.8" />
          <line x1="-6" y1="-1" x2="-4" y2="-3.2" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ) : mood === 'happy' ? (
        <path d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" fill="#F59E0B" stroke={O} strokeWidth="1.4" strokeLinejoin="round" />
      ) : (
        <g fill="#2563EB">
          <circle cx="-4" cy="0" r="1.6" />
          <circle cx="0" cy="0" r="1.6" />
          <circle cx="4" cy="0" r="1.6" />
        </g>
      )}
    </g>
  );
}

function MusicNote({ x, y, flip = false, color = '#7C3AED', s = 1 }: { x: number; y: number; flip?: boolean; color?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="0" cy="0" rx="5.5" ry="4" fill={color} stroke={O} strokeWidth="1.7" transform="rotate(-18 0 0)" />
      <line x1="4.5" y1="-1" x2="4.5" y2="-13" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M4.5 -13 Q10 -11 10 -6 Q7 -9 4.5 -9 Z" fill={color} stroke={O} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  );
}

/* ---------- main stage ---------- */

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const P = `env${uid}`;
  const pulseClass =
    actionPulse === 'ok' || actionPulse === 'perfect'
      ? styles.pulseOk
      : actionPulse === 'err'
        ? styles.pulseErr
        : actionPulse === 'shield'
          ? styles.pulseShield
          : '';

  const defs = (
    <defs>
      <linearGradient id={`${P}sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={season === 'winter' ? '#BFDBFE' : season === 'spring' ? '#7DD3FC' : '#FDE68A'} />
        <stop offset="100%" stopColor={season === 'winter' ? '#EFF6FF' : season === 'spring' ? '#E0F2FE' : '#FFFBEB'} />
      </linearGradient>
      <linearGradient id={`${P}wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${P}floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#0F172A" stopOpacity="0.12" />
      </linearGradient>
      <radialGradient id={`${P}glow`} cx="0.5" cy="0.4" r="0.65">
        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  const renderScene = () => {
    switch (environment) {
      case 'school_exterior': {
        const ground = season === 'winter' ? '#F8FAFC' : '#BBF7D0';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill={`url(#${P}sky)`} />
            <Sun x={378} y={22} r={12} />
            <Clouds className={styles.cloudDrift} />
            {/* Distant rooftops */}
            <g opacity="0.5">
              <polygon points="0,66 34,50 68,66" fill="#94A3B8" />
              <rect x="6" y="66" width="56" height="18" fill="#CBD5E1" />
              <polygon points="352,66 384,52 416,66" fill="#94A3B8" />
              <rect x="360" y="66" width="52" height="18" fill="#CBD5E1" />
            </g>
            <rect x="0" y="84" width="420" height="28" fill={ground} />
            <rect x="0" y="84" width="420" height="8" fill={`url(#${P}floor)`} />
            <path d="M196 112 L206 88 L226 88 L238 112 Z" fill="#E7E5E4" stroke="#A8A29E" strokeWidth="1.2" />
            {/* School building */}
            <g>
              <rect x="133" y="32" width="154" height="56" rx="4" fill="#FDE68A" stroke={O} strokeWidth="2.5" />
              <g stroke="#D97706" strokeWidth="1" opacity="0.35">
                {[42, 52, 62, 72, 82].map((yy) => (
                  <line key={yy} x1="133" y1={yy} x2="287" y2={yy} />
                ))}
                {[155, 185, 215, 245, 268].map((xx) => (
                  <line key={xx} x1={xx} y1="32" x2={xx} y2="88" strokeDasharray="10 10" />
                ))}
              </g>
              <polygon points="124,36 210,8 296,36" fill="#DC2626" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
              <g stroke="#991B1B" strokeWidth="1.2" opacity="0.6">
                <path d="M150 26 L270 26 M170 18 L250 18" fill="none" />
              </g>
              <rect x="252" y="14" width="10" height="16" fill="#B45309" stroke={O} strokeWidth="1.8" />
              <g fill="#FFFFFF" opacity="0.85">
                <circle cx="257" cy="8" r="3.5" />
                <circle cx="252" cy="3" r="2.5" />
              </g>
              <circle cx="210" cy="24" r="8" fill="#FFFFFF" stroke={O} strokeWidth="2" />
              <line x1="210" y1="24" x2="210" y2="19.5" stroke={O} strokeWidth="1.8" strokeLinecap="round" />
              <line x1="210" y1="24" x2="213.5" y2="25.5" stroke={O} strokeWidth="1.8" strokeLinecap="round" />
              <rect x="198" y="60" width="24" height="28" rx="3" fill="#92400E" stroke={O} strokeWidth="2" />
              <circle cx="217" cy="74" r="2" fill="#FACC15" stroke={O} strokeWidth="1" />
              <rect x="203" y="65" width="14" height="9" rx="2" fill="#BAE6FD" opacity="0.85" stroke="#78350F" strokeWidth="1.2" />
              <g>
                {[148, 176, 244, 264].map((wx) => (
                  <g key={wx}>
                    <rect x={wx} y="44" width="22" height="19" rx="2" fill="#BAE6FD" stroke={O} strokeWidth="2" />
                    <polygon points={`${wx + 3},61 ${wx + 13},46 ${wx + 18},46 ${wx + 8},61`} fill="#FFFFFF" opacity="0.5" />
                    <line x1={wx + 11} y1="44" x2={wx + 11} y2="63" stroke={O} strokeWidth="1.4" />
                  </g>
                ))}
              </g>
              <rect x="128" y="86" width="164" height="4" rx="2" fill="#B45309" stroke={O} strokeWidth="1.4" />
            </g>
            {/* Flagpole with waving Finnish flag */}
            <g>
              <line x1="322" y1="18" x2="322" y2="88" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
              <circle cx="322" cy="17" r="3" fill="#FACC15" stroke={O} strokeWidth="1.4" />
              <path d="M322 20 Q334 17 346 21 L346 35 Q334 31 322 34 Z" fill="#FFFFFF" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M322 25.5 Q334 23 346 26.8 L346 31 Q334 27.5 322 30 Z" fill="#2563EB" />
              <path d="M328 19.5 L331 19.8 L331 34.5 L328 33.8 Z" fill="#2563EB" />
            </g>
            <RoundTree x={56} y={86} season={season} />
            <PineTree x={96} y={88} season={season} s={0.9} />
            <g fill={season === 'winter' ? '#FFFFFF' : '#22C55E'} stroke={O} strokeWidth="1.6">
              <ellipse cx="112" cy="84" rx="14" ry="6" />
              <ellipse cx="306" cy="85" rx="13" ry="6" />
            </g>
            {season !== 'winter' && (
              <g fill="#F472B6">
                <circle cx="106" cy="82" r="2" />
                <circle cx="116" cy="80" r="2" />
                <circle cx="302" cy="83" r="2" />
                <circle cx="312" cy="81" r="2" />
              </g>
            )}
            <PlayerFigure x={105} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
          </svg>
        );
      }

      case 'hallway_lockers': {
        const wallBase = schoolPhase === 'ylakoulu' ? '#E2E8F0' : '#FEF9C3';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill={wallBase} />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="64" width="420" height="4" fill="#92400E" opacity="0.35" />
            <rect x="0" y="86" width="420" height="26" fill="#CBD5E1" />
            <g stroke="#94A3B8" strokeWidth="1.2" opacity="0.7">
              <line x1="0" y1="98" x2="420" y2="98" />
              {[40, 120, 200, 280, 360].map((xx) => (
                <line key={xx} x1={xx} y1="86" x2={xx - 12} y2="112" />
              ))}
            </g>
            <ellipse cx="210" cy="4" rx="90" ry="14" fill={`url(#${P}glow)`} />
            {[24, 62, 100, 290, 328, 366].map((lx, li) => (
              <g key={lx}>
                <rect x={lx} y="16" width="34" height="72" rx="3" fill={li % 2 ? '#7C8DA6' : '#64748B'} stroke={O} strokeWidth="2.2" />
                <rect x={lx} y="16" width="34" height="8" rx="3" fill="#FFFFFF" opacity="0.25" stroke="none" />
                <rect x={lx + 3} y="24" width="28" height="3" rx="1.5" fill="#334155" opacity="0.55" stroke="none" />
                <rect x={lx + 3} y="30" width="28" height="3" rx="1.5" fill="#334155" opacity="0.55" stroke="none" />
                <rect x={lx + 3} y="36" width="28" height="3" rx="1.5" fill="#334155" opacity="0.55" stroke="none" />
                <rect x={lx + 10} y="50" width="14" height="10" rx="2" fill="#E2E8F0" stroke="#334155" strokeWidth="1.4" />
                <circle cx={lx + 28} cy="68" r="2.4" fill="#FACC15" stroke={O} strokeWidth="1" />
                <path d={`M${lx + 6} 82 L${lx + 12} 78`} stroke="#334155" strokeWidth="1.2" opacity="0.35" />
              </g>
            ))}
            {/* Bulletin board */}
            <g>
              <rect x="152" y="13" width="116" height="50" rx="4" fill="#D97706" stroke="#78350F" strokeWidth="3" />
              <g fill="#B45309" opacity="0.5">
                {Array.from({ length: 12 }, (_, i) => (
                  <circle key={i} cx={162 + (i % 4) * 28} cy={22 + Math.floor(i / 4) * 14} r="1.1" stroke="none" />
                ))}
              </g>
              <rect x="160" y="20" width="28" height="21" rx="1" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" transform="rotate(-2 174 30)" />
              <path d="M165 27 L183 26 M165 32 L179 31" stroke="#94A3B8" strokeWidth="1.3" />
              <rect x="196" y="22" width="24" height="23" rx="1" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.5" transform="rotate(1.5 208 33)" />
              <circle cx="208" cy="31" r="4" fill="#EF4444" />
              <rect x="228" y="20" width="26" height="19" rx="1" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="1.5" transform="rotate(-1 241 29)" />
              <path d="M232 27 L250 26 M232 32 L246 31" stroke="#60A5FA" strokeWidth="1.3" />
              <circle cx="174" cy="22" r="2.2" fill="#EF4444" stroke={O} strokeWidth="0.9" />
              <circle cx="208" cy="24" r="2.2" fill="#2563EB" stroke={O} strokeWidth="0.9" />
              <circle cx="241" cy="22" r="2.2" fill="#16A34A" stroke={O} strokeWidth="0.9" />
            </g>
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
      }

      case 'classroom_desk': {
        const wall = schoolPhase === 'ylakoulu' ? '#E2E8F0' : '#FEF9C3';
        const deskX = seating === 'front' ? 148 : seating === 'back' ? 278 : 210;
        const teacherAlert = teacherState === 'watching' || teacherState === 'angry';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill={wall} />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="70" width="420" height="3" fill="#92400E" opacity="0.3" />
            <rect x="0" y="73" width="420" height="39" fill="#E5C08D" />
            <rect x="0" y="73" width="420" height="39" fill={`url(#${P}floor)`} />
            <g stroke="#B45309" strokeWidth="1.1" opacity="0.45">
              <line x1="0" y1="84" x2="420" y2="84" />
              <line x1="0" y1="97" x2="420" y2="97" />
              {[60, 150, 240, 330].map((xx) => (
                <line key={xx} x1={xx} y1="73" x2={xx - 8} y2="112" />
              ))}
            </g>
            <SeasonWindow x={20} y={14} season={season} />
            {/* Chalkboard */}
            <g>
              <rect x="112" y="8" width="196" height="56" rx="4" fill="#14532D" stroke="#92400E" strokeWidth="4" />
              <rect x="112" y="8" width="196" height="56" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.25" />
              <ellipse cx="165" cy="22" rx="42" ry="8" fill="#FFFFFF" opacity="0.07" />
              <text x="128" y="32" fill="#BBF7D0" fontSize="11" fontWeight="700" fontFamily="inherit">
                {mutator === 'exam_week' ? 'KOE / EXAM!' : '2 + 2 = 4   a·x = b'}
              </text>
              <line x1="128" y1="44" x2="215" y2="44" stroke="#BBF7D0" strokeWidth="2.2" strokeDasharray="5 4" opacity="0.7" />
              <path d="M250 30 l5 10 h-10 Z M262 44 h16 M256 38 l6 6" stroke="#BBF7D0" strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round" />
              <rect x="118" y="64" width="184" height="5" rx="2" fill="#92400E" stroke={O} strokeWidth="1.2" />
              <rect x="132" y="60" width="12" height="4" rx="2" fill="#FFFFFF" stroke={O} strokeWidth="1" />
              <rect x="272" y="60" width="14" height="4" rx="1.5" fill="#7C2D12" stroke={O} strokeWidth="1" />
            </g>
            {/* Wall clock */}
            <g>
              <circle cx="356" cy="28" r="15" fill="#FFFFFF" stroke={O} strokeWidth="2.2" />
              <g fill="#475569">
                <circle cx="356" cy="16.5" r="1.2" stroke="none" />
                <circle cx="356" cy="39.5" r="1.2" stroke="none" />
                <circle cx="344.5" cy="28" r="1.2" stroke="none" />
                <circle cx="367.5" cy="28" r="1.2" stroke="none" />
              </g>
              <line x1="356" y1="28" x2="356" y2="18.5" stroke={O} strokeWidth="2" strokeLinecap="round" />
              <line x1="356" y1="28" x2="363" y2="30" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
              <circle cx="356" cy="28" r="1.8" fill="#B45309" />
            </g>
            {/* Alphabet strip */}
            <g>
              <rect x="112" y="68" width="196" height="7" rx="2" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1.2" opacity="0.95" />
              <path d="M120 73.5 L300 73.5" stroke="#CA8A04" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
            </g>
            {/* Teacher at board (detailed NPC) */}
            {teacherState !== 'none' && (
              <ConfrontationNpcSvg x={286} y={68} npc="teacher" mood={teacherAlert ? 'angry' : 'neutral'} />
            )}
            {/* Neighbor desks */}
            <DeskUnit x={80} y={80} w={52} />
            <DeskUnit x={316} y={80} w={52} />
            <g>
              <rect x="92" y="74" width="14" height="6" rx="1.5" fill="#2563EB" stroke={O} strokeWidth="1.2" transform="rotate(-6 99 77)" />
              <circle cx="336" cy="77" r="4" fill="#EF4444" stroke={O} strokeWidth="1.2" />
              <path d="M332 76 Q336 73 340 76" fill="none" stroke="#7F1D1D" strokeWidth="1.2" />
            </g>
            {/* Player seated at their exam desk */}
            <PlayerFigure x={deskX} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            {confrontation && (
              <>
                <ConfrontationBadge x={deskX + 46} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={Math.min(358, deskX + 86)} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
            <DeskUnit x={deskX - 28} y={79} w={56} paper={false} tone="#B45309" />
            {/* Exam paper & animated pencil */}
            <g>
              <rect x={deskX - 13} y={72} width="24" height="8" rx="1.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" transform="rotate(-3 0 76)" />
              <path d={`M${deskX - 8} 75.5 L${deskX + 5} 75.5 M${deskX - 8} 78 L${deskX + 2} 78`} stroke="#94A3B8" strokeWidth="0.9" />
              <line
                x1={deskX + 9}
                y1="77"
                x2={deskX + 18}
                y2="68"
                stroke="#F59E0B"
                strokeWidth="2.6"
                strokeLinecap="round"
                className={styles.writeFast}
              />
            </g>
          </svg>
        );
      }

      case 'art_science_room': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#ECFDF5" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#D1FAE5" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            <SeasonWindow x={24} y={14} season={season} />
            {/* Atom poster */}
            <g>
              <rect x="108" y="12" width="60" height="44" rx="4" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="2" />
              <circle cx="138" cy="34" r="6" fill="#F59E0B" stroke={O} strokeWidth="1.6" />
              <ellipse cx="138" cy="34" rx="19" ry="6" fill="none" stroke="#6D28D9" strokeWidth="1.8" transform="rotate(-18 138 34)" />
              <ellipse cx="138" cy="34" rx="19" ry="6" fill="none" stroke="#EC4899" strokeWidth="1.6" transform="rotate(24 138 34)" />
              <circle cx="152" cy="27" r="3" fill="#2563EB" stroke={O} strokeWidth="1.2" />
              <circle cx="124" cy="41" r="3" fill="#16A34A" stroke={O} strokeWidth="1.2" />
              <rect x="112" y="15" width="4" height="4" fill="#F472B6" stroke={O} strokeWidth="0.9" />
            </g>
            {/* Color wheel poster */}
            <g>
              <rect x="260" y="12" width="60" height="44" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
              <circle cx="290" cy="34" r="13" fill="#FFFFFF" stroke={O} strokeWidth="1.8" />
              <path d="M290 34 L290 21 A13 13 0 0 1 301 40 Z" fill="#EF4444" stroke="none" opacity="0.9" />
              <path d="M290 34 L301 40 A13 13 0 0 1 282 45 Z" fill="#3B82F6" opacity="0.9" />
              <path d="M290 34 L282 45 A13 13 0 0 1 279 30 Z" fill="#FACC15" opacity="0.95" />
              <circle cx="290" cy="34" r="4" fill="#FFFFFF" stroke={O} strokeWidth="1.2" />
              <path d="M268 20 l3 5 h-6 Z M312 46 l3 5 h-6 Z" fill="#F59E0B" />
            </g>
            {/* Shelf with jars */}
            <g>
              <rect x="180" y="30" width="66" height="6" rx="2" fill="#92400E" stroke={O} strokeWidth="1.6" />
              <rect x="188" y="16" width="11" height="14" rx="2" fill="#22C55E" stroke={O} strokeWidth="1.5" />
              <rect x="204" y="13" width="11" height="17" rx="2" fill="#38BDF8" stroke={O} strokeWidth="1.5" />
              <rect x="220" y="18" width="11" height="12" rx="2" fill="#F472B6" stroke={O} strokeWidth="1.5" />
              <rect x="191" y="19" width="5" height="7" fill="#FFFFFF" opacity="0.5" stroke="none" />
            </g>
            {/* Potted plant */}
            <g>
              <polygon points="352,88 378,88 373,70 357,70" fill="#C2410C" stroke={O} strokeWidth="1.8" strokeLinejoin="round" />
              <rect x="354" y="66" width="22" height="6" rx="2" fill="#EA580C" stroke={O} strokeWidth="1.5" />
              <circle cx="365" cy="58" r="12" fill="#16A34A" stroke={O} strokeWidth="1.8" />
              <circle cx="356" cy="52" r="7" fill="#22C55E" opacity="0.85" />
              <ellipse cx="361" cy="54" rx="5" ry="2.6" fill="#FFFFFF" opacity="0.4" transform="rotate(-18 361 54)" />
            </g>
            {/* Craft table */}
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            <rect x="162" y="76" width="96" height="13" rx="3" fill="#A16207" stroke={O} strokeWidth="2.2" />
            <rect x="162" y="76" width="96" height="4" rx="2" fill="#FFFFFF" opacity="0.3" stroke="none" />
            <rect x="174" y="66" width="10" height="11" rx="2" fill="#EC4899" stroke={O} strokeWidth="1.6" />
            <rect x="186" y="68" width="10" height="9" rx="2" fill="#FACC15" stroke={O} strokeWidth="1.6" />
            <rect x="230" y="66" width="10" height="11" rx="2" fill="#3B82F6" stroke={O} strokeWidth="1.6" />
            <path d="M205 72 L218 64 L224 72 L212 77 Z" fill="#FFFFFF" stroke={O} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M208 71 L216 66" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="188" y1="70" x2="196" y2="60" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M196 60 l4 -3 l1 5 Z" fill="#F472B6" stroke={O} strokeWidth="1.1" />
          </svg>
        );
      }

      case 'woodshop_workshop': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FEF3C7" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#92400E" opacity="0.35" />
            <g stroke="#B45309" strokeWidth="1.1" opacity="0.5">
              <line x1="0" y1="98" x2="420" y2="98" />
            </g>
            {/* Tool pegboard */}
            <g>
              <rect x="30" y="10" width="138" height="52" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
              <g fill="#78350F" opacity="0.65">
                {Array.from({ length: 8 }, (_, r) =>
                  Array.from({ length: 10 }, (_, c) => (
                    <circle key={`${r}-${c}`} cx={40 + c * 13} cy={18 + r * 6} r="1.1" stroke="none" />
                  )),
                )}
              </g>
              {/* Saw */}
              <g>
                <path d="M48 20 L94 20 L94 30 L86 30 L86 35 L79 30 L72 35 L65 30 L58 35 L51 30 L48 32 Z" fill="#CBD5E1" stroke={O} strokeWidth="1.8" strokeLinejoin="round" />
                <rect x="40" y="18" width="12" height="17" rx="3" fill="#EF4444" stroke={O} strokeWidth="1.8" />
              </g>
              {/* Ruler */}
              <g>
                <rect x="118" y="16" width="11" height="36" rx="2" fill="#FBBF24" stroke={O} strokeWidth="1.8" />
                <path d="M121 21 L126 21 M121 28 L126 28 M121 35 L126 35 M121 42 L126 42" stroke={O} strokeWidth="1.3" />
              </g>
              {/* Screwdrivers */}
              <g>
                <rect x="140" y="18" width="5" height="16" rx="2" fill="#2563EB" stroke={O} strokeWidth="1.4" />
                <line x1="142.5" y1="34" x2="142.5" y2="44" stroke="#CBD5E1" strokeWidth="2.6" strokeLinecap="round" />
                <rect x="152" y="18" width="5" height="16" rx="2" fill="#16A34A" stroke={O} strokeWidth="1.4" />
                <line x1="154.5" y1="34" x2="154.5" y2="44" stroke="#CBD5E1" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            </g>
            <SeasonWindow x={338} y={14} season={season} />
            {/* Workbench */}
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} goggles sitting />
            <g>
              <rect x="134" y="76" width="152" height="15" rx="3" fill="#92400E" stroke={O} strokeWidth="2.4" />
              <rect x="134" y="76" width="152" height="5" rx="2" fill="#FFFFFF" opacity="0.25" stroke="none" />
              <path d="M142 84 Q180 81 220 84 M230 83 Q256 81 278 84" stroke="#78350F" strokeWidth="1.3" fill="none" opacity="0.7" />
              <rect x="148" y="91" width="8" height="12" fill="#78350F" stroke={O} strokeWidth="1.4" />
              <rect x="264" y="91" width="8" height="12" fill="#78350F" stroke={O} strokeWidth="1.4" />
            </g>
            {/* Plank with guide lines + nails */}
            <g>
              <rect x="152" y="68" width="46" height="8" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
              <path d="M158 72 L192 72" stroke="#B45309" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx="164" cy="72" r="1.8" fill="#64748B" stroke={O} strokeWidth="0.9" />
              <circle cx="186" cy="72" r="1.8" fill="#64748B" stroke={O} strokeWidth="0.9" />
            </g>
            {/* Hammer */}
            <g className={actionPulse === 'ok' || actionPulse === 'perfect' ? styles.hammerSwing : ''}>
              <rect x="220" y="56" width="5.5" height="19" rx="2.5" fill="#D97706" stroke={O} strokeWidth="1.6" />
              <rect x="212" y="50" width="21" height="8" rx="2.5" fill="#94A3B8" stroke={O} strokeWidth="1.6" />
              <rect x="212" y="50" width="21" height="3" rx="1.5" fill="#FFFFFF" opacity="0.5" stroke="none" />
            </g>
            {/* Wood shavings */}
            <g fill="none" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round">
              <path d="M160 102 q5 -4 9 0 M178 106 q5 -4 9 0 M250 104 q5 -4 9 0" />
            </g>
          </svg>
        );
      }

      case 'gym_track': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#EFF6FF" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="82" width="420" height="30" fill="#FDBA74" />
            <rect x="0" y="82" width="420" height="30" fill={`url(#${P}floor)`} />
            <path d="M0 96 Q210 88 420 96" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
            <path d="M0 106 Q210 99 420 106" fill="none" stroke="#EA580C" strokeWidth="2" opacity="0.7" />
            {/* Puolapuut */}
            <g>
              <rect x="22" y="10" width="70" height="72" rx="3" fill="none" stroke="#92400E" strokeWidth="4" />
              {[22, 34, 46, 58, 70].map((ry) => (
                <g key={ry}>
                  <line x1="24" y1={ry} x2="90" y2={ry} stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
                  <line x1="24" y1={ry - 1.5} x2="90" y2={ry - 1.5} stroke="#FFFFFF" strokeWidth="1" opacity="0.4" />
                </g>
              ))}
            </g>
            {/* Ball rack */}
            <g>
              <rect x="100" y="58" width="52" height="6" rx="2" fill="#334155" stroke={O} strokeWidth="1.5" />
              <circle cx="112" cy="52" r="7" fill="#EF4444" stroke={O} strokeWidth="1.6" />
              <path d="M106 49 Q112 54 118 49" fill="none" stroke="#7F1D1D" strokeWidth="1.2" />
              <circle cx="128" cy="52" r="7" fill="#2563EB" stroke={O} strokeWidth="1.6" />
              <path d="M122 49 Q128 54 134 49" fill="none" stroke="#1E3A8A" strokeWidth="1.2" />
              <circle cx="144" cy="52" r="7" fill="#FACC15" stroke={O} strokeWidth="1.6" />
            </g>
            {/* Scoreboard */}
            <g>
              <rect x="308" y="12" width="88" height="38" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="2.4" />
              <rect x="308" y="12" width="88" height="10" rx="5" fill="#FFFFFF" opacity="0.12" stroke="none" />
              <text x="322" y="39" fill="#22C55E" fontSize="15" fontWeight="900" fontFamily="inherit">GO!</text>
              <g fill="#FACC15">
                <circle cx="366" cy="32" r="2.4" stroke="none" />
                <circle cx="378" cy="32" r="2.4" stroke="none" />
                <circle cx="366" cy="42" r="2.4" fill="#EF4444" stroke="none" />
                <circle cx="378" cy="42" r="2.4" stroke="none" />
              </g>
            </g>
            {/* Basketball hoop */}
            <g>
              <rect x="182" y="10" width="56" height="36" rx="3" fill="#FFFFFF" stroke={O} strokeWidth="2.4" />
              <rect x="198" y="20" width="24" height="17" rx="1" fill="none" stroke="#EF4444" strokeWidth="2.2" />
              <polygon points="196,37 224,37 220,44 200,44" fill="none" stroke="#EA580C" strokeWidth="1.4" />
              <path d="M200 44 L203 50 M205 44 L206 51 M210 44 L210 51 M215 44 L214 51 M220 44 L217 50" stroke="#64748B" strokeWidth="1.3" fill="none" />
              <ellipse cx="210" cy="44" rx="13" ry="4" fill="none" stroke="#EA580C" strokeWidth="2.6" />
            </g>
            {/* Cones */}
            <g>
              <polygon points="288,84 294,70 300,84" fill="#F97316" stroke={O} strokeWidth="1.5" strokeLinejoin="round" />
              <rect x="289.5" y="76" width="9" height="3" fill="#FFFFFF" opacity="0.85" stroke="none" />
            </g>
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
      }

      case 'music_bio_lab': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#F5F3FF" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#DDD6FE" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {/* Bio shelf */}
            <g>
              <rect x="22" y="24" width="92" height="7" rx="3" fill="#7C3AED" stroke={O} strokeWidth="1.6" />
              <rect x="34" y="10" width="13" height="14" rx="2" fill="#22C55E" stroke={O} strokeWidth="1.8" />
              <rect x="52" y="7" width="13" height="17" rx="2" fill="#38BDF8" stroke={O} strokeWidth="1.8" />
              <rect x="70" y="12" width="13" height="12" rx="2" fill="#F472B6" stroke={O} strokeWidth="1.8" />
              <rect x="88" y="9" width="12" height="15" rx="2" fill="#FACC15" stroke={O} strokeWidth="1.8" />
              <g fill="#FFFFFF" opacity="0.55" stroke="none">
                <rect x="37" y="13" width="4" height="7" />
                <rect x="55" y="10" width="4" height="8" />
              </g>
            </g>
            {/* Microscope */}
            <g>
              <path d="M78 78 L78 58 L90 58 L95 66" fill="none" stroke={O} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="88" y="52" width="8" height="13" rx="3" fill="#334155" stroke={O} strokeWidth="1.6" transform="rotate(18 92 58)" />
              <circle cx="96" cy="66" r="2.4" fill="#FACC15" stroke={O} strokeWidth="1.2" />
              <rect x="64" y="76" width="28" height="6" rx="3" fill="#334155" stroke={O} strokeWidth="1.4" />
              <rect x="72" y="70" width="16" height="4" rx="2" fill="#94A3B8" stroke={O} strokeWidth="1.2" />
              <rect x="76" y="71.5" width="8" height="1.8" rx="1" fill="#E0F2FE" stroke="none" />
            </g>
            {/* Frog specimen poster */}
            <g>
              <rect x="128" y="16" width="52" height="36" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
              <ellipse cx="154" cy="36" rx="13" ry="9" fill="#86EFAC" stroke={O} strokeWidth="1.6" />
              <circle cx="146" cy="28" r="4.5" fill="#86EFAC" stroke={O} strokeWidth="1.4" />
              <circle cx="162" cy="28" r="4.5" fill="#86EFAC" stroke={O} strokeWidth="1.4" />
              <circle cx="146" cy="28" r="1.8" fill={O} stroke="none" />
              <circle cx="162" cy="28" r="1.8" fill={O} stroke="none" />
              <path d="M144 40 Q154 46 164 40" fill="none" stroke="#059669" strokeWidth="1.5" />
            </g>
            {/* Speaker + keyboard strip */}
            <g>
              <rect x="322" y="32" width="42" height="54" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
              <circle cx="343" cy="50" r="9" fill="#475569" stroke="#0F172A" strokeWidth="1.8" />
              <circle cx="343" cy="50" r="4" fill="#94A3B8" stroke="none" />
              <circle cx="343" cy="72" r="11" fill="#475569" stroke="#0F172A" strokeWidth="1.8" />
              <circle cx="343" cy="72" r="5" fill="#94A3B8" stroke="none" />
            </g>
            <g className={styles.noteFloat}>
              <MusicNote x={288} y={36} color="#7C3AED" />
            </g>
            <g className={styles.noteFloat}>
              <MusicNote x={374} y={30} color="#EC4899" s={0.85} />
            </g>
            <g>
              <rect x="296" y="78" width="66" height="10" rx="2.5" fill="#FFFFFF" stroke={O} strokeWidth="1.6" />
              <path d="M306 78 L306 84 M316 78 L316 84 M326 78 L326 84 M336 78 L336 84 M346 78 L346 84 M356 78 L356 84" stroke="#94A3B8" strokeWidth="1.4" />
              <g fill="#1E293B">
                <rect x="309" y="78" width="5" height="6" />
                <rect x="319" y="78" width="5" height="6" />
                <rect x="339" y="78" width="5" height="6" />
                <rect x="349" y="78" width="5" height="6" />
              </g>
            </g>
            <PlayerFigure x={210} y={84} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} />
            {confrontation && (
              <>
                <ConfrontationBadge x={252} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={288} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
          </svg>
        );
      }

      case 'computer_lab': {
        const screenColor =
          actionPulse === 'ok' || actionPulse === 'perfect'
            ? '#22C55E'
            : actionPulse === 'err'
              ? '#EF4444'
              : '#38BDF8';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#1E293B" />
            <g fill="#334155" opacity="0.7">
              {Array.from({ length: 14 }, (_, i) => (
                <circle key={i} cx={18 + i * 30} cy={14 + (i % 2) * 8} r="1.4" stroke="none" />
              ))}
            </g>
            <rect x="0" y="86" width="420" height="26" fill="#334155" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {/* Side monitors with code */}
            {[30, 320].map((mx) => (
              <g key={mx}>
                <rect x={mx} y="32" width="64" height="43" rx="5" fill="#0F172A" stroke="#64748B" strokeWidth="2.5" />
                <rect x={mx + 5} y="37" width="54" height="29" rx="3" fill="#0EA5E9" opacity="0.5" />
                <g stroke="#E0F2FE" strokeWidth="1.8" opacity="0.9">
                  <line x1={mx + 10} y1="44" x2={mx + 34} y2="44" />
                  <line x1={mx + 10} y1="50" x2={mx + 46} y2="50" />
                  <line x1={mx + 10} y1="56" x2={mx + 28} y2="56" />
                </g>
                <rect x={mx + 26} y="75" width="12" height="5" fill="#475569" stroke="none" />
              </g>
            ))}
            {/* Server rack LEDs */}
            <g>
              <rect x="104" y="14" width="54" height="26" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="2" />
              <circle cx="114" cy="22" r="3" fill="#22C55E" className={styles.flicker} stroke="none" />
              <circle cx="126" cy="22" r="3" fill="#38BDF8" className={styles.flicker} stroke="none" />
              <circle cx="138" cy="22" r="3" fill="#FACC15" stroke="none" />
              <path d="M110 32 L150 32" stroke="#334155" strokeWidth="2" />
            </g>
            <PlayerFigure x={210} y={82} mood={playerMood} actionPulse={actionPulse} character={character} ownedGear={ownedGear} sitting />
            {confrontation && (
              <>
                <ConfrontationBadge x={254} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={294} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            )}
            {/* Desk + center monitor + keyboard */}
            <g>
              <rect x="146" y="78" width="128" height="12" rx="3" fill="#475569" stroke="#0F172A" strokeWidth="2" />
              <rect x="182" y="40" width="66" height="36" rx="5" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.2" />
              <rect x="187" y="45" width="56" height="24" rx="3" fill={screenColor} className={styles.flicker} opacity="0.9" />
              <g stroke="#0F172A" strokeWidth="1.6" opacity="0.65">
                <line x1="192" y1="52" x2="218" y2="52" />
                <line x1="192" y1="58" x2="232" y2="58" />
                <line x1="192" y1="64" x2="208" y2="64" />
              </g>
              <rect x="209" y="76" width="12" height="4" fill="#64748B" stroke="none" />
              <rect x="190" y="82" width="50" height="6" rx="2" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.4" />
              <path d="M198 85 L232 85" stroke="#64748B" strokeWidth="1.4" />
              <path d="M150 78 Q140 62 142 48 M270 78 Q280 62 278 48" fill="none" stroke="#0F172A" strokeWidth="2" opacity="0.8" />
            </g>
          </svg>
        );
      }

      case 'recess_yard': {
        const ground = season === 'winter' ? '#F8FAFC' : season === 'spring' ? '#86EFAC' : '#A7F3D0';
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill={`url(#${P}sky)`} />
            <Sun x={52} y={20} r={11} />
            <Clouds className={styles.cloudDrift} />
            <g opacity="0.45">
              <rect x="330" y="48" width="90" height="36" fill="#FDE68A" />
              <polygon points="326,50 375,34 424,50" fill="#DC2626" />
            </g>
            <rect x="0" y="82" width="420" height="30" fill={ground} />
            <rect x="0" y="82" width="420" height="30" fill={`url(#${P}floor)`} />
            {season === 'winter' ? (
              <g fill="#E2E8F0" opacity="0.8">
                <ellipse cx="80" cy="100" rx="16" ry="4" />
                <ellipse cx="300" cy="104" rx="20" ry="4" />
                <ellipse cx="190" cy="94" rx="12" ry="3" />
              </g>
            ) : (
              <g stroke={season === 'spring' ? '#16A34A' : '#059669'} strokeWidth="1.6" strokeLinecap="round">
                <path d="M40 100 L38 92 M44 100 L44 91 M48 100 L50 93" fill="none" />
                <path d="M150 106 L148 98 M154 106 L154 97 M290 100 L288 92 M294 100 L295 91" fill="none" />
              </g>
            )}
            {season === 'spring' && (
              <g fill="#F472B6">
                <circle cx="70" cy="98" r="2.2" />
                <circle cx="240" cy="102" r="2.2" />
                <circle cx="330" cy="96" r="2.2" />
              </g>
            )}
            {/* Fence */}
            <g>
              <line x1="0" y1="62" x2="420" y2="62" stroke="#64748B" strokeWidth="3" />
              <line x1="0" y1="74" x2="420" y2="74" stroke="#64748B" strokeWidth="2" opacity="0.8" />
              <g stroke="#94A3B8" strokeWidth="1" opacity="0.55">
                {[16, 48, 80, 112, 308, 340, 372, 404].map((fx) => (
                  <path key={fx} d={`M${fx} 62 L${fx + 14} 82 M${fx + 14} 62 L${fx} 82`} fill="none" />
                ))}
              </g>
              {[16, 54, 92, 130, 292, 330, 368, 406].map((fx) => (
                <g key={fx}>
                  <line x1={fx} y1="52" x2={fx} y2="84" stroke="#475569" strokeWidth="3.4" strokeLinecap="round" />
                  <circle cx={fx} cy="52" r="2.6" fill="#CBD5E1" stroke={O} strokeWidth="1.1" />
                </g>
              ))}
            </g>
            {/* Bicycle at rack */}
            <g stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round">
              <circle cx="262" cy="78" r="8" />
              <circle cx="290" cy="78" r="8" />
              <path d="M262 78 L276 64 L290 78 M276 64 L272 78 M276 64 L288 63 M288 63 L290 78 M266 62 L276 64" />
              <path d="M262 62 L270 62" strokeWidth="2.6" />
            </g>
            <rect x="252" y="84" width="48" height="4" rx="2" fill="#475569" stroke={O} strokeWidth="1.2" />
            {/* Bush */}
            <g fill={season === 'winter' ? '#FFFFFF' : '#22C55E'} stroke={O} strokeWidth="2">
              <circle cx="62" cy="78" r="14" />
              <circle cx="50" cy="83" r="8" fill={season === 'winter' ? '#F1F5F9' : '#16A34A'} />
            </g>
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" withBackpack />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
            )}
            {/* Yard monitor in distance */}
            <ConfrontationNpcSvg x={352} y={84} npc="monitor" mood="neutral" />
            {/* Bench */}
            <g>
              <rect x="96" y="74" width="44" height="5" rx="2" fill="#92400E" stroke={O} strokeWidth="1.4" />
              <rect x="98" y="66" width="40" height="4" rx="2" fill="#B45309" stroke={O} strokeWidth="1.2" />
              <rect x="100" y="79" width="4" height="7" fill="#475569" stroke="none" />
              <rect x="132" y="79" width="4" height="7" fill="#475569" stroke="none" />
            </g>
          </svg>
        );
      }

      case 'cafeteria': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FFFBEB" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="58" width="420" height="54" fill="#FEF3C7" />
            <g stroke="#FDE68A" strokeWidth="1.4">
              {[44, 84, 124, 164, 204, 244, 284, 324, 364].map((xx) => (
                <line key={xx} x1={xx} y1="58" x2={xx} y2="112" />
              ))}
              <line x1="0" y1="76" x2="420" y2="76" />
              <line x1="0" y1="94" x2="420" y2="94" />
            </g>
            <rect x="0" y="86" width="420" height="26" fill="#FDE68A" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {/* Hanging lamps */}
            <g>
              {[70, 210, 350].map((lx) => (
                <g key={lx}>
                  <line x1={lx} y1="0" x2={lx} y2="12" stroke="#475569" strokeWidth="2" />
                  <path d={`M${lx - 14} 20 L${lx} 10 L${lx + 14} 20 Z`} fill="#F59E0B" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
                  <circle cx={lx} cy="21" r="3.5" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.2" />
                </g>
              ))}
              <ellipse cx="210" cy="20" rx="120" ry="16" fill={`url(#${P}glow)`} />
            </g>
            {/* Menu board */}
            <g>
              <rect x="132" y="16" width="156" height="38" rx="5" fill="#14532D" stroke="#92400E" strokeWidth="3" />
              <text x="210" y="34" fill="#FEF08A" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="inherit">
                PINAATTILETUT
              </text>
              <path d="M188 44 q6 -6 12 0 q6 6 12 0 M200 49 h20" stroke="#FEF08A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <g fill="#FDE68A">
                <circle cx="152" cy="27" r="2" stroke="none" />
                <circle cx="268" cy="27" r="2" stroke="none" />
              </g>
            </g>
            {/* Serving counters with domes */}
            <g>
              <rect x="20" y="64" width="122" height="24" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
              <rect x="20" y="64" width="122" height="6" rx="3" fill="#FFFFFF" opacity="0.5" stroke="none" />
              <path d="M44 66 a13 9 0 0 1 26 0 Z" fill="#94A3B8" stroke={O} strokeWidth="1.5" />
              <circle cx="57" cy="59" r="2.5" fill="#FACC15" stroke={O} strokeWidth="1.2" />
              <path d="M96 66 a13 9 0 0 1 26 0 Z" fill="#94A3B8" stroke={O} strokeWidth="1.5" />
              <rect x="278" y="64" width="122" height="24" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
              <rect x="278" y="64" width="122" height="6" rx="3" fill="#FFFFFF" opacity="0.5" stroke="none" />
              <rect x="300" y="58" width="26" height="8" rx="3" fill="#FDE68A" stroke={O} strokeWidth="1.4" />
              <ellipse cx="313" cy="57" rx="10" ry="3.5" fill="#F59E0B" stroke="none" />
              <g fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" opacity="0.8">
                <path d="M352 58 q3 -5 0 -9 M362 58 q3 -5 0 -9" />
              </g>
            </g>
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} />
            )}
            {/* Lunch tray with food */}
            <g transform={`translate(${confrontation ? 136 : 190} 66)`}>
              <rect x="0" y="6" width="46" height="8" rx="3" fill="#3B82F6" stroke={O} strokeWidth="1.8" />
              <ellipse cx="15" cy="7" rx="10" ry="4" fill="#FFFFFF" stroke={O} strokeWidth="1.4" />
              <ellipse cx="15" cy="6" rx="6" ry="2.4" fill="#FDE68A" stroke="none" />
              <circle cx="34" cy="6" r="3.4" fill="#92400E" stroke={O} strokeWidth="1.1" />
              <circle cx="29" cy="7" r="2.6" fill="#B45309" stroke={O} strokeWidth="1" />
              <rect x="38" y="0" width="5" height="7" rx="1.5" fill="#FFFFFF" stroke={O} strokeWidth="1.1" />
            </g>
          </svg>
        );
      }

      case 'kiosk_shop': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FEF9C3" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#FDE68A" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {/* Scalloped striped awning */}
            <g>
              <path d="M80 34 L80 12 L340 12 L340 34 Q322 44 304 34 Q286 44 268 34 Q250 44 232 34 Q214 44 196 34 Q178 44 160 34 Q142 44 124 34 Q106 44 88 34 Z" fill="#EF4444" stroke={O} strokeWidth="2.2" strokeLinejoin="round" />
              {[104, 144, 184, 224, 264, 304].map((sx) => (
                <path key={sx} d={`M${sx} 12 L${sx + 20} 12 L${sx + 20} 34 Q${sx + 10} 39 ${sx} 34 Z`} fill="#FFFFFF" opacity="0.92" />
              ))}
              <rect x="182" y="16" width="56" height="12" rx="6" fill="#FFFFFF" stroke={O} strokeWidth="1.6" />
              <circle cx="196" cy="22" r="2.2" fill="#FACC15" stroke="none" />
              <circle cx="210" cy="22" r="2.2" fill="#EF4444" stroke="none" />
              <circle cx="224" cy="22" r="2.2" fill="#2563EB" stroke="none" />
            </g>
            {/* Goods shelf behind counter */}
            <g>
              <rect x="112" y="48" width="196" height="5" rx="2" fill="#92400E" stroke={O} strokeWidth="1.4" />
              {[126, 150, 238, 262, 286].map((jx, i) => (
                <g key={jx}>
                  <path d={`M${jx} 48 L${jx + 3} 38 L${jx + 13} 38 L${jx + 16} 48 Z`} fill={['#F472B6', '#38BDF8', '#FACC15', '#4ADE80', '#FB923C'][i]} stroke={O} strokeWidth="1.4" strokeLinejoin="round" />
                  <circle cx={jx + 8} cy="44" r="2" fill="#FFFFFF" stroke="none" opacity="0.8" />
                </g>
              ))}
              <g fill="#FFFFFF" stroke={O} strokeWidth="1.2">
                <rect x="178" y="38" width="14" height="10" rx="2" />
                <rect x="196" y="38" width="14" height="10" rx="2" />
              </g>
              <path d="M181 43 L189 43 M199 43 L207 43" stroke="#94A3B8" strokeWidth="1.3" />
            </g>
            {/* Counter */}
            <g>
              <rect x="98" y="68" width="224" height="24" rx="4" fill="#B45309" stroke={O} strokeWidth="2.4" />
              <rect x="98" y="68" width="224" height="6" rx="3" fill="#FFFFFF" opacity="0.28" stroke="none" />
              <g stroke="#78350F" strokeWidth="1.4" opacity="0.7">
                <line x1="154" y1="70" x2="154" y2="90" />
                <line x1="210" y1="70" x2="210" y2="90" />
                <line x1="266" y1="70" x2="266" y2="90" />
              </g>
              <circle cx="138" cy="61" r="7" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
              <path d="M134 61 h8" stroke="#B45309" strokeWidth="1.6" />
              <rect x="264" y="53" width="15" height="15" rx="2.5" fill="#06B6D4" stroke={O} strokeWidth="1.8" />
              <rect x="267" y="56" width="9" height="6" rx="1" fill="#FFFFFF" opacity="0.6" stroke="none" />
              <g fill="#FDE68A" stroke={O} strokeWidth="1.1">
                <circle cx="288" cy="62" r="3" />
                <circle cx="298" cy="64" r="2.4" />
              </g>
            </g>
            <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} withBackpack />
          </svg>
        );
      }

      case 'nurse_office': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FFF5F5" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#FECACA" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {/* Red cross sign */}
            <g>
              <rect x="174" y="10" width="72" height="40" rx="8" fill="#FFFFFF" stroke="#EF4444" strokeWidth="2.6" />
              <rect x="174" y="10" width="72" height="40" rx="8" fill="#EF4444" opacity="0.08" stroke="none" />
              <rect x="204" y="17" width="12" height="26" rx="3" fill="#EF4444" />
              <rect x="197" y="24" width="26" height="12" rx="3" fill="#EF4444" />
              <rect x="204" y="17" width="4" height="26" rx="2" fill="#FFFFFF" opacity="0.35" stroke="none" />
            </g>
            {/* Medicine cabinet */}
            <g>
              <rect x="300" y="22" width="64" height="42" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
              <rect x="306" y="28" width="52" height="5" fill="#E2E8F0" stroke="none" />
              <rect x="310" y="14" width="10" height="14" rx="2" fill="#38BDF8" stroke={O} strokeWidth="1.4" />
              <rect x="324" y="16" width="10" height="12" rx="2" fill="#F472B6" stroke={O} strokeWidth="1.4" />
              <rect x="338" y="13" width="10" height="15" rx="2" fill="#FACC15" stroke={O} strokeWidth="1.4" />
              <rect x="312" y="40" width="16" height="12" rx="2" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.4" />
              <path d="M317 43 L317 49 M314 46 L320 46" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="334" y="40" width="16" height="12" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
            </g>
            {/* Bed */}
            <g>
              <rect x="24" y="68" width="118" height="20" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
              <rect x="28" y="61" width="30" height="9" rx="4" fill="#FCA5A5" stroke="#475569" strokeWidth="1.6" />
              <path d="M64 68 L138 68 L138 80 Q100 86 64 80 Z" fill="#FECACA" stroke="#FCA5A5" strokeWidth="1.4" />
              <path d="M70 72 L132 72" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
              <rect x="28" y="88" width="6" height="10" fill="#475569" stroke="none" />
              <rect x="128" y="88" width="6" height="10" fill="#475569" stroke="none" />
            </g>
            {/* Chair + plant */}
            <g>
              <rect x="272" y="66" width="30" height="6" rx="3" fill="#94A3B8" stroke={O} strokeWidth="1.5" />
              <rect x="272" y="52" width="30" height="16" rx="4" fill="#CBD5E1" stroke={O} strokeWidth="1.6" />
              <path d="M278 72 L276 88 M296 72 L298 88" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
              <polygon points="158,88 182,88 178,74 162,74" fill="#16A34A" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="170" cy="66" r="9" fill="#22C55E" stroke={O} strokeWidth="1.6" />
            </g>
            <PlayerFigure x={210} y={84} mood={playerMood} character={character} ownedGear={ownedGear} />
          </svg>
        );
      }

      case 'library_study': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#EFF6FF" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#BFDBFE" />
            <rect x="0" y="86" width="420" height="26" fill={`url(#${P}floor)`} />
            {[24, 312].map((bx) => (
              <g key={bx}>
                <rect x={bx} y="12" width="82" height="76" rx="4" fill="#92400E" stroke={O} strokeWidth="2.2" />
                <rect x={bx} y="12" width="82" height="10" rx="4" fill="#B45309" stroke="none" />
                <g stroke={O} strokeWidth="1.2">
                  <rect x={bx + 6} y="26" width="11" height="20" fill="#EF4444" />
                  <rect x={bx + 19} y="24" width="11" height="22" fill="#3B82F6" />
                  <rect x={bx + 32} y="28" width="11" height="18" fill="#22C55E" transform={`rotate(${bx === 24 ? -6 : 5} ${bx + 37} 46)`} />
                  <rect x={bx + 46} y="25" width="13" height="21" fill="#F59E0B" />
                  <rect x={bx + 61} y="28" width="11" height="18" fill="#A855F7" />
                  <rect x={bx + 8} y="52" width="12" height="16" fill="#EC4899" />
                  <rect x={bx + 22} y="50" width="11" height="18" fill="#14B8A6" />
                  <rect x={bx + 35} y="53" width="12" height="15" fill="#F97316" />
                  <rect x={bx + 50} y="51" width="11" height="17" fill="#6366F1" />
                </g>
                <g stroke="#FDE68A" strokeWidth="1.1" opacity="0.9">
                  <line x1={bx + 8} y1="32" x2={bx + 15} y2="32" />
                  <line x1={bx + 21} y1="30" x2={bx + 28} y2="30" />
                  <line x1={bx + 48} y1="31" x2={bx + 57} y2="31" />
                </g>
                <line x1={bx} y1="48" x2={bx + 82} y2="48" stroke="#78350F" strokeWidth="3.5" />
                <line x1={bx} y1="70" x2={bx + 82} y2="70" stroke="#78350F" strokeWidth="3.5" />
              </g>
            ))}
            {/* Reading lamp glow */}
            <g>
              <ellipse cx="210" cy="26" rx="70" ry="20" fill={`url(#${P}glow)`} />
              <line x1="210" y1="8" x2="210" y2="20" stroke="#475569" strokeWidth="2" />
              <path d="M196 30 L210 18 L224 30 Z" fill="#16A34A" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="210" cy="29" r="3.4" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1.2" />
            </g>
            <PlayerFigure x={210} y={82} mood={playerMood} character={character} ownedGear={ownedGear} sitting />
            <rect x="162" y="76" width="96" height="13" rx="3" fill="#B45309" stroke={O} strokeWidth="2.2" />
            <rect x="162" y="76" width="96" height="4" rx="2" fill="#FFFFFF" opacity="0.3" stroke="none" />
            {/* Open book on table */}
            <g>
              <path d="M192 76 C198 71, 206 71, 210 75 C214 71, 222 71, 228 76 L228 83 C222 79, 214 79, 210 82 C206 79, 198 79, 192 83 Z" fill="#FFFFFF" stroke={O} strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M210 75 L210 82 M196 77.5 L206 76.5 M214 76.5 L224 77.5" stroke="#94A3B8" strokeWidth="1.1" fill="none" />
            </g>
            {/* Globe on side shelf */}
            <g>
              <circle cx="288" cy="66" r="12" fill="#38BDF8" stroke={O} strokeWidth="1.8" />
              <path d="M280 62 Q286 58 290 63 Q284 67 280 62 Z M288 70 Q294 66 297 71 Q292 75 288 70 Z" fill="#22C55E" stroke="none" />
              <path d="M276 66 L300 66 M288 56 L288 76" stroke="#0284C7" strokeWidth="1.1" opacity="0.6" />
              <rect x="282" y="78" width="12" height="4" rx="2" fill="#92400E" stroke={O} strokeWidth="1.2" />
            </g>
          </svg>
        );
      }

      case 'principals_office': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#F1F5F9" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="62" width="420" height="50" fill="#E2E8F0" />
            <rect x="0" y="62" width="420" height="4" fill="#92400E" opacity="0.45" />
            <g stroke="#92400E" strokeWidth="1.3" opacity="0.5">
              {[42, 118, 194, 270, 346].map((xx) => (
                <line key={xx} x1={xx} y1="66" x2={xx} y2="96" />
              ))}
            </g>
            <rect x="0" y="92" width="420" height="20" fill="#CBD5E1" />
            <rect x="0" y="92" width="420" height="20" fill={`url(#${P}floor)`} />
            {/* Framed portrait */}
            <g>
              <rect x="160" y="8" width="100" height="46" rx="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2.4" />
              <rect x="166" y="14" width="88" height="34" rx="2" fill="#E0F2FE" stroke="none" />
              <circle cx="210" cy="27" r="8" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
              <path d="M196 44 C200 36, 220 36, 224 44 Z" fill="#1E293B" stroke={O} strokeWidth="1.4" />
              <polygon points="207,38 213,38 211,45 210,47 209,45" fill="#DC2626" />
              <path d="M204 20 Q210 16 216 20 M204 27 L216 27" stroke="#92400E" strokeWidth="1.3" fill="none" />
            </g>
            {/* Finnish flag in corner */}
            <g>
              <line x1="392" y1="16" x2="392" y2="84" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
              <path d="M392 18 Q402 15 412 19 L412 31 Q402 27 392 30 Z" fill="#FFFFFF" stroke={O} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M396 20.5 L399 21 L399 29.5 L396 29 Z" fill="#2563EB" />
              <ellipse cx="392" cy="86" rx="9" ry="3" fill="#92400E" stroke={O} strokeWidth="1.2" />
            </g>
            {/* Big desk */}
            <g>
              <rect x="286" y="66" width="98" height="26" rx="4" fill="#78350F" stroke={O} strokeWidth="2.2" />
              <rect x="286" y="66" width="98" height="7" rx="3" fill="#FFFFFF" opacity="0.22" stroke="none" />
              <path d="M294 78 Q330 75 376 78" stroke="#451A03" strokeWidth="1.4" fill="none" opacity="0.7" />
              <rect x="300" y="58" width="30" height="9" rx="2" fill="#FFFFFF" stroke={O} strokeWidth="1.4" transform="rotate(-3 315 62)" />
              <rect x="300" y="58" width="30" height="9" rx="2" fill="#FACC15" stroke={O} strokeWidth="1.3" opacity="0.0" />
              <path d="M305 62 L325 61" stroke="#94A3B8" strokeWidth="1.2" />
              <g>
                <rect x="352" y="52" width="12" height="14" rx="2" fill="#334155" stroke={O} strokeWidth="1.4" />
                <line x1="355" y1="52" x2="353" y2="44" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
                <line x1="359" y1="52" x2="359" y2="43" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
                <line x1="363" y1="52" x2="365" y2="44" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
              </g>
              <rect x="318" y="68" width="34" height="7" rx="2" fill="#FDE68A" stroke={O} strokeWidth="1.3" />
              <text x="335" y="73.5" textAnchor="middle" fontSize="5.5" fontWeight="800" fill="#92400E" fontFamily="inherit">REHTORI</text>
            </g>
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <>
                <PlayerFigure x={180} y={84} mood={playerMood} character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationNpcSvg x={335} y={66} npc="principal" mood="neutral" />
              </>
            )}
          </svg>
        );
      }

      case 'summer_classroom': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FEF3C7" />
            <rect width="420" height="112" fill={`url(#${P}wall)`} />
            <rect x="0" y="86" width="420" height="26" fill="#FCD34D" opacity="0.5" />
            {/* Blazing July window */}
            <g>
              <rect x="24" y="10" width="72" height="52" rx="5" fill="#7DD3FC" stroke="#92400E" strokeWidth="2.8" />
              <Sun x={64} y={28} r={11} />
              <path d="M24 52 Q48 42 72 52 Q96 42 96 52 L96 62 L24 62 Z" fill="#86EFAC" opacity="0.9" />
              <line x1="60" y1="10" x2="60" y2="62" stroke="#92400E" strokeWidth="2.2" />
              <line x1="24" y1="36" x2="96" y2="36" stroke="#92400E" strokeWidth="2.2" />
              <polygon points="96,10 210,86 130,86 28,58" fill="#FEF08A" opacity="0.35" />
              <polygon points="96,22 170,80 120,80 40,52" fill="#FEF9C3" opacity="0.3" />
            </g>
            {/* Wall fan */}
            <g>
              <circle cx="356" cy="30" r="17" fill="#FFFFFF" stroke={O} strokeWidth="2" />
              <g fill="#94A3B8" stroke={O} strokeWidth="1.2">
                <ellipse cx="356" cy="20" rx="4" ry="8" />
                <ellipse cx="347" cy="34" rx="8" ry="4" transform="rotate(38 347 34)" />
                <ellipse cx="365" cy="34" rx="8" ry="4" transform="rotate(-38 365 34)" />
              </g>
              <circle cx="356" cy="30" r="3.4" fill="#475569" stroke={O} strokeWidth="1.2" />
              <path d="M342 20 A17 17 0 0 1 370 20 M342 40 A17 17 0 0 0 370 40" fill="none" stroke="#CBD5E1" strokeWidth="1.2" opacity="0.7" />
            </g>
            {/* Faded chalkboard */}
            <g opacity="0.9">
              <rect x="150" y="10" width="130" height="44" rx="4" fill="#14532D" stroke="#92400E" strokeWidth="3" opacity="0.85" />
              <text x="215" y="30" textAnchor="middle" fill="#BBF7D0" fontSize="12" fontWeight="800" fontFamily="inherit" opacity="0.8">KESÄKOULU</text>
              <circle cx="250" cy="40" r="5" fill="none" stroke="#BBF7D0" strokeWidth="1.6" opacity="0.7" />
              <path d="M250 32 L250 29 M258 40 L261 40 M244 40 L241 40" stroke="#FDE047" strokeWidth="1.6" opacity="0.8" strokeLinecap="round" />
            </g>
            {/* Buzzing fly with wings */}
            <g className={styles.flyBuzz}>
              <ellipse cx="286" cy="30" rx="3.4" ry="2.2" fill="#0F172A" />
              <ellipse cx="283" cy="27" rx="3.6" ry="2" fill="#E0F2FE" opacity="0.85" stroke="#94A3B8" strokeWidth="0.8" transform="rotate(-24 283 27)" />
              <ellipse cx="289" cy="27" rx="3.6" ry="2" fill="#E0F2FE" opacity="0.85" stroke="#94A3B8" strokeWidth="0.8" transform="rotate(24 289 27)" />
              <path d="M282 32 q4 1 8 0" stroke="#0F172A" strokeWidth="1.2" fill="none" />
            </g>
            {/* Heat shimmer lines */}
            <g stroke="#F59E0B" strokeWidth="1.4" fill="none" opacity="0.45" strokeLinecap="round">
              <path d="M180 70 q4 -6 0 -12 q-4 -6 0 -10" />
              <path d="M240 72 q4 -6 0 -12 q-4 -6 0 -10" />
            </g>
            {/* Empty desks */}
            <DeskUnit x={96} y={80} w={48} tone="#D97706" />
            <DeskUnit x={288} y={80} w={48} tone="#D97706" />
            <g opacity="0.55">
              <rect x="106" y="73" width="18" height="7" rx="1.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.1" />
              <circle cx="316" cy="76" r="4.5" fill="#EF4444" stroke={O} strokeWidth="1.1" />
            </g>
            {/* Sweating player alone at desk */}
            <PlayerFigure x={210} y={82} mood="stressed" character={character} ownedGear={ownedGear} sitting />
            <DeskUnit x={182} y={79} w={56} tone="#B45309" />
            <g fill="#38BDF8" stroke="#0284C7" strokeWidth="1">
              <path d="M196 52 C199 57, 199 60, 196 61 C193 60, 193 57, 196 52 Z" />
              <path d="M224 50 C226.5 54, 226.5 57, 224 58 C221.5 57, 221.5 54, 224 50 Z" opacity="0.85" />
            </g>
          </svg>
        );
      }

      case 'auditorium_ceremony': {
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill="#FFF1F2" />
            {/* Stage floor boards */}
            <rect x="0" y="84" width="420" height="28" fill="#B45309" />
            <g stroke="#78350F" strokeWidth="1.3" opacity="0.65">
              {[40, 90, 140, 190, 240, 290, 340, 390].map((xx) => (
                <line key={xx} x1={xx} y1="84" x2={xx - 14} y2="112" />
              ))}
              <line x1="0" y1="97" x2="420" y2="97" />
            </g>
            {/* Curtains with folds + gold valance */}
            <g>
              <path d="M0 0 L84 0 L56 84 L0 84 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
              <path d="M420 0 L336 0 L364 84 L420 84 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
              <g stroke="#991B1B" strokeWidth="2" opacity="0.7">
                <path d="M18 0 L8 84 M36 0 L28 84 M54 0 L46 84" fill="none" />
                <path d="M402 0 L412 84 M384 0 L392 84 M366 0 L374 84" fill="none" />
              </g>
              <path d="M0 0 L420 0 L420 12 Q380 24 340 12 Q300 24 260 12 Q220 24 180 12 Q140 24 100 12 Q50 24 0 12 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M0 11 Q50 23 100 11 Q140 23 180 11 Q220 23 260 11 Q300 23 340 11 Q380 23 420 11" fill="none" stroke="#FACC15" strokeWidth="2.4" />
              <g fill="#FACC15">
                {[30, 90, 150, 210, 270, 330, 390].map((xx) => (
                  <circle key={xx} cx={xx} cy="13" r="2" stroke="#92400E" strokeWidth="0.8" />
                ))}
              </g>
            </g>
            {/* Spotlight */}
            <polygon points="210,8 132,86 288,86" fill="#FEF08A" opacity="0.38" />
            <ellipse cx="210" cy="86" rx="82" ry="9" fill={`url(#${P}glow)`} />
            {/* Birch branches in vases */}
            {[104, 316].map((bx) => (
              <g key={bx}>
                <polygon points={`${bx - 9},84 ${bx + 9},84 ${bx + 6},66 ${bx - 6},66`} fill="#334155" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
                <path d={`M${bx} 66 L${bx - 6} 44 M${bx} 66 L${bx + 2} 38 M${bx} 66 L${bx + 9} 47`} stroke="#78350F" strokeWidth="2" strokeLinecap="round" fill="none" />
                <g fill="#22C55E" stroke="#14532D" strokeWidth="1.1">
                  <ellipse cx={bx - 8} cy="44" rx="6" ry="3.6" transform={`rotate(-24 ${bx - 8} 44)`} />
                  <ellipse cx={bx + 3} cy="38" rx="6" ry="3.6" transform={`rotate(12 ${bx + 3} 38)`} />
                  <ellipse cx={bx + 11} cy="47" rx="6" ry="3.6" transform={`rotate(28 ${bx + 11} 47)`} />
                  <ellipse cx={bx - 2} cy="50" rx="5.4" ry="3.2" transform={`rotate(-8 ${bx - 2} 50)`} />
                </g>
                <g fill="#A7F3D0" stroke="none">
                  <circle cx={bx - 5} cy="42" r="1.8" />
                  <circle cx={bx + 4} cy="36" r="1.8" />
                </g>
                <rect x={bx + 5} y="52" width="3" height="9" rx="1.5" fill="#D6D3D1" stroke={O} strokeWidth="0.9" transform={`rotate(14 ${bx + 6} 56)`} />
              </g>
            ))}
            {/* Falling confetti */}
            <g>
              <rect x="150" y="26" width="5" height="3" rx="1" fill="#EF4444" transform="rotate(18 152 27)" />
              <rect x="262" y="20" width="5" height="3" rx="1" fill="#2563EB" transform="rotate(-14 264 21)" />
              <rect x="210" y="34" width="5" height="3" rx="1" fill="#16A34A" transform="rotate(30 212 35)" />
              <circle cx="180" cy="44" r="2" fill="#F59E0B" />
              <circle cx="244" cy="48" r="2" fill="#EC4899" />
              <circle cx="228" cy="22" r="1.8" fill="#FACC15" />
            </g>
            {confrontation ? (
              <>
                <PlayerFigure x={156} y={84} mood="happy" character={character} ownedGear={ownedGear} facing="right" />
                <ConfrontationBadge x={210} y={48} mood={confrontation.mood} />
                <ConfrontationNpcSvg x={264} y={84} npc={confrontation.npc} mood={confrontation.mood} />
              </>
            ) : (
              <PlayerFigure x={210} y={84} mood="happy" character={character} ownedGear={ownedGear} />
            )}
            {/* Diploma scroll with ribbon */}
            <g transform="rotate(-8 232 64)">
              <rect x="222" y="61" width="20" height="7" rx="3.5" fill="#FEF9C3" stroke="#D97706" strokeWidth="1.6" />
              <path d="M230 61 L228 54 L232 57 L236 54 L234 61 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1" strokeLinejoin="round" />
              <ellipse cx="222.5" cy="64.5" rx="2" ry="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1.1" />
              <ellipse cx="241.5" cy="64.5" rx="2" ry="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1.1" />
            </g>
          </svg>
        );
      }

      default:
        return (
          <svg className={styles.svg} viewBox="0 0 420 112" preserveAspectRatio="xMidYMid slice">
            {defs}
            <rect width="420" height="112" fill={`url(#${P}sky)`} />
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
