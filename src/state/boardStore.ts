import { create } from 'zustand';
import type {
  Layout,
  Plan,
  PlayerId,
  TerrainArea,
  ObjectiveMarker,
} from '../domain/types';
import { blankLayout } from '../data/layouts';

export type Tool = 'select' | 'units' | 'measure' | 'los' | 'more';

/** View transform: board inches -> screen pixels. */
export interface ViewTransform {
  pxPerInch: number;
  offsetX: number; // px
  offsetY: number; // px
}

function newPlan(layout: Layout): Plan {
  return {
    version: 1,
    name: 'Untitled plan',
    layout,
    units: [],
    activePlayer: 1,
  };
}

let terrainSeq = 0;
const nextTerrainId = () => `t${Date.now().toString(36)}-${terrainSeq++}`;

interface BoardState {
  plan: Plan;
  tool: Tool;
  view: ViewTransform;

  /** Layout editor mode (Section 3.2). */
  editing: boolean;
  selectedTerrainIndex: number | null;

  setTool: (tool: Tool) => void;
  setView: (view: Partial<ViewTransform>) => void;
  setPlanName: (name: string) => void;
  setActivePlayer: (player: PlayerId) => void;

  loadLayout: (layout: Layout) => void;
  loadPlan: (plan: Plan) => void;

  setEditing: (editing: boolean) => void;
  selectTerrain: (index: number | null) => void;
  addTerrain: (t?: Partial<TerrainArea>) => void;
  updateTerrain: (index: number, patch: Partial<TerrainArea>) => void;
  removeTerrain: (index: number) => void;
  updateObjective: (index: number, patch: Partial<ObjectiveMarker>) => void;
  updateBoardSize: (w: number, h: number) => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  plan: newPlan(blankLayout()),
  tool: 'select',
  view: { pxPerInch: 8, offsetX: 0, offsetY: 0 },

  editing: false,
  selectedTerrainIndex: null,

  setTool: (tool) => set({ tool }),
  setView: (view) => set((s) => ({ view: { ...s.view, ...view } })),
  setPlanName: (name) =>
    set((s) => ({ plan: { ...s.plan, name } })),
  setActivePlayer: (activePlayer) =>
    set((s) => ({ plan: { ...s.plan, activePlayer } })),

  loadLayout: (layout) =>
    set((s) => ({
      plan: { ...s.plan, layout },
      selectedTerrainIndex: null,
    })),
  loadPlan: (plan) => set({ plan, selectedTerrainIndex: null }),

  setEditing: (editing) =>
    set({ editing, selectedTerrainIndex: null }),
  selectTerrain: (index) => set({ selectedTerrainIndex: index }),

  addTerrain: (t) =>
    set((s) => {
      const board = s.plan.layout.board;
      const area: TerrainArea = {
        x: board.w / 2 - 5,
        y: board.h / 2 - 2.5,
        w: 10,
        h: 5,
        rot: 0,
        obscuring: true,
        ...t,
      };
      // Tag with a stable id via a parallel structure is overkill; terrain is
      // addressed by index within a layout, which is stable during editing.
      void nextTerrainId;
      const terrain = [...s.plan.layout.terrain, area];
      return {
        plan: { ...s.plan, layout: { ...s.plan.layout, terrain } },
        selectedTerrainIndex: terrain.length - 1,
      };
    }),

  updateTerrain: (index, patch) =>
    set((s) => {
      const terrain = s.plan.layout.terrain.map((t, i) =>
        i === index ? { ...t, ...patch } : t
      );
      return { plan: { ...s.plan, layout: { ...s.plan.layout, terrain } } };
    }),

  removeTerrain: (index) =>
    set((s) => {
      const terrain = s.plan.layout.terrain.filter((_, i) => i !== index);
      return {
        plan: { ...s.plan, layout: { ...s.plan.layout, terrain } },
        selectedTerrainIndex: null,
      };
    }),

  updateObjective: (index, patch) =>
    set((s) => {
      const objectives = s.plan.layout.objectives.map((o, i) =>
        i === index ? { ...o, ...patch } : o
      );
      return {
        plan: { ...s.plan, layout: { ...s.plan.layout, objectives } },
      };
    }),

  updateBoardSize: (w, h) =>
    set((s) => ({
      plan: {
        ...s.plan,
        layout: { ...s.plan.layout, board: { w, h } },
      },
    })),
}));
