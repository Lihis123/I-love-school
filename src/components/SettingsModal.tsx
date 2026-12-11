import { useState } from 'react';
import { getAvailableLocales, translate } from '../engine/i18n';
import { APP_VERSION, forceAppUpdate } from '../engine/pwaUpdate';
import type { Language } from '../engine/types';
import { GameArtIcon } from './GameArt';
import styles from './SettingsModal.module.css';

interface SettingsModalProps {
  language: Language;
  soundEnabled: boolean;
  hasActiveRun: boolean;
  exiting?: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleSound: () => void;
  onOpenPatchNotes?: () => void;
  onResetRun: () => void;
  onExportSave?: () => string;
  onImportSave?: (code: string) => boolean;
  onClearAllData?: () => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  soundEnabled,
  hasActiveRun,
  exiting = false,
  onChangeLanguage,
  onToggleSound,
  onOpenPatchNotes,
  onResetRun,
  onExportSave,
  onImportSave,
  onClearAllData,
  onClose,
}: SettingsModalProps) {
  const availableLocales = getAvailableLocales();
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const handleCopyExport = async () => {
    if (!onExportSave) return;
    const code = onExportSave();
    try {
      await navigator.clipboard.writeText(code);
      setStatusMsg(translate(language, 'ui.saveCopied'));
    } catch {
      setImportText(code);
      setStatusMsg(translate(language, 'ui.saveExportFallback'));
    }
  };

  const handleImport = () => {
    if (!onImportSave || !importText.trim()) return;
    const ok = onImportSave(importText);
    setStatusMsg(
      translate(language, ok ? 'ui.saveImported' : 'ui.saveImportInvalid')
    );
    if (ok) setImportText('');
  };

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

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {onOpenPatchNotes && (
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1 }}
              onClick={onOpenPatchNotes}
            >
              <GameArtIcon id="diploma_doc" className="game-art-inline" /> {translate(language, 'ui.patchNotesBtn', { version: APP_VERSION })}
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            style={{ flex: 1 }}
            disabled={updating}
            onClick={handleForceUpdate}
          >
            <GameArtIcon id="refresh_icon" className="game-art-inline" />{' '}
            {updating
              ? translate(language, 'ui.forceUpdateChecking')
              : translate(language, 'ui.forceUpdateBtn')}
          </button>
        </div>

        <div
          style={{
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            padding: '8px 10px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
          }}
        >
          <GameArtIcon id="save_icon" className="game-art-inline" /> {translate(language, 'ui.deviceSaveNote')}
        </div>

        {onExportSave && onImportSave && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={handleCopyExport}>
              {translate(language, 'ui.exportSaveBtn')}
            </button>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={translate(language, 'ui.importSavePlaceholder')}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: '0.82rem',
                }}
              />
              <button type="button" className="btn-secondary" onClick={handleImport}>
                {translate(language, 'ui.importSaveBtn')}
              </button>
            </div>
            {statusMsg && (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {statusMsg}
              </span>
            )}
          </div>
        )}

        {hasActiveRun && (
          <button type="button" className="btn-danger" onClick={onResetRun}>
            {translate(language, 'ui.resetCurrentRun')}
          </button>
        )}

        {onClearAllData && (
          <button
            type="button"
            className="btn-ghost"
            style={{ color: 'var(--accent-danger)', fontSize: '0.82rem' }}
            onClick={onClearAllData}
          >
            {translate(language, 'ui.clearAllDeviceData')}
          </button>
        )}

        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          {translate(language, 'ui.versionLabel', { version: APP_VERSION })}
        </div>
      </div>
    </div>
  );
}
