import { useEffect, useRef, useState } from 'react';
import { moodToExpression } from '../engine/character';
import type { PlayerMood } from '../engine/environments';
import { getSchoolPhase, getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type {
  CharacterProfile,
  GamePhase,
  GradeLevel,
  GradeStep,
  GradeValue,
  Language,
  SubjectId,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { GameArtIcon } from './GameArt';
import styles from './TopHud.module.css';

interface TopHudProps {
  grade: GradeLevel;
  credits: number;
  teacherRep: number;
  classRep: number;
  behaviorDelta?: number;
  language: Language;
  character?: CharacterProfile;
  playerMood?: PlayerMood;
  steps?: GradeStep[];
  currentStepIndex?: number;
  scheduledClasses?: import('../engine/types').ScheduledClassSlot[];
  schoolPeriod?: import('../engine/types').SchoolPeriod;
  gamePhase?: GamePhase;
  subjectGrades?: Partial<Record<SubjectId, GradeValue>>;
  moodEmoji?: string;
  isPaused?: boolean;
  onTogglePause?: () => void;
  onOpenSettings: () => void;
  onOpenMenu: () => void;
}

const MOOD_ART_BY_EMOJI: Record<string, string> = {
  '😰': 'sweat_drop',
  '😵‍💫': 'sweat_drop',
  '⚡': 'bolt_icon',
  '😇': 'sticker_smile',
  '😎': 'stat_class_rep',
  '😈': 'flame',
  '🙂': 'sticker_smile',
};

interface StatDeltaState {
  credits: number | null;
  teacher: number | null;
  classRep: number | null;
  behavior: number | null;
}

export function TopHud({
  grade,
  credits,
  teacherRep,
  classRep,
  behaviorDelta = 0,
  language,
  character,
  playerMood = 'focus',
  steps,
  currentStepIndex = 0,
  scheduledClasses,
  schoolPeriod,
  gamePhase,
  subjectGrades,
  moodEmoji = '🙂',
  isPaused = false,
  onTogglePause,
  onOpenSettings,
  onOpenMenu,
}: TopHudProps) {
  const phase = getSchoolPhase(grade);

  const prevRef = useRef({ credits, teacherRep, classRep, behaviorDelta, grade });
  const timerRef = useRef<number | null>(null);
  const [deltas, setDeltas] = useState<StatDeltaState>({
    credits: null,
    teacher: null,
    classRep: null,
    behavior: null,
  });

  useEffect(() => {
    const prev = prevRef.current;
    // Reset behavior baseline when advancing to a new grade
    const effectivePrevBehavior = prev.grade === grade ? prev.behaviorDelta : 0;
    const dCredits = credits - prev.credits;
    const dTeacher = teacherRep - prev.teacherRep;
    const dClass = classRep - prev.classRep;
    const dBehavior = behaviorDelta - effectivePrevBehavior;
    prevRef.current = { credits, teacherRep, classRep, behaviorDelta, grade };

    if (dCredits !== 0 || dTeacher !== 0 || dClass !== 0 || dBehavior !== 0) {
      setDeltas({
        credits: dCredits !== 0 ? dCredits : null,
        teacher: dTeacher !== 0 ? dTeacher : null,
        classRep: dClass !== 0 ? dClass : null,
        behavior: dBehavior !== 0 ? dBehavior : null,
      });
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setDeltas({ credits: null, teacher: null, classRep: null, behavior: null });
        timerRef.current = null;
      }, 1700);
    }
  }, [credits, teacherRep, classRep, behaviorDelta, grade]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const showDayTimeline =
    Boolean(scheduledClasses && scheduledClasses.length > 0) &&
    gamePhase !== 'GRADUATION_DIPLOMA' &&
    gamePhase !== 'ENDING_REVEAL';

  const showStepper =
    !showDayTimeline &&
    Boolean(steps && steps.length > 0) &&
    gamePhase !== 'GRADUATION_DIPLOMA' &&
    gamePhase !== 'ENDING_REVEAL';

  const isPostStepsPhase =
    gamePhase === 'DIPLOMA' ||
    gamePhase === 'SUMMER_SCHOOL' ||
    gamePhase === 'HELD_BACK' ||
    schoolPeriod === 'DISMISSAL';

  const completedCount = scheduledClasses
    ? scheduledClasses.filter((c) => c.completed).length
    : 0;
  const totalSteps = scheduledClasses?.length ?? steps?.length ?? 1;
  const progressRatio = isPostStepsPhase
    ? 1
    : (scheduledClasses ? completedCount : currentStepIndex) / Math.max(1, totalSteps);
  const seasonInfo =
    progressRatio < 0.34
      ? { art: 'season_autumn', key: 'ui.seasonAutumn' }
      : progressRatio < 0.72
        ? { art: 'event_snow', key: 'ui.seasonWinter' }
        : { art: 'season_spring', key: 'ui.seasonSpring' };

  return (
    <header className={styles.hud}>
      <div className={styles.topRow}>
        <div className={styles.gradeBadge}>
          {character ? (
            <CharacterAvatar
              character={character}
              expression={moodToExpression(playerMood)}
              size="xs"
            />
          ) : (
            <AssetIcon id={`phase_${phase}`} size="sm" />
          )}
          <span>{translate(language, 'ui.gradeLabel', { grade })}</span>
          <span className={styles.phasePill}>{translate(language, `ui.${phase}`)}</span>
          {(showDayTimeline || showStepper) && (
            <span className={styles.seasonPill} title={translate(language, seasonInfo.key)}>
              <GameArtIcon id={seasonInfo.art} className={styles.pillArt} />
            </span>
          )}
          <span className={styles.moodPill} aria-hidden="true">
            <GameArtIcon id={MOOD_ART_BY_EMOJI[moodEmoji] ?? 'sticker_smile'} className={styles.pillArt} />
          </span>
          {deltas.behavior !== null && (
            <span
              className={`${styles.phasePill}`}
              style={{
                background:
                  deltas.behavior > 0
                    ? 'var(--accent-success-bg)'
                    : 'var(--accent-danger-bg)',
                color:
                  deltas.behavior > 0
                    ? 'var(--accent-success)'
                    : 'var(--accent-danger)',
                fontWeight: 900,
              }}
            >
              <GameArtIcon id="stat_behavior" className="game-art-inline" /> {deltas.behavior > 0 ? `+${deltas.behavior}` : deltas.behavior}
            </span>
          )}
        </div>
        <div className={styles.actions}>
          {onTogglePause && (
            <button
              type="button"
              className={`${styles.iconBtn} ${isPaused ? styles.pauseBtnActive : ''}`}
              onClick={onTogglePause}
              aria-pressed={isPaused}
              aria-label={translate(language, isPaused ? 'ui.resume' : 'ui.pause')}
              title={translate(language, isPaused ? 'ui.resume' : 'ui.pause')}
            >
              {isPaused ? '▶️' : '⏸️'}
            </button>
          )}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenMenu}
            aria-label={translate(language, 'ui.backToMenu')}
          >
            {translate(language, 'ui.backToMenu')}
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenSettings}
            aria-label={translate(language, 'ui.settings')}
          >
            <AssetIcon id="ui_settings" size="sm" />
          </button>
        </div>
      </div>

      <div className={styles.statsRow}>
        <div
          className={`${styles.statBox} ${
            deltas.credits !== null
              ? deltas.credits > 0
                ? styles.statPulsePos
                : styles.statPulseNeg
              : ''
          }`}
        >
          {deltas.credits !== null && (
            <span
              className={`${styles.deltaFloat} ${
                deltas.credits > 0 ? styles.deltaPos : styles.deltaNeg
              }`}
            >
              {deltas.credits > 0 ? `+${deltas.credits}` : deltas.credits}
            </span>
          )}
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.credits')}</span>
            <AssetIcon id="stat_credits" size="sm" />
          </div>
          <div className={styles.statValue}>{credits}</div>
        </div>

        <div
          className={`${styles.statBox} ${
            deltas.teacher !== null
              ? deltas.teacher > 0
                ? styles.statPulsePos
                : styles.statPulseNeg
              : ''
          }`}
        >
          {deltas.teacher !== null && (
            <span
              className={`${styles.deltaFloat} ${
                deltas.teacher > 0 ? styles.deltaPos : styles.deltaNeg
              }`}
            >
              {deltas.teacher > 0 ? `+${deltas.teacher}` : deltas.teacher}
            </span>
          )}
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.teacherRep')}</span>
            <span className={styles.statValue}>{teacherRep}</span>
          </div>
          <div className={styles.barTrack}>
            <div className={styles.barFillTeacher} style={{ width: `${teacherRep}%` }} />
          </div>
        </div>

        <div
          className={`${styles.statBox} ${
            deltas.classRep !== null
              ? deltas.classRep > 0
                ? styles.statPulsePos
                : styles.statPulseNeg
              : ''
          }`}
        >
          {deltas.classRep !== null && (
            <span
              className={`${styles.deltaFloat} ${
                deltas.classRep > 0 ? styles.deltaPos : styles.deltaNeg
              }`}
            >
              {deltas.classRep > 0 ? `+${deltas.classRep}` : deltas.classRep}
            </span>
          )}
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.classRep')}</span>
            <span className={styles.statValue}>{classRep}</span>
          </div>
          <div className={styles.barTrack}>
            <div className={styles.barFillClass} style={{ width: `${classRep}%` }} />
          </div>
        </div>
      </div>

      {showDayTimeline && scheduledClasses && (
        <div className={styles.stepper} aria-label={translate(language, 'ui.scheduleDiploma')}>
          {scheduledClasses.map((cls, idx) => {
            const isClassActive =
              (idx === 0 && (schoolPeriod === 'PASSING_1' || schoolPeriod === 'CLASS_1')) ||
              (idx === 1 && (schoolPeriod === 'PASSING_2' || schoolPeriod === 'CLASS_2')) ||
              (idx === 2 && (schoolPeriod === 'PASSING_3' || schoolPeriod === 'CLASS_3')) ||
              (idx === 3 && (schoolPeriod === 'PASSING_4' || schoolPeriod === 'CLASS_4')) ||
              (idx === 4 && (schoolPeriod === 'PASSING_5' || schoolPeriod === 'CLASS_5'));

            const classNode = (
              <div
                key={`cls-${idx}`}
                className={`${styles.stepNode} ${cls.completed ? styles.stepDone : ''} ${
                  isClassActive ? styles.stepActive : ''
                }`}
              >
                {cls.completed && cls.score !== undefined ? (
                  <span className={styles.stepGrade}>
                    {cls.score <= 24
                      ? 4
                      : cls.score <= 39
                        ? 5
                        : cls.score <= 54
                          ? 6
                          : cls.score <= 69
                            ? 7
                            : cls.score <= 82
                              ? 8
                              : cls.score <= 92
                                ? 9
                                : 10}
                  </span>
                ) : (
                  <AssetIcon id={getSubjectAssetId(cls.subject, grade)} size="sm" />
                )}
              </div>
            );

            if (idx === 1) {
              const recessDone =
                isPostStepsPhase ||
                (scheduledClasses[2]?.completed ?? false) ||
                schoolPeriod === 'PASSING_3' ||
                schoolPeriod === 'CLASS_3' ||
                schoolPeriod === 'LUNCH' ||
                schoolPeriod === 'PASSING_4' ||
                schoolPeriod === 'CLASS_4' ||
                schoolPeriod === 'PASSING_5' ||
                schoolPeriod === 'CLASS_5';
              return [
                classNode,
                <div
                  key="recess-slot"
                  className={`${styles.stepNode} ${recessDone ? styles.stepDone : ''} ${
                    schoolPeriod === 'RECESS' ? styles.stepActive : ''
                  }`}
                >
                  <span className={styles.stepEmoji} aria-hidden="true">
                    <GameArtIcon id="tree_icon" className={styles.stepArt} />
                  </span>
                </div>,
              ];
            }

            if (idx === 2) {
              const lunchDone =
                isPostStepsPhase ||
                (scheduledClasses[3]?.completed ?? false) ||
                schoolPeriod === 'PASSING_4' ||
                schoolPeriod === 'CLASS_4' ||
                schoolPeriod === 'PASSING_5' ||
                schoolPeriod === 'CLASS_5';
              return [
                classNode,
                <div
                  key="lunch-slot"
                  className={`${styles.stepNode} ${lunchDone ? styles.stepDone : ''} ${
                    schoolPeriod === 'LUNCH' ? styles.stepActive : ''
                  }`}
                >
                  <span className={styles.stepEmoji} aria-hidden="true">
                    <GameArtIcon id="lunch_tray" className={styles.stepArt} />
                  </span>
                </div>,
              ];
            }

            return classNode;
          })}
          <div
            className={`${styles.stepNode} ${isPostStepsPhase ? styles.stepActive : ''}`}
            title={translate(language, 'ui.scheduleDiploma')}
          >
            <span className={styles.stepEmoji} aria-hidden="true">
              <GameArtIcon id="diploma_doc" className={styles.stepArt} />
            </span>
          </div>
        </div>
      )}

      {showStepper && steps && (
        <div className={styles.stepper} aria-label={translate(language, 'ui.scheduleDiploma')}>
          {steps.map((s, idx) => {
            const isDone = isPostStepsPhase || idx < currentStepIndex;
            const isActive =
              !isPostStepsPhase &&
              gamePhase !== 'GRADE_INTRO' &&
              idx === currentStepIndex;
            const earned =
              s.type === 'minigame' ? subjectGrades?.[s.subject] : undefined;

            return (
              <div
                key={idx}
                className={`${styles.stepNode} ${isDone ? styles.stepDone : ''} ${
                  isActive ? styles.stepActive : ''
                }`}
              >
                {s.type === 'minigame' ? (
                  earned !== undefined ? (
                    <span className={styles.stepGrade}>{earned}</span>
                  ) : (
                    <AssetIcon id={getSubjectAssetId(s.subject, grade)} size="sm" />
                  )
                ) : s.type === 'event' ? (
                  <span className={styles.stepEmoji} aria-hidden="true">
                    <GameArtIcon id="chat_icon" className={styles.stepArt} />
                  </span>
                ) : (
                  <span className={styles.stepEmoji} aria-hidden="true">
                    <GameArtIcon id="handshake_icon" className={styles.stepArt} />
                  </span>
                )}
              </div>
            );
          })}
          <div
            className={`${styles.stepNode} ${
              isPostStepsPhase ? styles.stepActive : ''
            }`}
            title={translate(language, 'ui.scheduleDiploma')}
          >
            <span className={styles.stepEmoji} aria-hidden="true">
              <GameArtIcon id="diploma_doc" className={styles.stepArt} />
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
