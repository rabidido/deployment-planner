import { describe, it, expect } from 'vitest';
import {
  inchesToPx,
  pxToInches,
  mmToInches,
  baseRadiusInches,
  fitScale,
} from './scale';

describe('scale conversions', () => {
  it('inches <-> px round trip', () => {
    expect(inchesToPx(10, 8)).toBe(80);
    expect(pxToInches(80, 8)).toBe(10);
  });

  it('mm to inches', () => {
    expect(mmToInches(25.4)).toBeCloseTo(1, 6);
  });

  it('base radius from a 32mm circle', () => {
    expect(baseRadiusInches({ kind: 'circle', d: 32 })).toBeCloseTo(
      16 / 25.4,
      6
    );
  });
});

describe('fitScale', () => {
  it('fits a 60x44 board into a 390x700 viewport by the limiting axis', () => {
    const scale = fitScale(60, 44, 390, 700, 20);
    // width-limited: (390-40)/60 ~= 5.83 ; height allows (700-40)/44 = 15 -> min
    expect(scale).toBeCloseTo(350 / 60, 5);
  });
});
