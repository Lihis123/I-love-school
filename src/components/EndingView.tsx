import { useState } from 'react';
import { buildRunSummary, getEndingStoryVars } from '../engine/endingMatcher';
import { translate } from '../engine/i18n';
import type { Language, RunState } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { ConfettiBurst } from './ConfettiBurst';
import { EnvironmentStage } from './EnvironmentStage';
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

  const summary = buildRunSummary(run);
  const vars = getEndingStoryVars(summary, language);
  const title = translate(language, `endings.${endingId}.title`);
  const story = translate(language, `endings.${endingId}.story`, vars);

  const handleShare = async () => {
    const shareText = `${translate(language, 'ui.appTitle')} — ${title} (${translate(language, 'ui.gpa')}: ${vars.finalGPA})`;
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
      <EnvironmentStage environment="auditorium_ceremony" playerMood="happy" />
      <div className={`card ${styles.hero}`} style={{ position: 'relative', overflow: 'hidden' }}>
        <ConfettiBurst />
        <AssetIcon id={endingId} size="xl" />
        <span className={styles.kicker}>{translate(language, 'ui.yourCareer')}</span>
        <h2 className={styles.title}>{title}</h2>
      </div>

      <div className="card">
        <p className={styles.story}>{story}</p>
      </div>

      <button type="button" className="btn-secondary" onClick={handleShare}>
        {translate(language, 'ui.shareResult')}
      </button>
      {copied && <div className={styles.copiedNote}>{translate(language, 'ui.copiedResult')}</div>}

      <button type="button" className="btn-secondary" onClick={onOpenCollection}>
        {translate(language, 'ui.collection')}
      </button>

      <button type="button" className="btn-primary" onClick={onPlayAgain}>
        {translate(language, 'ui.playAgain')}
      </button>
    </div>
  );
}
