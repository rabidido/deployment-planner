import type { BaseShape, TerrainArea } from '../domain/types';
import { baseRadiusInches } from './scale';

// Pure 2D geometry in inches. These functions back the distance and LOS tools
// and the placement validation overlays, so they are the app's tested core.

export interface Point {
  x: number;
  y: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Edge-to-edge distance between two bases, in inches. Approximates each base
 * by a circle of its radius (adequate for measuring; exact base geometry is
 * judged on the table). Never returns negative — overlapping bases read 0.
 */
export function baseToBaseDistance(
  aCentre: Point,
  aBase: BaseShape,
  bCentre: Point,
  bBase: BaseShape
): number {
  const centre = distance(aCentre, bCentre);
  const edge = centre - baseRadiusInches(aBase) - baseRadiusInches(bBase);
  return Math.max(0, edge);
}

/** Ray-casting point-in-polygon test. Points in inches; polygon not closed. */
export function pointInPolygon(p: Point, polygon: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersect =
      yi > p.y !== yj > p.y &&
      p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Rotate a point about a centre by degrees (clockwise in screen space). */
export function rotatePoint(p: Point, centre: Point, deg: number): Point {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = p.x - centre.x;
  const dy = p.y - centre.y;
  return {
    x: centre.x + dx * cos - dy * sin,
    y: centre.y + dx * sin + dy * cos,
  };
}

/** The four corners of a (possibly rotated) terrain area, in inches. */
export function terrainCorners(t: TerrainArea): Point[] {
  const centre = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
  const raw: Point[] = [
    { x: t.x, y: t.y },
    { x: t.x + t.w, y: t.y },
    { x: t.x + t.w, y: t.y + t.h },
    { x: t.x, y: t.y + t.h },
  ];
  return t.rot ? raw.map((p) => rotatePoint(p, centre, t.rot)) : raw;
}

/** Whether a point lies inside a (possibly rotated) terrain area. */
export function pointInTerrain(p: Point, t: TerrainArea): boolean {
  return pointInPolygon(
    p,
    terrainCorners(t).map((c) => [c.x, c.y] as [number, number])
  );
}

/** Do segments p1-p2 and p3-p4 (in inches) properly intersect or touch? */
export function segmentsIntersect(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point
): boolean {
  const d = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p3, p4, p1);
  const d2 = d(p3, p4, p2);
  const d3 = d(p1, p2, p3);
  const d4 = d(p1, p2, p4);
  if (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  ) {
    return true;
  }
  const onSeg = (a: Point, b: Point, c: Point) =>
    Math.min(a.x, b.x) <= c.x &&
    c.x <= Math.max(a.x, b.x) &&
    Math.min(a.y, b.y) <= c.y &&
    c.y <= Math.max(a.y, b.y);
  if (d1 === 0 && onSeg(p3, p4, p1)) return true;
  if (d2 === 0 && onSeg(p3, p4, p2)) return true;
  if (d3 === 0 && onSeg(p1, p2, p3)) return true;
  if (d4 === 0 && onSeg(p1, p2, p4)) return true;
  return false;
}

/** Does the segment a-b cross the boundary of the terrain area? */
export function segmentCrossesTerrain(
  a: Point,
  b: Point,
  t: TerrainArea
): boolean {
  const corners = terrainCorners(t);
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const dpt = corners[(i + 1) % corners.length];
    if (segmentsIntersect(a, b, c, dpt)) return true;
  }
  return false;
}

export interface LosResult {
  blocked: boolean;
  /** ids/indexes of obscuring areas that block the sightline. */
  blockingIndexes: number[];
}

/**
 * 2D line-of-sight approximation for the LOS tool. A sightline is blocked if it
 * crosses an obscuring terrain area — EXCEPT when both endpoints lie inside
 * that same area (11th-edition behaviour for models within obscuring terrain).
 * True LOS is judged on the table; this is an on-screen aid only.
 */
export function checkLineOfSight(
  a: Point,
  b: Point,
  terrain: TerrainArea[]
): LosResult {
  const blockingIndexes: number[] = [];
  terrain.forEach((t, i) => {
    if (!t.obscuring) return;
    const bothInside = pointInTerrain(a, t) && pointInTerrain(b, t);
    if (bothInside) return;
    if (segmentCrossesTerrain(a, b, t)) blockingIndexes.push(i);
  });
  return { blocked: blockingIndexes.length > 0, blockingIndexes };
}
