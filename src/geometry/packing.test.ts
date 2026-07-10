import { describe, it, expect } from 'vitest';
import { packFormation, centroid, formationBounds } from './packing';
import type { BaseShape } from '../domain/types';
import { baseMaxExtentInches } from './scale';

const circle32: BaseShape = { kind: 'circle', d: 32 };

describe('packFormation', () => {
  it('returns no positions for a zero count', () => {
    expect(packFormation(circle32, 0, { x: 0, y: 0 })).toEqual([]);
  });

  it('packs 4 bases into a centred 2x2 grid', () => {
    const pos = packFormation(circle32, 4, { x: 10, y: 10 });
    expect(pos).toHaveLength(4);
    const step = baseMaxExtentInches(circle32) + 0.15;
    // grid centred on (10,10): columns at -step/2, +step/2
    expect(pos[0].x).toBeCloseTo(10 - step / 2, 6);
    expect(pos[1].x).toBeCloseTo(10 + step / 2, 6);
    // the formation centroid stays at the anchor
    const c = centroid(pos);
    expect(c.x).toBeCloseTo(10, 6);
    expect(c.y).toBeCloseTo(10, 6);
  });

  it('rotates the whole formation about the anchor', () => {
    const pos = packFormation(circle32, 2, { x: 0, y: 0 }, 90);
    // a horizontal pair rotated 90deg becomes vertical about the anchor
    const c = centroid(pos);
    expect(c.x).toBeCloseTo(0, 6);
    expect(c.y).toBeCloseTo(0, 6);
    expect(Math.abs(pos[0].y - pos[1].y)).toBeGreaterThan(0.1);
    expect(Math.abs(pos[0].x - pos[1].x)).toBeLessThan(1e-6);
  });
});

describe('formationBounds', () => {
  it('pads the bounds by the given radius', () => {
    const b = formationBounds(
      [
        { x: 0, y: 0 },
        { x: 4, y: 2 },
      ],
      0.5
    );
    expect(b).toEqual({ minX: -0.5, minY: -0.5, maxX: 4.5, maxY: 2.5 });
  });
});
