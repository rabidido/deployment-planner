import type { Layout } from '../domain/types';
import symmetric from './layouts/placeholder-symmetric.json';
import diagonal from './layouts/placeholder-diagonal.json';
import corners from './layouts/placeholder-corners.json';
import missions from './missions.json';

// Bundled layouts. User-authored layouts live in IndexedDB and are merged in
// by the library store at runtime; these three are the always-available seeds.
export const BUNDLED_LAYOUTS: Layout[] = [
  symmetric as Layout,
  diagonal as Layout,
  corners as Layout,
];

export function bundledLayoutById(id: string): Layout | undefined {
  return BUNDLED_LAYOUTS.find((l) => l.id === id);
}

/** A blank board with two facing zones and no terrain, for free-form planning. */
export function blankLayout(w = 60, h = 44): Layout {
  return {
    id: 'blank',
    name: 'Blank board',
    board: { w, h },
    deploymentZones: [
      {
        player: 1,
        points: [
          [0, 0],
          [w, 0],
          [w, h / 4],
          [0, h / 4],
        ],
      },
      {
        player: 2,
        points: [
          [0, (h * 3) / 4],
          [w, (h * 3) / 4],
          [w, h],
          [0, h],
        ],
      },
    ],
    objectives: [],
    terrain: [],
  };
}

export interface MissionsData {
  dispositions: string[];
  matchups: {
    id: string;
    players: [string, string];
    missions: { name: string; layouts: string[] }[];
  }[];
}

export const MISSIONS = missions as unknown as MissionsData;
