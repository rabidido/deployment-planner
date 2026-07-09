import { describe, it, expect } from 'vitest';
import {
  distance,
  baseToBaseDistance,
  pointInPolygon,
  rotatePoint,
  terrainCorners,
  pointInTerrain,
  segmentsIntersect,
  checkLineOfSight,
} from './geometry';
import type { BaseShape, TerrainArea } from '../domain/types';

const circle32: BaseShape = { kind: 'circle', d: 32 };

describe('distance', () => {
  it('measures a 3-4-5 triangle', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});

describe('baseToBaseDistance', () => {
  it('subtracts both radii for edge-to-edge distance', () => {
    // 32mm base radius = 16mm = 0.6299in. Two bases 10in apart centre-to-centre.
    const d = baseToBaseDistance(
      { x: 0, y: 0 },
      circle32,
      { x: 10, y: 0 },
      circle32
    );
    expect(d).toBeCloseTo(10 - 2 * (16 / 25.4), 5);
  });

  it('never returns negative for overlapping bases', () => {
    const d = baseToBaseDistance(
      { x: 0, y: 0 },
      circle32,
      { x: 0.1, y: 0 },
      circle32
    );
    expect(d).toBe(0);
  });
});

describe('pointInPolygon', () => {
  const square: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  it('detects an interior point', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
  });
  it('rejects an exterior point', () => {
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);
  });
});

describe('rotatePoint', () => {
  it('rotates 90 degrees clockwise about the origin', () => {
    const r = rotatePoint({ x: 1, y: 0 }, { x: 0, y: 0 }, 90);
    expect(r.x).toBeCloseTo(0, 6);
    expect(r.y).toBeCloseTo(1, 6);
  });
});

describe('terrainCorners', () => {
  it('returns axis-aligned corners when unrotated', () => {
    const t: TerrainArea = {
      x: 2,
      y: 3,
      w: 4,
      h: 6,
      rot: 0,
      obscuring: true,
    };
    expect(terrainCorners(t)).toEqual([
      { x: 2, y: 3 },
      { x: 6, y: 3 },
      { x: 6, y: 9 },
      { x: 2, y: 9 },
    ]);
  });
});

describe('pointInTerrain', () => {
  it('handles a rotated area', () => {
    const t: TerrainArea = {
      x: 0,
      y: 0,
      w: 10,
      h: 2,
      rot: 90,
      obscuring: true,
    };
    // rotated about centre (5,1): footprint becomes tall and narrow around x=5
    expect(pointInTerrain({ x: 5, y: 5 }, t)).toBe(true);
    expect(pointInTerrain({ x: 0, y: 0 }, t)).toBe(false);
  });
});

describe('segmentsIntersect', () => {
  it('detects crossing segments', () => {
    expect(
      segmentsIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 10, y: 0 }
      )
    ).toBe(true);
  });
  it('rejects parallel non-touching segments', () => {
    expect(
      segmentsIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 1 },
        { x: 10, y: 1 }
      )
    ).toBe(false);
  });
});

describe('checkLineOfSight', () => {
  const obscuring: TerrainArea = {
    x: 4,
    y: 0,
    w: 2,
    h: 10,
    rot: 0,
    obscuring: true,
  };

  it('blocks a sightline crossing an obscuring area', () => {
    const r = checkLineOfSight({ x: 0, y: 5 }, { x: 10, y: 5 }, [obscuring]);
    expect(r.blocked).toBe(true);
    expect(r.blockingIndexes).toEqual([0]);
  });

  it('does not block when the area is non-obscuring', () => {
    const r = checkLineOfSight({ x: 0, y: 5 }, { x: 10, y: 5 }, [
      { ...obscuring, obscuring: false },
    ]);
    expect(r.blocked).toBe(false);
  });

  it('does not block when both endpoints are inside the same area', () => {
    const big: TerrainArea = {
      x: 0,
      y: 0,
      w: 20,
      h: 20,
      rot: 0,
      obscuring: true,
    };
    const r = checkLineOfSight({ x: 5, y: 5 }, { x: 15, y: 15 }, [big]);
    expect(r.blocked).toBe(false);
  });

  it('does not block a clear sightline that misses the area', () => {
    const r = checkLineOfSight({ x: 0, y: 5 }, { x: 3, y: 5 }, [obscuring]);
    expect(r.blocked).toBe(false);
  });
});
