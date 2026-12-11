import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { AssetIcon } from '../components/AssetIcon';
import assetsData from '../data/assets.json';
import campusMapData from '../data/campusMap.json';
import endingsData from '../data/endings.json';
import eventsData from '../data/events.json';
import shopItemsData from '../data/shopItems.json';
import { getActiveSubjects, getSubjectAssetId } from '../engine/grading';
import type { GradeLevel } from '../engine/types';

describe('assets integrity', () => {
  const manifest = assetsData as Record<string, { type: string; value: string; bg: string }>;

  it('contains every assetId referenced by shop items, events, endings, rooms, and subjects', () => {
    for (const item of shopItemsData) {
      expect(manifest[item.assetId]).toBeDefined();
    }
    for (const evt of eventsData) {
      expect(manifest[evt.assetId]).toBeDefined();
    }
    for (const ending of endingsData) {
      expect(manifest[ending.assetId]).toBeDefined();
    }
    for (const room of campusMapData.rooms) {
      expect(manifest[room.assetId]).toBeDefined();
    }
    expect(manifest['shady_dealer']).toBeDefined();
    const grades: GradeLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (const g of grades) {
      for (const s of getActiveSubjects(g)) {
        expect(manifest[getSubjectAssetId(s, g)]).toBeDefined();
      }
    }
  });

  it('renders illustrated art asset entries cleanly via AssetIcon', () => {
    render(createElement(AssetIcon, { id: 'item_calculator', label: 'Calculator' }));
    const el = screen.getByRole('img', { name: 'Calculator' });
    expect(el.querySelector('svg, img')).toBeTruthy();
  });
});
