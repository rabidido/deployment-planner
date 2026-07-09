// Domain constants for 11th edition. Values the plan flags as NEEDS DATA are
// declared here in one place, with a clear marker, so they are trivial to
// correct once verified against the current rules — never hardcoded inline.

import type { BoardSize } from './types';

/** Strike Force board. Board size is a config value so Incursion can follow. */
export const BOARD_STRIKE_FORCE: BoardSize = { w: 60, h: 44 };
export const BOARD_INCURSION: BoardSize = { w: 44, h: 30 };

export const DEFAULT_BOARD = BOARD_STRIKE_FORCE;

/**
 * NEEDS DATA — verify the 11th-edition objective control (contest) range.
 * Was 3" horizontal in 10th edition. Rendered as a ring around each objective.
 * Confirm before treating this as authoritative.
 */
export const OBJECTIVE_CONTROL_RANGE_IN = 3;

/**
 * NEEDS DATA — verify 11th-edition unit coherency.
 * 10th edition: 2" horizontal coherency; units of 7+ models need each model
 * within 2" of at least two others (otherwise one). Confirm before shipping
 * the coherency checker as anything more than advisory.
 */
export const COHERENCY_RANGE_IN = 2;
export const COHERENCY_TWO_NEIGHBOUR_THRESHOLD = 7;

/** Hidden-rule detection aid (11th ed). Optional toggle ring. */
export const DETECTION_RANGE_IN = 15;

/** Millimetres per inch, for base-size conversion. */
export const MM_PER_INCH = 25.4;
