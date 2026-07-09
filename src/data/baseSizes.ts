import type { BaseShape } from '../domain/types';
import raw from './baseSizes.json';

interface BaseSizesFile {
  commonBases: Record<string, BaseShape>;
  heuristics: {
    keywords: { match: string[]; base: string | null }[];
    defaultInfantry: string;
  };
  factions: Record<string, Record<string, string>>;
}

const data = raw as unknown as BaseSizesFile;

/** Normalize a unit name to a lookup key: lowercase, alnum, hyphen-joined. */
export function normalizeUnitName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-');
}

/** All catalogued base-size codes (e.g. "circle:32"), for the picker UI. */
export function baseSizeCatalog(): { code: string; base: BaseShape }[] {
  return Object.entries(data.commonBases).map(([code, base]) => ({
    code,
    base,
  }));
}

export function baseByCode(code: string): BaseShape | undefined {
  return data.commonBases[code];
}

export function baseToCode(base: BaseShape): string {
  switch (base.kind) {
    case 'circle':
      return `circle:${base.d}`;
    case 'oval':
      return `oval:${base.l}x${base.w}`;
    case 'rect':
      return `rect:${base.l}x${base.w}`;
  }
}

export interface ResolvedBase {
  base: BaseShape | null;
  /** How the base was determined; drives whether the UI prompts the user. */
  source: 'faction' | 'heuristic' | 'default' | 'unknown';
}

/**
 * Resolution chain (Section 3.3):
 *   1. faction map lookup by normalized name
 *   2. keyword heuristic (may resolve to null => prompt the user)
 *   3. default infantry base
 * User overrides are layered on top by the caller (kept in IndexedDB).
 */
export function resolveBase(
  unitName: string,
  factionId?: string
): ResolvedBase {
  const key = normalizeUnitName(unitName);

  if (factionId) {
    const faction = data.factions[factionId];
    const code = faction?.[key];
    if (code) {
      const base = baseByCode(code);
      if (base) return { base, source: 'faction' };
    }
  }

  const lower = unitName.toLowerCase();
  for (const rule of data.heuristics.keywords) {
    if (rule.match.some((m) => lower.includes(m))) {
      if (rule.base === null) return { base: null, source: 'unknown' };
      const base = baseByCode(rule.base);
      if (base) return { base, source: 'heuristic' };
    }
  }

  const fallback = baseByCode(data.heuristics.defaultInfantry);
  return fallback
    ? { base: fallback, source: 'default' }
    : { base: null, source: 'unknown' };
}

export function seededFactionIds(): string[] {
  return Object.keys(data.factions);
}
