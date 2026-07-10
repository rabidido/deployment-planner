import { describe, it, expect } from 'vitest';
import { validateUnit } from './validation';
import type { BaseShape } from '../domain/types';

const circle32: BaseShape = { kind: 'circle', d: 32 };
const zoneTopStrip: [number, number][] = [
  [0, 0],
  [60, 0],
  [60, 12],
  [0, 12],
];

describe('validateUnit', () => {
  it('links coherent neighbours and reports wholly-in-zone', () => {
    // 2in apart centre-to-centre: within 2in edge coherency, no overlap
    // (32mm base radius ~0.63in each).
    const bases = [
      { x: 10, y: 5 },
      { x: 12, y: 5 },
    ];
    const v = validateUnit(bases, circle32, [zoneTopStrip]);
    expect(v.neighborPairs).toEqual([[0, 1]]);
    expect(v.incoherentBaseIndexes).toEqual([]);
    expect(v.overlappingBaseIndexes).toEqual([]);
    expect(v.whollyInZone).toBe(true);
  });

  it('flags a base that is too far for coherency', () => {
    const bases = [
      { x: 10, y: 5 },
      { x: 20, y: 5 }, // 10in apart, well beyond 2in edge coherency
    ];
    const v = validateUnit(bases, circle32, [zoneTopStrip]);
    expect(v.neighborPairs).toEqual([]);
    expect(v.incoherentBaseIndexes.sort()).toEqual([0, 1]);
  });

  it('flags overlapping bases', () => {
    const bases = [
      { x: 10, y: 5 },
      { x: 10.2, y: 5 }, // centres 0.2in apart, radii ~0.63in each => overlap
    ];
    const v = validateUnit(bases, circle32, [zoneTopStrip]);
    expect(v.overlappingBaseIndexes.sort()).toEqual([0, 1]);
  });

  it('detects bases outside the deployment zone', () => {
    const bases = [
      { x: 10, y: 5 }, // in zone
      { x: 10, y: 30 }, // below the strip
    ];
    const v = validateUnit(bases, circle32, [zoneTopStrip]);
    expect(v.outOfZoneBaseIndexes).toEqual([1]);
    expect(v.whollyInZone).toBe(false);
  });
});
