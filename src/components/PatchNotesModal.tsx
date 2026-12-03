import { useState } from 'react';
import { translate } from '../engine/i18n';
import { APP_VERSION, forceAppUpdate, PATCH_NOTES } from '../engine/pwaUpdate';
import type { Language } from '../engine/types';
import styles from './PatchNotesModal.module.css';

interface PatchNotesModalProps {
  language: Language;
  exiting?: boolean;
  onClose: () => void;
}

export function PatchNotesModal({
  language,
  exiting = false,
  onClose,
}: PatchNotesModalProps) {
  const [updating, setUpdating] = useState(false);

  const handleForceUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    await forceAppUpdate();
  };

  return (
    <div
      className={`${styles.backdrop} ${exiting ? 'modal-backdrop-exit' : 'modal-backdrop-enter'}`}
      role="dialog"
      aria-modal="true"
    >
      <div className={`card ${styles.modal} ${exiting ? 'modal-card-exit' : 'modal-card-enter'}`}>
        <div className={styles.header}>
          <h2>
            {translate(language, 'ui.patchNotesTitle')} (v{APP_VERSION})
          </h2>
          <button type="button" className="btn-ghost" onClick={onClose}>
            {translate(language, 'ui.close')}
          </button>
        </div>

        <div className={styles.list}>
          {PATCH_NOTES.map((entry, idx) => {
            const loc = language === 'fi' ? entry.fi : entry.en;
            return (
              <div
                key={entry.version}
                className={`${styles.entry} card-rise`}
                style={{ animationDelay: `${Math.min(idx, 5) * 45}ms` }}
              >
                <div className={styles.entryTop}>
                  <span className={styles.versionBadge}>v{entry.version}</span>
                  <span className={styles.date}>{entry.date}</span>
                </div>
                <h3 className={styles.entryTitle}>{loc.title}</h3>
                <ul className={styles.items}>
                  {loc.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className="btn-primary"
            disabled={updating}
            onClick={handleForceUpdate}
          >
            {updating
              ? translate(language, 'ui.forceUpdateChecking')
              : translate(language, 'ui.forceUpdateBtn')}
          </button>
          <p className={styles.hint}>{translate(language, 'ui.forceUpdateHint')}</p>
        </div>
      </div>
    </div>
  );
}
