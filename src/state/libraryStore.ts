import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { Layout, Plan } from '../domain/types';

// Persistence layer for user-authored layouts and saved plans. IndexedDB via
// idb-keyval; everything stays on-device (no backend).

const CUSTOM_LAYOUTS_KEY = 'dp:customLayouts';
const SAVED_PLANS_KEY = 'dp:savedPlans';

export interface SavedPlan {
  id: string;
  name: string;
  savedAt: number;
  plan: Plan;
}

interface LibraryState {
  customLayouts: Layout[];
  savedPlans: SavedPlan[];
  loaded: boolean;

  hydrate: () => Promise<void>;
  saveCustomLayout: (layout: Layout) => Promise<void>;
  deleteCustomLayout: (id: string) => Promise<void>;
  savePlan: (plan: Plan) => Promise<SavedPlan>;
  deletePlan: (id: string) => Promise<void>;
}

export const useLibraryStore = create<LibraryState>((set, getState) => ({
  customLayouts: [],
  savedPlans: [],
  loaded: false,

  hydrate: async () => {
    const [customLayouts, savedPlans] = await Promise.all([
      idbGet<Layout[]>(CUSTOM_LAYOUTS_KEY),
      idbGet<SavedPlan[]>(SAVED_PLANS_KEY),
    ]);
    set({
      customLayouts: customLayouts ?? [],
      savedPlans: savedPlans ?? [],
      loaded: true,
    });
  },

  saveCustomLayout: async (layout) => {
    const marked: Layout = { ...layout, custom: true };
    const existing = getState().customLayouts;
    const next = existing.some((l) => l.id === marked.id)
      ? existing.map((l) => (l.id === marked.id ? marked : l))
      : [...existing, marked];
    set({ customLayouts: next });
    await idbSet(CUSTOM_LAYOUTS_KEY, next);
  },

  deleteCustomLayout: async (id) => {
    const next = getState().customLayouts.filter((l) => l.id !== id);
    set({ customLayouts: next });
    await idbSet(CUSTOM_LAYOUTS_KEY, next);
  },

  savePlan: async (plan) => {
    const entry: SavedPlan = {
      id: `p${Date.now().toString(36)}`,
      name: plan.name,
      savedAt: Date.now(),
      plan,
    };
    const next = [entry, ...getState().savedPlans];
    set({ savedPlans: next });
    await idbSet(SAVED_PLANS_KEY, next);
    return entry;
  },

  deletePlan: async (id) => {
    const next = getState().savedPlans.filter((p) => p.id !== id);
    set({ savedPlans: next });
    await idbSet(SAVED_PLANS_KEY, next);
  },
}));
