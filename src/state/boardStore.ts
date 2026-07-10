import { create } from 'zustand';
import type {
  Layout,
  Plan,
  PlayerId,
  TerrainArea,
  ObjectiveMarker,
  TrayUnit,
  DeployedUnit,
  BaseShape,
} from '../domain/types';
import { blankLayout } from '../data/layouts';
import { packFormation, centroid } from '../geometry/packing';
import { rotatePoint } from '../geometry/geometry';

export type Tool = 'select' | 'units' | 'measure' | 'los' | 'more';

/** View transform: board inches -> screen pixels. */
export interface ViewTransform {
  pxPerInch: number;
  offsetX: number; // px
  offsetY: number; // px
}

const HISTORY_CAP = 50;

function newPlan(layout: Layout): Plan {
  return {
    version: 1,
    name: 'Untitled plan',
    layout,
    units: [],
    activePlayer: 1,
  };
}

let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}-${seq++}`;

/** Centroid of a deployed unit's base centres. */
function unitCentroid(unit: DeployedUnit) {
  return centroid(unit.bases);
}

/** Centroid of a polygon's vertices (adequate anchor for deployment). */
function polygonCentroid(points: [number, number][]) {
  const pts = points.map(([x, y]) => ({ x, y }));
  return centroid(pts);
}

interface BoardState {
  plan: Plan;
  tool: Tool;
  view: ViewTransform;

  // Layout editor (Phase 1)
  editing: boolean;
  selectedTerrainIndex: number | null;

  // Units & placement (Phase 2)
  tray: TrayUnit[];
  selectedUnitId: string | null;
  showOverlays: boolean;

  // Undo/redo
  past: Plan[];
  future: Plan[];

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

  // Tray
  addTrayUnit: (u: {
    name: string;
    modelCount: number;
    base: BaseShape;
    source?: TrayUnit['source'];
  }) => void;
  removeTrayUnit: (id: string) => void;

  // Deployed units
  deployUnit: (tray: TrayUnit) => string;
  selectUnit: (id: string | null) => void;
  removeUnit: (id: string) => void;
  moveUnitTo: (id: string, cx: number, cy: number) => void;
  moveBaseTo: (id: string, baseIndex: number, x: number, y: number) => void;
  rotateUnitBy: (id: string, deltaDeg: number) => void;

  // Undo/redo + overlays
  snapshot: () => void;
  undo: () => void;
  redo: () => void;
  toggleOverlays: () => void;
}

export const useBoardStore = create<BoardState>((set, get) => ({
  plan: newPlan(blankLayout()),
  tool: 'select',
  view: { pxPerInch: 8, offsetX: 0, offsetY: 0 },

  editing: false,
  selectedTerrainIndex: null,

  tray: [],
  selectedUnitId: null,
  showOverlays: true,

  past: [],
  future: [],

  setTool: (tool) => set({ tool }),
  setView: (view) => set((s) => ({ view: { ...s.view, ...view } })),
  setPlanName: (name) => set((s) => ({ plan: { ...s.plan, name } })),
  setActivePlayer: (activePlayer) =>
    set((s) => ({ plan: { ...s.plan, activePlayer } })),

  loadLayout: (layout) =>
    set((s) => ({
      plan: { ...s.plan, layout },
      selectedTerrainIndex: null,
      past: [],
      future: [],
    })),
  loadPlan: (plan) =>
    set({
      plan,
      selectedTerrainIndex: null,
      selectedUnitId: null,
      past: [],
      future: [],
    }),

  setEditing: (editing) => set({ editing, selectedTerrainIndex: null }),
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
      return { plan: { ...s.plan, layout: { ...s.plan.layout, objectives } } };
    }),

  updateBoardSize: (w, h) =>
    set((s) => ({
      plan: { ...s.plan, layout: { ...s.plan.layout, board: { w, h } } },
    })),

  addTrayUnit: ({ name, modelCount, base, source = 'manual' }) =>
    set((s) => ({
      tray: [
        ...s.tray,
        { id: uid('tray-'), name, modelCount, base, source },
      ],
    })),

  removeTrayUnit: (id) =>
    set((s) => ({ tray: s.tray.filter((u) => u.id !== id) })),

  deployUnit: (tray) => {
    const s = get();
    const player = s.plan.activePlayer;
    const zone = s.plan.layout.deploymentZones.find(
      (z) => z.player === player
    );
    const anchor = zone
      ? polygonCentroid(zone.points)
      : { x: s.plan.layout.board.w / 2, y: s.plan.layout.board.h / 2 };

    const id = uid('unit-');
    const positions = packFormation(tray.base, tray.modelCount, anchor);
    const unit: DeployedUnit = {
      id,
      name: tray.name,
      player,
      base: tray.base,
      bases: positions.map((p, i) => ({
        id: `${id}-b${i}`,
        x: p.x,
        y: p.y,
        rot: p.rot,
      })),
    };
    get().snapshot();
    set((st) => ({
      plan: { ...st.plan, units: [...st.plan.units, unit] },
      selectedUnitId: id,
    }));
    return id;
  },

  selectUnit: (id) => set({ selectedUnitId: id }),

  removeUnit: (id) => {
    get().snapshot();
    set((s) => ({
      plan: { ...s.plan, units: s.plan.units.filter((u) => u.id !== id) },
      selectedUnitId: null,
    }));
  },

  moveUnitTo: (id, cx, cy) =>
    set((s) => {
      const units = s.plan.units.map((u) => {
        if (u.id !== id) return u;
        const c = unitCentroid(u);
        const dx = cx - c.x;
        const dy = cy - c.y;
        return {
          ...u,
          bases: u.bases.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy })),
        };
      });
      return { plan: { ...s.plan, units } };
    }),

  moveBaseTo: (id, baseIndex, x, y) =>
    set((s) => {
      const units = s.plan.units.map((u) => {
        if (u.id !== id) return u;
        return {
          ...u,
          bases: u.bases.map((b, i) =>
            i === baseIndex ? { ...b, x, y } : b
          ),
        };
      });
      return { plan: { ...s.plan, units } };
    }),

  rotateUnitBy: (id, deltaDeg) =>
    set((s) => {
      const units = s.plan.units.map((u) => {
        if (u.id !== id) return u;
        const c = unitCentroid(u);
        return {
          ...u,
          bases: u.bases.map((b) => {
            const p = rotatePoint({ x: b.x, y: b.y }, c, deltaDeg);
            return { ...b, x: p.x, y: p.y, rot: b.rot + deltaDeg };
          }),
        };
      });
      return { plan: { ...s.plan, units } };
    }),

  snapshot: () =>
    set((s) => ({
      past: [...s.past, s.plan].slice(-HISTORY_CAP),
      future: [],
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return {};
      const prev = s.past[s.past.length - 1];
      return {
        plan: prev,
        past: s.past.slice(0, -1),
        future: [s.plan, ...s.future].slice(0, HISTORY_CAP),
        selectedUnitId: null,
        selectedTerrainIndex: null,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return {};
      const next = s.future[0];
      return {
        plan: next,
        future: s.future.slice(1),
        past: [...s.past, s.plan].slice(-HISTORY_CAP),
        selectedUnitId: null,
        selectedTerrainIndex: null,
      };
    }),

  toggleOverlays: () => set((s) => ({ showOverlays: !s.showOverlays })),
}));
