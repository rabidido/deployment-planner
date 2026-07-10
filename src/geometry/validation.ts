import type { BaseShape } from '../domain/types';
import { baseRadiusInches } from './scale';
import { pointInPolygon, type Point } from './geometry';
import {
  COHERENCY_RANGE_IN,
  COHERENCY_TWO_NEIGHBOUR_THRESHOLD,
} from '../domain/constants';

// Placement validation for the advisory overlays. All results are advisory —
// nothing here ever blocks a placement (Section 5, Phase 2). Base geometry is
// approximated by a bounding circle, adequate for on-screen guidance.

export interface UnitValidation {
  /** Base index pairs within coherency range — drawn as green links. */
  neighborPairs: [number, number][];
  /** Bases with too few coherency neighbours — flagged red. */
  incoherentBaseIndexes: number[];
  /** Bases overlapping another base — flagged red. */
  overlappingBaseIndexes: number[];
  /** Bases whose centre falls outside the owning player's zone. */
  outOfZoneBaseIndexes: number[];
  /** True when every base centre lies within the owning player's zone. */
  whollyInZone: boolean;
}

/**
 * Validate a deployed unit's bases against coherency, overlap, and the owning
 * player's deployment zone(s).
 *
 * NOTE: coherency uses the 10th-edition rule (2" edge-to-edge; units of 7+
 * models need two neighbours) via constants flagged NEEDS DATA for 11th ed.
 */
export function validateUnit(
  bases: Point[],
  base: BaseShape,
  zones: [number, number][][]
): UnitValidation {
  const R = baseRadiusInches(base);
  const n = bases.length;
  const neighborPairs: [number, number][] = [];
  const neighborCount = new Array(n).fill(0);
  const overlapping = new Set<number>();

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(bases[i].x - bases[j].x, bases[i].y - bases[j].y);
      const edge = d - 2 * R;
      if (edge <= COHERENCY_RANGE_IN) {
        neighborPairs.push([i, j]);
        neighborCount[i]++;
        neighborCount[j]++;
      }
      if (edge < -1e-6) {
        overlapping.add(i);
        overlapping.add(j);
      }
    }
  }

  const required =
    n >= COHERENCY_TWO_NEIGHBOUR_THRESHOLD ? 2 : 1;
  const incoherentBaseIndexes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (n > 1 && neighborCount[i] < required) incoherentBaseIndexes.push(i);
  }

  const outOfZoneBaseIndexes: number[] = [];
  for (let i = 0; i < n; i++) {
    const inAny = zones.some((z) => pointInPolygon(bases[i], z));
    if (!inAny) outOfZoneBaseIndexes.push(i);
  }

  return {
    neighborPairs,
    incoherentBaseIndexes,
    overlappingBaseIndexes: [...overlapping],
    outOfZoneBaseIndexes,
    whollyInZone: outOfZoneBaseIndexes.length === 0,
  };
}
