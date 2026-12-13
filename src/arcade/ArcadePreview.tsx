import { useMemo, useState } from 'react';
import { MiniGameHost } from '../minigames/MiniGameHost';
import type { MiniGameModifiers } from '../minigames/types';
import type { GradeLevel, SubjectId } from '../engine/types';
import styles from './ArcadePreview.module.css';

interface PreviewEntry {
  subject: SubjectId;
  label: string;
  minGrade: GradeLevel;
  maxGrade: GradeLevel;
}

const ENTRIES: PreviewEntry[] = [
  { subject: 'math_early', label: 'Math', minGrade: 1, maxGrade: 3 },
  { subject: 'language_early', label: 'Language', minGrade: 1, maxGrade: 3 },
  { subject: 'memory_early', label: 'Color Lab', minGrade: 1, maxGrade: 3 },
  { subject: 'pe_mid', label: 'PE', minGrade: 4, maxGrade: 6 },
  { subject: 'english_mid', label: 'English', minGrade: 4, maxGrade: 6 },
  { subject: 'crafts_mid', label: 'Crafts', minGrade: 4, maxGrade: 6 },
  { subject: 'bio_music_late', label: 'Bio & Music', minGrade: 7, maxGrade: 9 },
  { subject: 'algebra_late', label: 'Algebra', minGrade: 7, maxGrade: 9 },
  { subject: 'it_late', label: 'IT', minGrade: 7, maxGrade: 9 },
];

const BASE_MODS: MiniGameModifiers = {
  timeMultiplier: 1,
  zoneMultiplier: 1,
  mistakeShields: 0,
  scoreBonus: 0,
  sugarCrashActive: false,
};

function readParams(): { subject: SubjectId; grade: GradeLevel } {
  if (typeof window === 'undefined') return { subject: 'math_early', grade: 1 };
  const params = new URLSearchParams(window.location.search);
  const subject = params.get('subject') as SubjectId | null;
  const grade = Number(params.get('grade'));
  const entry = ENTRIES.find((e) => e.subject === subject);
  return {
    subject: entry ? entry.subject : 'math_early',
    grade: (entry && grade >= entry.minGrade && grade <= entry.maxGrade
      ? grade
      : entry?.minGrade ?? 1) as GradeLevel,
  };
}

export function ArcadePreview() {
  const initial = useMemo(readParams, []);
  const [subject, setSubject] = useState<SubjectId>(initial.subject);
  const [grade, setGrade] = useState<GradeLevel>(initial.grade);
  const [runKey, setRunKey] = useState(0);
  const [lastScore, setLastScore] = useState<number | null>(null);

  const entry = ENTRIES.find((e) => e.subject === subject) ?? ENTRIES[0];
  const grades = Array.from(
    { length: entry.maxGrade - entry.minGrade + 1 },
    (_, i) => (entry.minGrade + i) as GradeLevel
  );

  const selectSubject = (next: PreviewEntry) => {
    setSubject(next.subject);
    setGrade(next.minGrade);
    setLastScore(null);
    setRunKey((k) => k + 1);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('subject', next.subject);
      url.searchParams.set('grade', String(next.minGrade));
      window.history.replaceState(null, '', url);
    }
  };

  const selectGrade = (next: GradeLevel) => {
    setGrade(next);
    setLastScore(null);
    setRunKey((k) => k + 1);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('grade', String(next));
      window.history.replaceState(null, '', url);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.brand}>ARCADE QA</div>
        <div className={styles.subjectRow}>
          {ENTRIES.map((item) => (
            <button
              key={item.subject}
              type="button"
              className={`${styles.subjectBtn} ${item.subject === subject ? styles.active : ''}`}
              onClick={() => selectSubject(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={styles.gradeRow}>
          {grades.map((g) => (
            <button
              key={g}
              type="button"
              className={`${styles.gradeBtn} ${g === grade ? styles.active : ''}`}
              onClick={() => selectGrade(g)}
            >
              G{g}
            </button>
          ))}
          <button
            type="button"
            className={styles.restartBtn}
            onClick={() => {
              setLastScore(null);
              setRunKey((k) => k + 1);
            }}
          >
            Restart
          </button>
          {lastScore !== null && <span className={styles.score}>Score {lastScore}</span>}
        </div>
      </div>

      <div className={styles.stage}>
        <MiniGameHost
          key={`${subject}-${grade}-${runKey}`}
          subject={subject}
          grade={grade}
          language="en"
          modifiers={BASE_MODS}
          cheatSheetsOwned={0}
          cheatSuccessCount={0}
          caughtCheatingThisLesson={false}
          onUseCheatSheet={() => {}}
          onComplete={(score) => setLastScore(score)}
        />
      </div>
    </div>
  );
}
