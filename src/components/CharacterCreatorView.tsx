import { useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import {
  ACCESSORIES,
  BACKPACK_COLORS,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  MAX_CHARACTER_NAME_LEN,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  randomizeCharacter,
  sanitizeCharacterProfile,
  SKIN_TONES,
} from '../engine/character';
import { drawTopDownCharacter } from '../engine/characterCanvas';
import { translate } from '../engine/i18n';
import type { CharacterExpression, CharacterProfile, Language } from '../engine/types';
import { CharacterAvatar } from './CharacterAvatar';
import { GameArtIcon } from './GameArt';
import styles from './CharacterCreatorView.module.css';

interface CharacterCreatorViewProps {
  initialCharacter: CharacterProfile;
  language: Language;
  onConfirm: (character: CharacterProfile) => void;
  onBack: () => void;
}

type CreatorTab = 'basics' | 'hair' | 'outfit';

const PREVIEW_MOODS: Array<{ expr: CharacterExpression }> = [
  { expr: 'happy' },
  { expr: 'smirk' },
  { expr: 'stressed' },
  { expr: 'boosted' },
];

export function CharacterCreatorView({
  initialCharacter,
  language,
  onConfirm,
  onBack,
}: CharacterCreatorViewProps) {
  const [draft, setDraft] = useState<CharacterProfile>(() =>
    sanitizeCharacterProfile(initialCharacter)
  );
  const [tab, setTab] = useState<CreatorTab>('basics');
  const [previewExpr, setPreviewExpr] = useState<CharacterExpression>('happy');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Live animated top-down hallway preview
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 76;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    let phase = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      phase += dt * 7.5;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Hallway floor tile grid
      ctx.fillStyle = '#FEF9E7';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= size; i += 22) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }

      drawTopDownCharacter(ctx, {
        x: size / 2,
        y: size / 2 + 2,
        headingRad: -Math.PI / 2 + Math.sin(phase * 0.25) * 0.18,
        radius: 17,
        walkPhase: phase,
        isMoving: true,
        character: draftRef.current,
      });

      ctx.restore();
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateField = <K extends keyof CharacterProfile>(
    key: K,
    value: CharacterProfile[K]
  ) => {
    soundFx.tap();
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className={styles.wrap}>
      <div className={`card card-rise ${styles.headerCard}`}>
        <h2 className={styles.title}>{translate(language, 'character.title')}</h2>
        <p className={styles.subtitle}>{translate(language, 'character.subtitle')}</p>
      </div>

      <div className={`card card-rise ${styles.previewCard}`} style={{ animationDelay: '35ms' }}>
        <div className={styles.portraitSide}>
          <CharacterAvatar
            character={draft}
            expression={previewExpr}
            size="xl"
            label={translate(language, 'character.portraitLabel')}
          />
          <div className={styles.portraitMeta}>
            <span className={styles.previewCaption}>
              {translate(language, 'character.portraitLabel')}
            </span>
            <div className={styles.moodRow}>
              {PREVIEW_MOODS.map((m) => (
                <button
                  key={m.expr}
                  type="button"
                  className={`${styles.moodBtn} ${
                    previewExpr === m.expr ? styles.moodBtnActive : ''
                  }`}
                  aria-label={m.expr}
                  aria-pressed={previewExpr === m.expr}
                  onClick={() => {
                    soundFx.tap();
                    setPreviewExpr(m.expr);
                  }}
                >
                  <CharacterAvatar character={draft} expression={m.expr} size="sm" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.hallwaySide}>
          <canvas
            ref={canvasRef}
            className={styles.hallwayCanvas}
            aria-label={translate(language, 'character.hallwayLabel')}
          />
          <span className={styles.previewCaption}>
            {translate(language, 'character.hallwayLabel')}
          </span>
        </div>
      </div>

      <div className={`card ${styles.nameRow}`}>
        <label className={styles.nameField}>
          <span className={styles.fieldLabel}>
            {translate(language, 'character.nameLabel')}
          </span>
          <input
            type="text"
            className={styles.nameInput}
            maxLength={MAX_CHARACTER_NAME_LEN}
            placeholder={translate(language, 'character.namePlaceholder')}
            value={draft.name}
            onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
          />
        </label>
        <button
          type="button"
          className={`btn-secondary ${styles.randomBtn}`}
          onClick={() => {
            soundFx.click();
            setDraft((prev) => randomizeCharacter(Date.now(), prev.name));
          }}
        >
          <GameArtIcon id="dice_icon" className="game-art-inline" /> {translate(language, 'character.randomize')}
        </button>
      </div>

      <div className={styles.tabRow} role="tablist">
        {(['basics', 'hair', 'outfit'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`${styles.tabBtn} ${tab === t ? styles.tabBtnActive : ''}`}
            onClick={() => {
              soundFx.tap();
              setTab(t);
            }}
          >
            {translate(language, `character.tabs.${t}`)}
          </button>
        ))}
      </div>

      <div className={`card ${styles.optionsCard}`}>
        {tab === 'basics' && (
          <>
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.skinTone')}
              </span>
              <div className={styles.swatchRow}>
                {SKIN_TONES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={translate(language, `character.skinTones.${s.id}`)}
                    aria-pressed={draft.skinTone === s.id}
                    className={`${styles.swatchBtn} ${
                      draft.skinTone === s.id ? styles.swatchBtnActive : ''
                    }`}
                    style={{ backgroundColor: s.fill }}
                    onClick={() => updateField('skinTone', s.id)}
                  />
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.eyeColor')}
              </span>
              <div className={styles.swatchRow}>
                {EYE_COLORS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    aria-label={translate(language, `character.eyeColors.${e.id}`)}
                    aria-pressed={draft.eyeColor === e.id}
                    className={`${styles.swatchBtn} ${
                      draft.eyeColor === e.id ? styles.swatchBtnActive : ''
                    }`}
                    style={{ backgroundColor: e.fill }}
                    onClick={() => updateField('eyeColor', e.id)}
                  />
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.accessory')}
              </span>
              <div className={styles.pillGrid}>
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    aria-pressed={draft.accessory === acc}
                    className={`${styles.pillBtn} ${
                      draft.accessory === acc ? styles.pillBtnActive : ''
                    }`}
                    onClick={() => updateField('accessory', acc)}
                  >
                    {translate(language, `character.accessories.${acc}`)}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'hair' && (
          <>
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.hairStyle')}
              </span>
              <div className={styles.pillGrid}>
                {HAIR_STYLES.map((hs) => (
                  <button
                    key={hs}
                    type="button"
                    aria-pressed={draft.hairStyle === hs}
                    className={`${styles.pillBtn} ${
                      draft.hairStyle === hs ? styles.pillBtnActive : ''
                    }`}
                    onClick={() => updateField('hairStyle', hs)}
                  >
                    {translate(language, `character.hairStyles.${hs}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.hairColor')}
              </span>
              <div className={styles.swatchRow}>
                {HAIR_COLORS.map((hc) => (
                  <button
                    key={hc.id}
                    type="button"
                    aria-label={translate(language, `character.hairColors.${hc.id}`)}
                    aria-pressed={draft.hairColor === hc.id}
                    className={`${styles.swatchBtn} ${
                      draft.hairColor === hc.id ? styles.swatchBtnActive : ''
                    }`}
                    style={{ backgroundColor: hc.fill }}
                    onClick={() => updateField('hairColor', hc.id)}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'outfit' && (
          <>
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.outfitStyle')}
              </span>
              <div className={styles.pillGrid}>
                {OUTFIT_STYLES.map((os) => (
                  <button
                    key={os}
                    type="button"
                    aria-pressed={draft.outfitStyle === os}
                    className={`${styles.pillBtn} ${
                      draft.outfitStyle === os ? styles.pillBtnActive : ''
                    }`}
                    onClick={() => updateField('outfitStyle', os)}
                  >
                    {translate(language, `character.outfitStyles.${os}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.outfitColor')}
              </span>
              <div className={styles.swatchRow}>
                {OUTFIT_COLORS.map((oc) => (
                  <button
                    key={oc.id}
                    type="button"
                    aria-label={translate(language, `character.outfitColors.${oc.id}`)}
                    aria-pressed={draft.outfitColor === oc.id}
                    className={`${styles.swatchBtn} ${
                      draft.outfitColor === oc.id ? styles.swatchBtnActive : ''
                    }`}
                    style={{ backgroundColor: oc.primary }}
                    onClick={() => updateField('outfitColor', oc.id)}
                  />
                ))}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                {translate(language, 'character.fields.backpackColor')}
              </span>
              <div className={styles.swatchRow}>
                {BACKPACK_COLORS.map((bc) => (
                  <button
                    key={bc.id}
                    type="button"
                    aria-label={translate(language, `character.backpackColors.${bc.id}`)}
                    aria-pressed={draft.backpackColor === bc.id}
                    className={`${styles.swatchBtn} ${
                      draft.backpackColor === bc.id ? styles.swatchBtnActive : ''
                    }`}
                    style={{ backgroundColor: bc.fill }}
                    onClick={() => updateField('backpackColor', bc.id)}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className={styles.footerRow}>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            soundFx.click();
            onBack();
          }}
        >
          {translate(language, 'ui.backToMenu')}
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onConfirm(sanitizeCharacterProfile(draft))}
        >
          {translate(language, 'character.confirmBtn')}
        </button>
      </div>
    </div>
  );
}
