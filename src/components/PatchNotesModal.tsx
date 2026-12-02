import { useState } from 'react';
import { translate } from '../engine/i18n';
import { APP_VERSION, forceAppUpdate, PATCH_NOTES } from '../engine/pwaUpdate';
import type { Language } from '../engine/types';
import styles from './PatchNotesModal.module.css';

interface PatchNotesModalProps {
  language: Language;
  onClose: () => void;
}

export function PatchNotesModal({ language, onClose }: PatchNotesModalProps) {
  const [updating, setUpdating] = useState(false);

  const handleForceUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    await forceAppUpdate();
  };

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <div className={`card pop-in ${styles.modal}`}>
        <div className={styles.header}>
          <h2>
            {translate(language, 'ui.patchNotesTitle')} (v{APP_VERSION})
          </h2>
          <button type="button" className="btn-ghost" onClick={onClose}>
            {translate(language, 'ui.close')}
          </button>
        </div>

        <div className={styles.list}>
          {PATCH_NOTES.map((entry) => {
            const loc = language === 'fi' ? entry.fi : entry.en;
            return (
              <div key={entry.version} className={styles.entry}>
                <div className={styles.entryTop}>
                  <span className={styles.versionBadge}>v{entry.version}</span>
                  <span className={styles.date}>{entry.date}</span>
                </div>
                <h3 className={styles.entryTitle}>{loc.title}</h3>
                <ul className={styles.items}>
                  {loc.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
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
