import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { EnvironmentStage } from '../components/EnvironmentStage';
import eventsData from '../data/events.json';
import subjectsData from '../data/subjects.json';
import {
  ALL_ENVIRONMENT_IDS,
  getEventEnvironment,
  getSubjectEnvironment,
  resolveEnvironment,
} from '../engine/environments';
import { createNewRun } from '../engine/gameState';
import type { SubjectId } from '../engine/types';

afterEach(() => {
  cleanup();
});

describe('School environments & EnvironmentStage dioramas', () => {
  it('maps every subject and event assetId to a valid EnvironmentId', () => {
    for (const sub of subjectsData) {
      const env = getSubjectEnvironment(sub.id as SubjectId);
      expect(ALL_ENVIRONMENT_IDS).toContain(env);
    }
    expect(getSubjectEnvironment('crafts_mid')).toBe('woodshop_workshop');
    expect(getSubjectEnvironment('pe_mid')).toBe('gym_track');
    expect(getSubjectEnvironment('it_late')).toBe('computer_lab');
    expect(getSubjectEnvironment('math_early')).toBe('classroom_desk');

    for (const evt of eventsData) {
      const env = getEventEnvironment(evt.assetId);
      expect(ALL_ENVIRONMENT_IDS).toContain(env);
    }
  });

  it('resolves distinct environments across menu and gameplay phases', () => {
    const run = createNewRun(42);
    expect(resolveEnvironment('menu', null).id).toBe('school_exterior');
    expect(resolveEnvironment('play', { ...run, phase: 'GRADE_INTRO' }).id).toBe(
      'hallway_lockers'
    );
    expect(resolveEnvironment('play', { ...run, phase: 'CAMPUS_ROAM' }).id).toBe(
      'hallway_lockers'
    );
    expect(resolveEnvironment('play', { ...run, phase: 'RECESS_HUSTLE' }).id).toBe(
      'recess_yard'
    );
    expect(
      resolveEnvironment('play', {
        ...run,
        phase: 'ROOM_VIEW',
        gradeState: {
          ...run.gradeState,
          campus: { ...run.gradeState.campus, activeRoomId: 'kiosk_shop' },
        },
      }).id
    ).toBe('kiosk_shop');
    expect(
      resolveEnvironment('play', {
        ...run,
        phase: 'ROOM_VIEW',
        gradeState: {
          ...run.gradeState,
          campus: { ...run.gradeState.campus, activeRoomId: 'nurse_office' },
        },
      }).id
    ).toBe('nurse_office');
    expect(resolveEnvironment('play', { ...run, phase: 'SUMMER_SCHOOL' }).id).toBe(
      'summer_classroom'
    );
    expect(resolveEnvironment('play', { ...run, phase: 'DIPLOMA' }).id).toBe(
      'auditorium_ceremony'
    );
    expect(resolveEnvironment('play', { ...run, phase: 'ENDING_REVEAL' }).id).toBe(
      'auditorium_ceremony'
    );
  });

  it('renders an inline SVG diorama for every EnvironmentId in both full and compact modes', () => {
    for (const envId of ALL_ENVIRONMENT_IDS) {
      const { container, unmount } = render(
        createElement(EnvironmentStage, {
          environment: envId,
          season: 'winter',
          seating: 'front',
          teacherState: 'watching',
          actionPulse: 'ok',
          label: `env-${envId}`,
        })
      );
      expect(screen.getByRole('img', { name: `env-${envId}` })).toBeTruthy();
      expect(container.querySelector('svg')).toBeTruthy();
      unmount();

      const compactRes = render(
        createElement(EnvironmentStage, {
          environment: envId,
          compact: true,
          label: `env-compact-${envId}`,
        })
      );
      expect(compactRes.container.querySelector('svg')).toBeTruthy();
      compactRes.unmount();
    }
  });
});
