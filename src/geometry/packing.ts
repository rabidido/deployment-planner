import type { BaseShape } from '../domain/types';
import { baseMaxExtentInches } from './scale';
import { rotatePoint } from './geometry';

// Formation packing: turn a unit (base shape + model count) into a set of base
// positions arranged in packed rows around an anchor point. Positions are in
// inches; ids are assigned by the caller.

export interface PackPosition {
  x: number;
  y: number;
  rot: number;
}

/**
 * Pack `count` bases into a centred grid around `anchor`. Bases are spaced one
 * max-extent apart plus a small gap so they sit within coherency range without
 * overlapping. The whole formation is rotated about the anchor by `rot`.
 */
export function packFormation(
  base: BaseShape,
  count: number,
  anchor: { x: number; y: number },
  rot = 0,
  gapInches = 0.15
): PackPosition[] {
  if (count <= 0) return [];
  const step = baseMaxExtentInches(base) + gapInches;
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
  const rowCount = Math.ceil(count / cols);

  const positions: PackPosition[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = anchor.x + (c - (cols - 1) / 2) * step;
    const y = anchor.y + (r - (rowCount - 1) / 2) * step;
    const p = rot ? rotatePoint({ x, y }, anchor, rot) : { x, y };
    positions.push({ x: p.x, y: p.y, rot });
  }
  return positions;
}

/** Centroid of a set of points (mean of centres), in inches. */
export function centroid(points: { x: number; y: number }[]): {
  x: number;
  y: number;
} {
  if (points.length === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / points.length, y: sy / points.length };
}

/** Axis-aligned bounds of a formation, padded by base radius, in inches. */
export function formationBounds(
  points: { x: number; y: number }[],
  padding: number
): { minX: number; minY: number; maxX: number; maxY: number } {
  if (points.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    minX: minX - padding,
    minY: minY - padding,
    maxX: maxX + padding,
    maxY: maxY + padding,
  };
}
