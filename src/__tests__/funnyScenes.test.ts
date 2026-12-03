import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FunnyScene, type FunnySceneId } from '../components/FunnyScene';
import { ReactionBanner } from '../components/ReactionBanner';
import { WilmaToast } from '../components/WilmaToast';

afterEach(() => {
  cleanup();
});

describe('FunnyScene & ReactionBanner graphics', () => {
  const ALL_SCENES: FunnySceneId[] = [
    'teacher_angry',
    'prank_success',
    'busted',
    'sneaky_peek',
    'teacher_patrol_watching',
    'teacher_patrol_writing',
    'grade_ace',
    'grade_fail',
    'sugar_rush',
    'sugar_crash',
  ];

  it('renders an inline SVG illustration for every FunnySceneId', () => {
    for (const scene of ALL_SCENES) {
      const { container, unmount } = render(
        createElement(FunnyScene, { scene, size: 'md', label: `scene-${scene}` })
      );
      const img = screen.getByRole('img', { name: `scene-${scene}` });
      expect(img).toBeTruthy();
      expect(container.querySelector('svg')).toBeTruthy();
      unmount();
    }
  });

  it('renders ReactionBanner with compact sm scene, title, subtitle, deltas, and dismiss callback', () => {
    const onDismiss = vi.fn();
    const { container } = render(
      createElement(ReactionBanner, {
        scene: 'prank_success',
        title: 'Prank Succeeded!',
        subtitle: 'Class loved it — the teacher is fuming!',
        tone: 'pos',
        deltas: [
          { label: 'Class +15', positive: true },
          { label: 'Teacher -12', positive: false },
        ],
        onDismiss,
      })
    );

    expect(screen.getByText('Prank Succeeded!')).toBeTruthy();
    expect(screen.getByText('Class loved it — the teacher is fuming!')).toBeTruthy();
    expect(screen.getByText('Class +15')).toBeTruthy();
    expect(screen.getByText('Teacher -12')).toBeTruthy();

    const sceneEl = container.querySelector('span[aria-hidden="true"]');
    expect(sceneEl?.className).toContain('sm');

    fireEvent.click(screen.getByRole('status'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders WilmaToast with the animated angry teacher SVG', () => {
    const { container } = render(
      createElement(WilmaToast, {
        title: 'Wilma Alert',
        message: 'Student caught cheating during class.',
      })
    );
    expect(screen.getByText('Wilma Alert')).toBeTruthy();
    expect(container.querySelector('svg')).toBeTruthy();
  });
});
