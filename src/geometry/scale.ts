import { MM_PER_INCH } from '../domain/constants';
import type { BaseShape } from '../domain/types';

// All world coordinates are in inches. Pixels are derived through a single
// scale factor (pixels-per-inch) so pixel math is never hardcoded anywhere.

export function inchesToPx(inches: number, pxPerInch: number): number {
  return inches * pxPerInch;
}

export function pxToInches(px: number, pxPerInch: number): number {
  return px / pxPerInch;
}

export function mmToInches(mm: number): number {
  return mm / MM_PER_INCH;
}

export function inchesToMm(inches: number): number {
  return inches * MM_PER_INCH;
}

/** Longest extent of a base, in inches — used for packing and hit tests. */
export function baseMaxExtentInches(base: BaseShape): number {
  switch (base.kind) {
    case 'circle':
      return mmToInches(base.d);
    case 'oval':
    case 'rect':
      return mmToInches(Math.max(base.l, base.w));
  }
}

/** Approximate "radius" of a base in inches (half the max extent). */
export function baseRadiusInches(base: BaseShape): number {
  return baseMaxExtentInches(base) / 2;
}

/**
 * Compute the pixels-per-inch that fits a board of the given inch dimensions
 * into a viewport, leaving a margin. Used for zoom-to-fit.
 */
export function fitScale(
  boardW: number,
  boardH: number,
  viewportW: number,
  viewportH: number,
  marginPx = 24
): number {
  const usableW = Math.max(1, viewportW - marginPx * 2);
  const usableH = Math.max(1, viewportH - marginPx * 2);
  return Math.min(usableW / boardW, usableH / boardH);
}
