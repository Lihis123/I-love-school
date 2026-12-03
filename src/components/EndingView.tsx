import { useState } from 'react';
import { buildRunSummary, getEndingStoryVars } from '../engine/endingMatcher';
import { translate } from '../engine/i18n';
import type { Language, RunState } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { ConfettiBurst } from './ConfettiBurst';
import { usePresence } from './ViewTransition';
import styles from './EndingView.module.css';

interface EndingViewProps {
  run: RunState;
  endingId: string;
  language: Language;
  onPlayAgain: () => void;
  onOpenCollection: () => void;
}

export function EndingView({
  run,
  endingId,
  language,
  onPlayAgain,
  onOpenCollection,
}: EndingViewProps) {
  const [copied, setCopied] = useState(false);
  const copiedPresence = usePresence(copied, 200);

  const summary = buildRunSummary(run);
  const vars = getEndingStoryVars(summary, language);
  const title = translate(language, `endings.${endingId}.title`);
  const story = translate(language, `endings.${endingId}.story`, vars);

  const handleShare = async () => {
    const prefix = run.character.name ? `${run.character.name} — ` : '';
    const shareText = `${translate(language, 'ui.appTitle')} — ${prefix}${title} (${translate(language, 'ui.gpa')}: ${vars.finalGPA})`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={`card pop-in ${styles.hero}`} style={{ position: 'relative', overflow: 'hidden' }}>
        <ConfettiBurst />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <CharacterAvatar character={run.character} expression="happy" size="md" />
          <AssetIcon id={endingId} size="lg" />
        </div>
        <span className={styles.kicker}>
          {run.character.name
            ? `${run.character.name} · ${translate(language, 'ui.yourCareer')}`
            : translate(language, 'ui.yourCareer')}
        </span>
        <h2 className={styles.title}>{title}</h2>
      </div>

      <div className="card card-rise" style={{ animationDelay: '90ms' }}>
        <p className={styles.story}>{story}</p>
      </div>

      <div className={`${styles.actionRow} card-rise`} style={{ animationDelay: '150ms' }}>
        <button type="button" className="btn-secondary" onClick={handleShare}>
          {translate(language, 'ui.shareResult')}
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenCollection}>
          {translate(language, 'ui.collection')}
        </button>
      </div>
      {copiedPresence.shouldRender && (
        <div
          className={`${styles.copiedNote} ${
            copiedPresence.stage === 'exit' ? 'pop-out' : 'pop-in'
          }`}
        >
          {translate(language, 'ui.copiedResult')}
        </div>
      )}

      <button
        type="button"
        className="btn-primary card-rise"
        style={{ animationDelay: '200ms' }}
        onClick={onPlayAgain}
      >
        {translate(language, 'ui.playAgain')}
      </button>
    </div>
  );
}
