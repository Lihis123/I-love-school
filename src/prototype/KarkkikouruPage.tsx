import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { GameArtIcon } from '../components/GameArt';
import { Candy, MonsterFace, StarIcon, type MonsterMood } from './CandyArt';
import styles from './karkkikouru.module.css';

const GAME_MS = 30_000;
const MAX_BOX = 12;
const MAX_BELT = 12;
const HEARTBEAT_SECONDS = 5;

type Phase = 'intro' | 'playing' | 'over';
type Feedback = 'ok' | 'err' | null;

interface Task {
  a: number;
  b: number;
  op: '+' | '−';
  answer: number;
}

interface BeltCandy {
  id: number;
  variant: number;
  duration: number;
  delay: number;
}

interface Floater {
  id: number;
  text: string;
  tone: 'ok' | 'err';
}

interface Stats {
  solved: number;
  bestStreak: number;
  points: number;
  mistakes: number;
}

const EMPTY_STATS: Stats = { solved: 0, bestStreak: 0, points: 0, mistakes: 0 };

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeTask(level: number): Task {
  const maxSum = level < 3 ? 6 : level < 7 ? 8 : 10;

  if (level >= 2 && Math.random() < 0.35) {
    const answer = randInt(1, maxSum - 1);
    const b = randInt(1, Math.max(1, 9 - answer));
    return { a: answer + b, b, op: '−', answer };
  }

  const answer = randInt(2, maxSum);
  const a = randInt(1, answer - 1);
  return { a, b: answer - a, op: '+', answer };
}

function scoreStars(points: number): number {
  if (points >= 110) return 3;
  if (points >= 65) return 2;
  if (points > 0) return 1;
  return 0;
}

export function KarkkikouruPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [task, setTask] = useState<Task>(() => makeTask(0));
  const [boxCandies, setBoxCandies] = useState<number[]>([]);
  const [beltCandies, setBeltCandies] = useState<BeltCandy[]>([]);
  const [timeLeftMs, setTimeLeftMs] = useState(GAME_MS);
  const [points, setPoints] = useState(0);
  const [solved, setSolved] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [floater, setFloater] = useState<Floater | null>(null);

  const phaseRef = useRef<Phase>('intro');
  const endsAtRef = useRef(0);
  const lastSecRef = useRef(0);
  const candyIdRef = useRef(0);
  const floaterIdRef = useRef(0);
  const lockRef = useRef(false);
  const statsRef = useRef<Stats>({ ...EMPTY_STATS });
  const nextTaskTimerRef = useRef<number | null>(null);
  const floaterTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (nextTaskTimerRef.current !== null) {
      window.clearTimeout(nextTaskTimerRef.current);
      nextTaskTimerRef.current = null;
    }
    if (floaterTimerRef.current !== null) {
      window.clearTimeout(floaterTimerRef.current);
      floaterTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const showFloater = useCallback((text: string, tone: 'ok' | 'err') => {
    setFloater({ id: ++floaterIdRef.current, text, tone });
    if (floaterTimerRef.current !== null) window.clearTimeout(floaterTimerRef.current);
    floaterTimerRef.current = window.setTimeout(() => {
      setFloater(null);
      floaterTimerRef.current = null;
    }, 900);
  }, []);

  const endGame = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    phaseRef.current = 'over';
    setPhase('over');
    setFeedback(null);
    setBeltCandies([]);
    setFloater(null);
    lockRef.current = false;
    clearTimers();

    const finalPoints = statsRef.current.points;
    if (finalPoints >= 110) {
      soundFx.fanfare();
    } else if (statsRef.current.solved >= 4) {
      soundFx.lessonPass();
    } else {
      soundFx.lessonFail();
    }
  }, [clearTimers]);

  const startGame = useCallback(() => {
    clearTimers();
    phaseRef.current = 'playing';
    statsRef.current = { ...EMPTY_STATS };
    lockRef.current = false;
    lastSecRef.current = Math.ceil(GAME_MS / 1000);
    endsAtRef.current = performance.now() + GAME_MS;

    const seed: BeltCandy[] = Array.from({ length: 5 }, (_, index) => ({
      id: ++candyIdRef.current,
      variant: randInt(0, 5),
      duration: 6.6 + Math.random() * 1.6,
      delay: -(index * 1.15),
    }));

    setPhase('playing');
    setTask(makeTask(0));
    setBoxCandies([]);
    setBeltCandies(seed);
    setTimeLeftMs(GAME_MS);
    setPoints(0);
    setSolved(0);
    setStreak(0);
    setBestStreak(0);
    setMistakes(0);
    setFeedback(null);
    setFloater(null);
  }, [clearTimers]);

  // Countdown
  useEffect(() => {
    if (phase !== 'playing') return;

    const interval = window.setInterval(() => {
      const left = Math.max(0, endsAtRef.current - performance.now());
      setTimeLeftMs(left);

      const sec = Math.ceil(left / 1000);
      if (sec !== lastSecRef.current) {
        lastSecRef.current = sec;
        if (sec > 0 && sec <= HEARTBEAT_SECONDS) soundFx.heartbeat();
      }

      if (left <= 0) {
        window.clearInterval(interval);
        endGame();
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase, endGame]);

  // Candy supply on the belt
  useEffect(() => {
    if (phase !== 'playing') return;

    const interval = window.setInterval(() => {
      setBeltCandies((prev) => {
        if (prev.length >= MAX_BELT) return prev;
        return [
          ...prev,
          {
            id: ++candyIdRef.current,
            variant: randInt(0, 5),
            duration: 6.4 + Math.random() * 1.8,
            delay: 0,
          },
        ];
      });
    }, 1050);

    return () => window.clearInterval(interval);
  }, [phase]);

  const dropCandy = useCallback((id: number) => {
    setBeltCandies((prev) => prev.filter((candy) => candy.id !== id));
  }, []);

  const collectCandy = (candy: BeltCandy) => {
    if (phaseRef.current !== 'playing' || lockRef.current) return;

    if (boxCandies.length >= MAX_BOX) {
      showFloater('Laatikko täynnä!', 'err');
      return;
    }

    soundFx.note(boxCandies.length);
    setBoxCandies((prev) => [...prev, candy.variant]);
    setBeltCandies((prev) => prev.filter((item) => item.id !== candy.id));
  };

  const removeFromBox = (index: number) => {
    if (phaseRef.current !== 'playing' || lockRef.current) return;
    soundFx.tap();
    setBoxCandies((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const submitBox = () => {
    if (phaseRef.current !== 'playing' || lockRef.current) return;
    if (boxCandies.length === 0) return;

    lockRef.current = true;

    if (boxCandies.length === task.answer) {
      const gained = 10 + Math.min(streak, 5) * 2;
      const nextStreak = streak + 1;
      const nextSolved = solved + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextPoints = statsRef.current.points + gained;

      statsRef.current = {
        ...statsRef.current,
        solved: nextSolved,
        bestStreak: nextBest,
        points: nextPoints,
      };

      setPoints(nextPoints);
      setSolved(nextSolved);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setFeedback('ok');
      showFloater(`+${gained}`, 'ok');

      if (nextStreak >= 2) soundFx.streak(nextStreak);
      else soundFx.correct();

      nextTaskTimerRef.current = window.setTimeout(() => {
        nextTaskTimerRef.current = null;
        if (phaseRef.current !== 'playing') return;
        setTask(makeTask(nextSolved));
        setBoxCandies([]);
        setFeedback(null);
        lockRef.current = false;
      }, 850);
      return;
    }

    const nextMistakes = statsRef.current.mistakes + 1;
    statsRef.current = { ...statsRef.current, mistakes: nextMistakes };
    setMistakes(nextMistakes);
    setStreak(0);
    setFeedback('err');
    soundFx.wrong();
    showFloater('−2 s', 'err');

    const until = Math.max(performance.now(), endsAtRef.current - 2000);
    endsAtRef.current = until;
    setTimeLeftMs(Math.max(0, until - performance.now()));

    nextTaskTimerRef.current = window.setTimeout(() => {
      nextTaskTimerRef.current = null;
      if (phaseRef.current !== 'playing') return;
      setFeedback(null);
      lockRef.current = false;
    }, 620);
  };

  if (phase === 'intro') {
    return (
      <main className={styles.page}>
        <section className={styles.intro}>
          <div className={styles.logoCandyRow} aria-hidden="true">
            <Candy variant={0} className={styles.logoCandy} />
            <Candy variant={1} className={styles.logoCandyTall} />
            <Candy variant={3} className={styles.logoCandy} />
          </div>

          <h1 className={styles.title}>Karkkikouru</h1>
          <p className={styles.subtitle}>
            Laske lasku ja syötä karkkihirviölle täsmälleen oikea määrä karkkeja.
          </p>

          <div className={styles.introMonster}>
            <div className={styles.introFace}>
              <MonsterFace mood="idle" />
            </div>
            <div className={styles.introBelly} aria-hidden="true">
              <Candy variant={2} className={styles.introBellyCandy} />
              <Candy variant={4} className={styles.introBellyCandy} />
              <Candy variant={5} className={styles.introBellyCandy} />
            </div>
          </div>

          <ol className={styles.steps}>
            <li>
              <span className={styles.stepNum}>1</span>
              <span>Katso lasku taulusta.</span>
            </li>
            <li>
              <span className={styles.stepNum}>2</span>
              <span>Napauta hihnalta karkkeja laatikkoon.</span>
            </li>
            <li>
              <span className={styles.stepNum}>3</span>
              <span>Paina ANNA KARKIT. Väärä määrä kostaa 2 sekuntia.</span>
            </li>
          </ol>

          <button type="button" className={styles.primaryBtn} onClick={startGame}>
            ALOITA PELI
          </button>

          <p className={styles.metaLine}>1. luokka · Matematiikka · 30 sekuntia</p>
        </section>
      </main>
    );
  }

  if (phase === 'over') {
    const stars = scoreStars(points);
    const mood: MonsterMood = stars >= 2 ? 'happy' : stars === 0 ? 'sad' : 'idle';
    const message =
      stars === 3
        ? 'Karkkihirmu on ikionnellinen!'
        : stars === 2
          ? 'Hieno karkkisaldo!'
          : stars === 1
            ? 'Hyvä alku – harjoitus tekee mestarin.'
            : 'Hihna jäi tyhjäksi. Yritä uudestaan!';

    return (
      <main className={styles.page}>
        <section className={styles.result}>
          <div className={styles.resultMonster}>
            <MonsterFace mood={mood} />
          </div>
          <p className={styles.resultKicker}>Aika loppui!</p>
          <h1 className={styles.resultTitle}>{points} pistettä</h1>
          <p className={styles.subtitle}>{message}</p>

          <div className={styles.starRow} aria-label={`${stars} tähteä kolmesta`}>
            {[0, 1, 2].map((index) => (
              <span key={index} className={styles.star}>
                <StarIcon filled={index < stars} />
              </span>
            ))}
          </div>

          <dl className={styles.statGrid}>
            <div className={styles.statCard}>
              <dt>Ratkaistut</dt>
              <dd>{solved}</dd>
            </div>
            <div className={styles.statCard}>
              <dt>Paras putki</dt>
              <dd>{bestStreak}</dd>
            </div>
            <div className={styles.statCard}>
              <dt>Virheet</dt>
              <dd>{mistakes}</dd>
            </div>
          </dl>

          <button type="button" className={styles.primaryBtn} onClick={startGame}>
            PELAA UUDELLEEN
          </button>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              phaseRef.current = 'intro';
              setPhase('intro');
            }}
          >
            Takaisin ohjeisiin
          </button>
        </section>
      </main>
    );
  }

  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const urgent = secondsLeft <= 8;
  const progress = Math.max(0, Math.min(100, (timeLeftMs / GAME_MS) * 100));
  const hint =
    feedback === 'ok'
      ? 'Täsmälleen oikein!'
      : feedback === 'err'
        ? 'Ei täsmää – poista tai lisää karkkeja.'
        : 'Kerää täsmälleen laskun vastaus.';

  return (
    <main className={styles.page}>
      <header className={styles.hud}>
        <span className={`${styles.pill} ${styles.timerPill} ${urgent ? styles.timerUrgent : ''}`}>
          <GameArtIcon id="item_stopwatch" className="game-art-inline" /> {secondsLeft}s
        </span>
        <span className={styles.pill}>
          <StarIcon filled /> {points}
        </span>
        {streak >= 2 && (
          <span className={`${styles.pill} ${styles.streakPill}`}>
            <GameArtIcon id="flame" className="game-art-inline" /> x{streak}
          </span>
        )}
        <span className={styles.hudSpacer} />
        <span className={styles.solvedPill}>Ratkaistu {solved}</span>
      </header>

      <div className={styles.timerTrack} aria-hidden="true">
        <div
          className={`${styles.timerFill} ${urgent ? styles.timerFillUrgent : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <section className={styles.taskCard} aria-live="polite">
        <p className={styles.taskLabel}>Karkkitilaus</p>
        <p className={styles.taskExpr}>
          {task.a} {task.op} {task.b} = <span className={styles.taskQuestion}>?</span>
        </p>
        <p className={styles.taskHint}>Montako karkkia laatikkoon?</p>
      </section>

      <div className={styles.stage}>
        {floater && (
          <span
            key={floater.id}
            className={`${styles.floater} ${floater.tone === 'ok' ? styles.floaterOk : styles.floaterErr}`}
            aria-hidden="true"
          >
            {floater.text}
          </span>
        )}

        <div
          className={`${styles.box} ${feedback === 'ok' ? styles.boxHappy : ''} ${
            feedback === 'err' ? styles.boxSad : ''
          }`}
        >
          <div className={styles.faceWrap}>
            <MonsterFace mood={feedback === 'ok' ? 'happy' : feedback === 'err' ? 'sad' : 'idle'} />
          </div>

          <div className={styles.belly} aria-label="Laatikossa olevat karkit">
            {boxCandies.length === 0 ? (
              <span className={styles.bellyEmpty}>Laatikko on tyhjä</span>
            ) : (
              boxCandies.map((variant, index) => (
                <button
                  key={`${variant}-${index}`}
                  type="button"
                  className={styles.boxCandy}
                  onClick={() => removeFromBox(index)}
                  aria-label={`Poista karkki laatikosta, ${index + 1}. karkki`}
                >
                  <Candy variant={variant} className={styles.boxCandyArt} />
                </button>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          className={styles.primaryBtn}
          onClick={submitBox}
          disabled={boxCandies.length === 0}
        >
          ANNA KARKIT
        </button>

        <p
          className={`${styles.hintLine} ${feedback === 'ok' ? styles.hintOk : ''} ${
            feedback === 'err' ? styles.hintErr : ''
          }`}
          aria-live="polite"
        >
          {hint}
        </p>
      </div>

      <div className={styles.beltWrap}>
        <div className={styles.beltMeta}>
          <span>Hihna pyörii</span>
          <span>Napauta karkkia</span>
        </div>
        <div className={styles.belt}>
          {beltCandies.map((candy) => (
            <button
              key={candy.id}
              type="button"
              className={styles.candyBtn}
              style={{ animationDuration: `${candy.duration}s`, animationDelay: `${candy.delay}s` }}
              onClick={() => collectCandy(candy)}
              onAnimationEnd={() => dropCandy(candy.id)}
              aria-label="Karkki hihnalla. Napauta kerätäksesi sen laatikkoon."
            >
              <Candy variant={candy.variant} className={styles.candyArt} />
            </button>
          ))}
          <div className={styles.beltSurface} aria-hidden="true">
            <div className={styles.beltStripes} />
          </div>
          <div className={styles.beltRollers} aria-hidden="true">
            <span className={styles.roller} />
            <span className={styles.roller} />
            <span className={styles.roller} />
          </div>
        </div>
      </div>
    </main>
  );
}
