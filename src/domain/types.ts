// Core domain types. Everything here must stay flat and JSON-serializable —
// the save/load and share-link features serialize this state directly.

export type PlayerId = 1 | 2;

/** Objective designations per 11th-edition terminology. */
export type ObjectiveType = 'home' | 'expansion' | 'central';

/** A base shape, sizes stored in millimetres (as GW sells them). */
export type BaseShape =
  | { kind: 'circle'; d: number } // diameter mm
  | { kind: 'oval'; l: number; w: number } // length x width mm
  | { kind: 'rect'; l: number; w: number }; // length x width mm

export interface DeploymentZone {
  player: PlayerId;
  /** Polygon points in inches, origin top-left, y down. */
  points: [number, number][];
}

export interface ObjectiveMarker {
  x: number; // inches
  y: number; // inches
  type: ObjectiveType;
  /** Present for 'home' objectives to say whose zone it sits in. */
  player?: PlayerId;
}

export interface TerrainArea {
  x: number; // inches, top-left corner before rotation
  y: number; // inches
  w: number; // inches
  h: number; // inches
  rot: number; // degrees, clockwise, about the rectangle centre
  obscuring: boolean;
  impassableToVehicles?: boolean;
}

export interface BoardSize {
  w: number; // inches
  h: number; // inches
}

export interface Layout {
  id: string;
  name: string;
  /** True for user-authored layouts saved via the editor. */
  custom?: boolean;
  board: BoardSize;
  deploymentZones: DeploymentZone[];
  objectives: ObjectiveMarker[];
  terrain: TerrainArea[];
}

/** A single model's base placed on the board. */
export interface PlacedBase {
  id: string;
  x: number; // inches, centre of base
  y: number; // inches
  rot: number; // degrees
}

/** A deployed unit: a named formation of bases owned by one player. */
export interface DeployedUnit {
  id: string;
  name: string;
  player: PlayerId;
  base: BaseShape;
  bases: PlacedBase[];
}

/** A unit sitting in the staging tray, not yet placed. */
export interface TrayUnit {
  id: string;
  name: string;
  modelCount: number;
  base: BaseShape;
  /** Source of the entry, for UI affordances. */
  source: 'manual' | 'paste' | 'bsdata';
}

/** The complete serializable plan. This is what gets saved and shared. */
export interface Plan {
  version: 1;
  name: string;
  layout: Layout;
  units: DeployedUnit[];
  /** Active player perspective; affects which zone is "mine". */
  activePlayer: PlayerId;
}
