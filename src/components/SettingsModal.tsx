import { getAvailableLocales, translate } from '../engine/i18n';
import type { Language } from '../engine/types';
import styles from './SettingsModal.module.css';

interface SettingsModalProps {
  language: Language;
  soundEnabled: boolean;
  hasActiveRun: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleSound: () => void;
  onResetRun: () => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  soundEnabled,
  hasActiveRun,
  onChangeLanguage,
  onToggleSound,
  onResetRun,
  onClose,
}: SettingsModalProps) {
  const availableLocales = getAvailableLocales();

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <div className={`card ${styles.modal}`}>
        <div className={styles.header}>
          <h2>{translate(language, 'ui.settings')}</h2>
          <button type="button" className="btn-ghost" onClick={onClose}>
            {translate(language, 'ui.close')}
          </button>
        </div>

        <div className={styles.row}>
          <span className={styles.rowLabel}>{translate(language, 'ui.languageLabel')}</span>
          <div className={styles.seg} style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {availableLocales.map((loc) => (
              <button
                key={loc.code}
                type="button"
                className={`${styles.segBtn} ${language === loc.code ? styles.segActive : ''}`}
                onClick={() => onChangeLanguage(loc.code)}
              >
                {loc.name}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.row}>
          <span className={styles.rowLabel}>{translate(language, 'ui.soundLabel')}</span>
          <button
            type="button"
            className={`${styles.segBtn} ${soundEnabled ? styles.segActive : ''}`}
            onClick={onToggleSound}
          >
            {soundEnabled ? translate(language, 'ui.on') : translate(language, 'ui.off')}
          </button>
        </div>

        {hasActiveRun && (
          <button type="button" className="btn-danger" onClick={onResetRun}>
            {translate(language, 'ui.resetCurrentRun')}
          </button>
        )}
      </div>
    </div>
  );
}
