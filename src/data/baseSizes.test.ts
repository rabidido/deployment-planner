import { describe, it, expect } from 'vitest';
import {
  normalizeUnitName,
  resolveBase,
  baseToCode,
  baseByCode,
} from './baseSizes';

describe('normalizeUnitName', () => {
  it('lowercases and hyphen-joins', () => {
    expect(normalizeUnitName('Skitarii Vanguard')).toBe('skitarii-vanguard');
    expect(normalizeUnitName('Tech-Priest  Dominus!')).toBe(
      'tech-priest-dominus'
    );
  });
});

describe('resolveBase', () => {
  it('resolves a seeded Adeptus Mechanicus unit from the faction map', () => {
    const r = resolveBase('Skitarii Vanguard', 'adeptus-mechanicus');
    expect(r.source).toBe('faction');
    expect(r.base).toEqual({ kind: 'circle', d: 25 });
  });

  it('falls back to the infantry default for an unknown foot unit', () => {
    const r = resolveBase('Some Nameless Trooper', 'adeptus-mechanicus');
    expect(r.source).toBe('default');
    expect(r.base).toEqual({ kind: 'circle', d: 32 });
  });

  it('flags vehicles as unknown so the UI can prompt', () => {
    const r = resolveBase('Onager Dunecrawler', 'adeptus-mechanicus');
    expect(r.source).toBe('unknown');
    expect(r.base).toBeNull();
  });

  it('applies keyword heuristics ahead of the default', () => {
    const r = resolveBase('Kastelan Robots', 'unknown-faction');
    expect(r.source).toBe('heuristic');
    expect(r.base).toEqual({ kind: 'circle', d: 60 });
  });
});

describe('baseToCode / baseByCode round trip', () => {
  it('round-trips a circle code', () => {
    const base = baseByCode('circle:40');
    expect(base).toBeDefined();
    expect(baseToCode(base!)).toBe('circle:40');
  });
  it('encodes an oval', () => {
    expect(baseToCode({ kind: 'oval', l: 75, w: 42 })).toBe('oval:75x42');
  });
});
