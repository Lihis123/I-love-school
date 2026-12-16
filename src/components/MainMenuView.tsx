import { useState } from 'react';
import { ALL_ENDINGS } from '../engine/endingMatcher';
import { translate } from '../engine/i18n';
import { APP_VERSION } from '../engine/pwaUpdate';
import type { CharacterProfile, Language } from '../engine/types';
import menuHeroUrl from '../assets/hero/menu_school.jpg';
import { AssetIcon } from './AssetIcon';
import { GameArtIcon } from './GameArt';
import styles from './MainMenuView.module.css';

interface MainMenuViewProps {
  language: Language;
  hasSavedRun: boolean;
  savedGrade?: number;
  character?: CharacterProfile;
  unlockedCount: number;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenCollection: () => void;
  onOpenSettings: () => void;
  onOpenPatchNotes?: () => void;
}

export function MainMenuView({
  language,
  hasSavedRun,
  savedGrade,
  unlockedCount,
  onStartNew,
  onContinue,
  onOpenCollection,
  onOpenSettings,
  onOpenPatchNotes,
}: MainMenuViewProps) {
  const [confirmingNew, setConfirmingNew] = useState(false);

  const handleNewClick = () => {
    if (hasSavedRun) {
      setConfirmingNew(true);
    } else {
      onStartNew();
    }
  };

  return (
    <div className={styles.menu}>
      <div className={`card card-rise ${styles.hero}`}>
        <div className={styles.heroMedia}>
          <img className={styles.heroImg} src={menuHeroUrl} alt="" draggable={false} />
          <span className={styles.heroShine} aria-hidden="true" />
          <GameArtIcon id="mascot_owl" className={styles.heroOwl} />
          <GameArtIcon id="mascot_star" className={styles.heroStar} />
          <GameArtIcon id="fx_sparkle" className={`${styles.heroSparkle} ${styles.heroSparkleA}`} />
          <GameArtIcon id="fx_sparkle" className={`${styles.heroSparkle} ${styles.heroSparkleB}`} />
        </div>
        <h1 className={styles.title}>{translate(language, 'ui.appTitle')}</h1>
        <p className={styles.subtitle}>{translate(language, 'ui.appSubtitle')}</p>
      </div>

      {confirmingNew ? (
        <div key="confirm" className={`card pop-in ${styles.confirmBox}`}>
          <p className={styles.confirmText}>{translate(language, 'ui.confirmReset')}</p>
          <div className={styles.btnRow}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setConfirmingNew(false)}
            >
              {translate(language, 'ui.cancel')}
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                setConfirmingNew(false);
                onStartNew();
              }}
            >
              {translate(language, 'ui.yesReset')}
            </button>
          </div>
        </div>
      ) : (
        <div key="actions" className={`${styles.btnStack} screen-enter`}>
          {hasSavedRun && savedGrade !== undefined && (
            <button type="button" className="btn-primary" onClick={onContinue}>
              {translate(language, 'ui.continueGame', { grade: savedGrade })}
            </button>
          )}

          <button
            type="button"
            className={hasSavedRun ? 'btn-secondary' : 'btn-primary'}
            onClick={handleNewClick}
          >
            {translate(language, 'ui.startNewGame')}
          </button>

          <div className={styles.btnRow}>
            <button type="button" className="btn-secondary" onClick={onOpenCollection}>
              <span className={styles.btnInner}>
                <AssetIcon id="trophy" size="sm" />
                <span>
                  {translate(language, 'ui.collectionProgress', {
                    unlocked: unlockedCount,
                    total: ALL_ENDINGS.length,
                  })}
                </span>
              </span>
            </button>

            <button type="button" className="btn-secondary" onClick={onOpenSettings}>
              <span className={styles.btnInner}>
                <AssetIcon id="ui_settings" size="sm" />
                <span>{translate(language, 'ui.settings')}</span>
              </span>
            </button>
          </div>

          {onOpenPatchNotes && (
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: '0.85rem' }}
              onClick={onOpenPatchNotes}
            >
              <GameArtIcon id="diploma_doc" className="game-art-inline" /> {translate(language, 'ui.patchNotesBtn', { version: APP_VERSION })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
