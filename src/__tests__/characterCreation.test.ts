import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { CharacterCreatorView } from '../components/CharacterCreatorView';
import { EnvironmentStage } from '../components/EnvironmentStage';
import { FunnyScene } from '../components/FunnyScene';
import {
  DEFAULT_CHARACTER,
  MAX_CHARACTER_NAME_LEN,
  randomizeCharacter,
  resolveCharacterVisuals,
  sanitizeCharacterProfile,
} from '../engine/character';
import { drawTopDownCharacter } from '../engine/characterCanvas';
import { createNewRun } from '../engine/gameState';
import { parseRunState } from '../engine/storage';
import type { CharacterProfile } from '../engine/types';

afterEach(() => {
  cleanup();
});

describe('Character creation & dynamic rendering', () => {
  it('sanitizes untrusted profiles, caps name length, and falls back to defaults for invalid enums', () => {
    const clean = sanitizeCharacterProfile({
      name: '  Aino\u0007SuperLongStudentName  ',
      skinTone: 'invalid_skin',
      hairStyle: 'ponytail',
      hairColor: 'pink',
      eyeColor: 'green',
      outfitStyle: 'jacket',
      outfitColor: 'teal',
      accessory: 'round_glasses',
      backpackColor: 'mint',
    });

    expect(clean.name).toBe('AinoSuperLongStude'.slice(0, MAX_CHARACTER_NAME_LEN));
    expect(clean.skinTone).toBe(DEFAULT_CHARACTER.skinTone);
    expect(clean.hairStyle).toBe('ponytail');
    expect(clean.hairColor).toBe('pink');
    expect(clean.eyeColor).toBe('green');
    expect(clean.outfitStyle).toBe('jacket');
    expect(clean.outfitColor).toBe('teal');
    expect(clean.accessory).toBe('round_glasses');
    expect(clean.backpackColor).toBe('mint');

    expect(sanitizeCharacterProfile(null)).toEqual(DEFAULT_CHARACTER);
  });

  it('generates deterministic randomized profiles and preserves backwards-compatible RunState loading', () => {
    const a = randomizeCharacter(12345, 'Matti');
    const b = randomizeCharacter(12345, 'Matti');
    expect(a).toEqual(b);
    expect(a.name).toBe('Matti');

    // Simulate legacy v3 saved run JSON without `character`
    const baseRun = createNewRun(42);
    const { character: _omitted, ...legacyShape } = baseRun;
    const loaded = parseRunState(JSON.stringify(legacyShape));
    expect(loaded).not.toBeNull();
    expect(loaded?.character).toEqual(DEFAULT_CHARACTER);
  });

  it('lets the player customize name, hair, outfit, and randomize in CharacterCreatorView', () => {
    const onConfirm = vi.fn();
    const onBack = vi.fn();

    render(
      createElement(CharacterCreatorView, {
        initialCharacter: DEFAULT_CHARACTER,
        language: 'en',
        onConfirm,
        onBack,
      })
    );

    const nameInput = screen.getByPlaceholderText('Enter name (optional)...');
    fireEvent.change(nameInput, { target: { value: 'Kalle' } });

    // Switch to Hair tab and pick Spiky + Pink
    fireEvent.click(screen.getByRole('tab', { name: 'Hair' }));
    fireEvent.click(screen.getByRole('button', { name: 'Spiky' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pink' }));

    // Switch to Style tab and pick Jacket + Red + Navy backpack
    fireEvent.click(screen.getByRole('tab', { name: 'Style' }));
    fireEvent.click(screen.getByRole('button', { name: 'Jacket' }));
    fireEvent.click(screen.getByRole('button', { name: 'Red' }));
    fireEvent.click(screen.getByRole('button', { name: 'Navy' }));

    // Switch back to Face tab and pick Glasses
    fireEvent.click(screen.getByRole('tab', { name: 'Face' }));
    fireEvent.click(screen.getByRole('button', { name: 'Glasses' }));

    fireEvent.click(screen.getByRole('button', { name: 'Start Grade 1' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Kalle',
        hairStyle: 'spiky',
        hairColor: 'pink',
        outfitStyle: 'jacket',
        outfitColor: 'red',
        backpackColor: 'navy',
        accessory: 'glasses',
      })
    );
  });

  it('propagates custom character colors into CharacterAvatar, FunnyScene, EnvironmentStage confrontations, and top-down Canvas2D', () => {
    const custom: CharacterProfile = {
      name: 'Siiri',
      skinTone: 'brown',
      hairStyle: 'curly',
      hairColor: 'blue',
      eyeColor: 'violet',
      outfitStyle: 'sweater',
      outfitColor: 'purple',
      accessory: 'cap',
      backpackColor: 'crimson',
    };
    const visuals = resolveCharacterVisuals(custom);

    const { container: avatarContainer, unmount: unmountAvatar } = render(
      createElement(CharacterAvatar, { character: custom, size: 'lg', label: 'Siiri avatar' })
    );
    const avatarGroup = avatarContainer.querySelector('[data-character-outfit]');
    expect(avatarGroup?.getAttribute('data-character-outfit')).toBe(visuals.outfit.primary);
    expect(avatarGroup?.getAttribute('data-character-hair')).toBe(visuals.hair.fill);
    expect(avatarGroup?.getAttribute('data-character-skin')).toBe(visuals.skin.fill);
    unmountAvatar();

    const { container: sceneContainer, unmount: unmountScene } = render(
      createElement(FunnyScene, { scene: 'busted', character: custom, label: 'busted-custom' })
    );
    const sceneGroup = sceneContainer.querySelector('[data-character-outfit]');
    expect(sceneGroup?.getAttribute('data-character-outfit')).toBe(visuals.outfit.primary);
    unmountScene();

    const { container: stageContainer, unmount: unmountStage } = render(
      createElement(EnvironmentStage, {
        environment: 'hallway_lockers',
        character: custom,
        confrontation: { npc: 'teacher', mood: 'angry' },
        label: 'hallway-confrontation',
      })
    );
    expect(stageContainer.querySelector('[data-character-outfit]')?.getAttribute('data-character-outfit')).toBe(
      visuals.outfit.primary
    );
    expect(stageContainer.querySelector('[data-confrontation-npc]')?.getAttribute('data-confrontation-npc')).toBe(
      'teacher'
    );
    unmountStage();

    // Verify top-down Canvas2D renderer uses custom outfit, hair, skin, and backpack colors
    const fillStyles: string[] = [];
    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      roundRect: vi.fn(),
      quadraticCurveTo: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      set fillStyle(val: string) {
        fillStyles.push(val);
      },
      get fillStyle() {
        return fillStyles[fillStyles.length - 1] ?? '';
      },
      strokeStyle: '',
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D;

    drawTopDownCharacter(mockCtx, {
      x: 50,
      y: 50,
      headingRad: 0,
      radius: 10,
      walkPhase: 1.2,
      isMoving: true,
      character: custom,
    });

    expect(fillStyles).toContain(visuals.outfit.primary);
    expect(fillStyles).toContain(visuals.hair.fill);
    expect(fillStyles).toContain(visuals.skin.fill);
    expect(fillStyles).toContain(visuals.backpack.fill);
  });
});
