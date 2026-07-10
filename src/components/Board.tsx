import { useEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Line, Circle, Ellipse, Group } from 'react-konva';
import type Konva from 'konva';
import { useBoardStore } from '../state/boardStore';
import { useSize } from './useSize';
import { fitScale, mmToInches, baseRadiusInches } from '../geometry/scale';
import { centroid, formationBounds } from '../geometry/packing';
import { validateUnit } from '../geometry/validation';
import type { DeployedUnit, ObjectiveType, PlacedBase } from '../domain/types';
import { Loupe } from './Loupe';
import { BoardControls } from './BoardControls';

const ZONE_COLORS: Record<1 | 2, string> = {
  1: '#3d6fb4',
  2: '#b4713d',
};
const UNIT_FILL: Record<1 | 2, string> = {
  1: 'rgba(61,111,180,0.55)',
  2: 'rgba(180,113,61,0.55)',
};
const UNIT_STROKE: Record<1 | 2, string> = {
  1: '#2f5a94',
  2: '#94592f',
};
const ACCENT = '#2f6f5e';
const DANGER = '#c2392f';
const COHERENT = '#3c9a5f';

const OBJ_COLORS: Record<ObjectiveType, string> = {
  home: '#6b8f3d',
  expansion: '#8f6b3d',
  central: '#d19a2a',
};

const MIN_SCALE_FACTOR = 0.6;
const MAX_SCALE = 60; // px per inch
const LIFT_PX = 40; // finger offset for touch precision
const MOVE_THRESHOLD = 6; // px before a press becomes a drag
const LONG_PRESS_MS = 450; // hold to adjust a single base

interface DragState {
  unitId: string;
  baseIndex: number;
  mode: 'pending' | 'unit' | 'base';
  startPB: { x: number; y: number };
  c0: { x: number; y: number };
  b0: { x: number; y: number };
  startClient: { x: number; y: number };
  snapshotted: boolean;
  longPress?: number;
  onMove?: (e: PointerEvent) => void;
  onUp?: (e: PointerEvent) => void;
}

export function Board() {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const plan = useBoardStore((s) => s.plan);
  const view = useBoardStore((s) => s.view);
  const setView = useBoardStore((s) => s.setView);
  const editing = useBoardStore((s) => s.editing);
  const selectedTerrainIndex = useBoardStore((s) => s.selectedTerrainIndex);
  const selectTerrain = useBoardStore((s) => s.selectTerrain);
  const updateTerrain = useBoardStore((s) => s.updateTerrain);

  const selectedUnitId = useBoardStore((s) => s.selectedUnitId);
  const selectUnit = useBoardStore((s) => s.selectUnit);
  const showOverlays = useBoardStore((s) => s.showOverlays);
  const snapshot = useBoardStore((s) => s.snapshot);
  const moveUnitTo = useBoardStore((s) => s.moveUnitTo);
  const moveBaseTo = useBoardStore((s) => s.moveBaseTo);
  const rotateUnitBy = useBoardStore((s) => s.rotateUnitBy);

  const stageRef = useRef<Konva.Stage>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const dragRef = useRef<DragState | null>(null);
  const [loupe, setLoupe] = useState({ visible: false, x: 0, y: 0 });

  const layout = plan.layout;
  const board = layout.board;

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
    startMid: { x: number; y: number };
    startOffset: { x: number; y: number };
  } | null>(null);

  const fitToView = () => {
    if (!width || !height) return;
    const scale = fitScale(board.w, board.h, width, height, 20);
    setView({
      pxPerInch: scale,
      offsetX: (width - board.w * scale) / 2,
      offsetY: (height - board.h * scale) / 2,
    });
  };

  useEffect(() => {
    fitToView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, board.w, board.h]);

  const clampScale = (s: number) => {
    const min = width
      ? fitScale(board.w, board.h, width, height, 20) * MIN_SCALE_FACTOR
      : 1;
    return Math.max(min, Math.min(MAX_SCALE, s));
  };

  const zoomAbout = (screenX: number, screenY: number, factor: number) => {
    const oldScale = view.pxPerInch;
    const newScale = clampScale(oldScale * factor);
    const boardX = (screenX - view.offsetX) / oldScale;
    const boardY = (screenY - view.offsetY) / oldScale;
    setView({
      pxPerInch: newScale,
      offsetX: screenX - boardX * newScale,
      offsetY: screenY - boardY * newScale,
    });
  };

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const pointer = stageRef.current?.getPointerPosition();
    if (!pointer) return;
    zoomAbout(pointer.x, pointer.y, e.evt.deltaY < 0 ? 1.08 : 1 / 1.08);
  };

  // Pinch-zoom via native touch events; one-finger pan uses the Stage's drag.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rectOf = () => el.getBoundingClientRect();

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const r = rectOf();
      const p0 = { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
      const p1 = { x: e.touches[1].clientX - r.left, y: e.touches[1].clientY - r.top };
      const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
      const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const cur = useBoardStore.getState().view;
      if (!pinchRef.current?.active) {
        pinchRef.current = {
          active: true,
          startDist: dist,
          startScale: cur.pxPerInch,
          startMid: mid,
          startOffset: { x: cur.offsetX, y: cur.offsetY },
        };
        return;
      }
      const p = pinchRef.current;
      const newScale = clampScale((p.startScale * dist) / p.startDist);
      const boardX = (p.startMid.x - p.startOffset.x) / p.startScale;
      const boardY = (p.startMid.y - p.startOffset.y) / p.startScale;
      setView({
        pxPerInch: newScale,
        offsetX: mid.x - boardX * newScale,
        offsetY: mid.y - boardY * newScale,
      });
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current) pinchRef.current.active = false;
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, board.w, board.h, width, height]);

  const onStageDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    if (e.target === stageRef.current) {
      setView({ offsetX: e.target.x(), offsetY: e.target.y() });
    }
  };

  const onBackgroundPointerDown = (
    e: Konva.KonvaEventObject<PointerEvent>
  ) => {
    if (e.target === e.target.getStage() || e.target.name() === 'board-bg') {
      selectTerrain(null);
      selectUnit(null);
    }
  };

  // --- Coordinate helpers (container-relative screen px <-> board inches) ---
  const clientToBoard = (clientX: number, clientY: number) => {
    const el = ref.current;
    const v = useBoardStore.getState().view;
    const r = el?.getBoundingClientRect();
    const left = r?.left ?? 0;
    const top = r?.top ?? 0;
    return {
      x: (clientX - left - v.offsetX) / v.pxPerInch,
      y: (clientY - top - v.offsetY) / v.pxPerInch,
    };
  };
  const boardToScreen = (x: number, y: number) => {
    const v = useBoardStore.getState().view;
    return { x: x * v.pxPerInch + v.offsetX, y: y * v.pxPerInch + v.offsetY };
  };

  // --- Unit drag (finger-offset + loupe), with long-press for single base ---
  const beginUnitDrag = (
    e: Konva.KonvaEventObject<PointerEvent>,
    unitId: string,
    baseIndex: number
  ) => {
    if (editing) return;
    e.cancelBubble = true;
    const ev = e.evt;
    const unit = useBoardStore.getState().plan.units.find((u) => u.id === unitId);
    if (!unit) return;
    selectUnit(unitId);

    const pb = clientToBoard(ev.clientX, ev.clientY);
    const c = centroid(unit.bases);
    const b = unit.bases[baseIndex];
    const st: DragState = {
      unitId,
      baseIndex,
      mode: 'pending',
      startPB: pb,
      c0: c,
      b0: { x: b.x, y: b.y },
      startClient: { x: ev.clientX, y: ev.clientY },
      snapshotted: false,
    };

    const onMove = (mv: PointerEvent) => {
      const s = dragRef.current;
      if (!s) return;
      const movedPx = Math.hypot(
        mv.clientX - s.startClient.x,
        mv.clientY - s.startClient.y
      );
      if (s.mode === 'pending') {
        if (movedPx > MOVE_THRESHOLD) {
          s.mode = 'unit';
          window.clearTimeout(s.longPress);
        } else return;
      }
      if (!s.snapshotted) {
        snapshot();
        s.snapshotted = true;
      }
      const scale = useBoardStore.getState().view.pxPerInch;
      const lift = LIFT_PX / scale;
      const p = clientToBoard(mv.clientX, mv.clientY);
      if (s.mode === 'unit') {
        const tx = p.x + (s.c0.x - s.startPB.x);
        const ty = p.y + (s.c0.y - s.startPB.y) - lift;
        moveUnitTo(s.unitId, tx, ty);
        const scr = boardToScreen(tx, ty);
        setLoupe({ visible: true, x: scr.x, y: scr.y });
      } else {
        const tx = p.x + (s.b0.x - s.startPB.x);
        const ty = p.y + (s.b0.y - s.startPB.y) - lift;
        moveBaseTo(s.unitId, s.baseIndex, tx, ty);
        const scr = boardToScreen(tx, ty);
        setLoupe({ visible: true, x: scr.x, y: scr.y });
      }
    };
    const onUp = () => {
      const s = dragRef.current;
      if (s) window.clearTimeout(s.longPress);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragRef.current = null;
      setLoupe((l) => ({ ...l, visible: false }));
    };

    st.onMove = onMove;
    st.onUp = onUp;
    st.longPress = window.setTimeout(() => {
      if (dragRef.current === st && st.mode === 'pending') st.mode = 'base';
    }, LONG_PRESS_MS);
    dragRef.current = st;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const beginRotate = (
    e: Konva.KonvaEventObject<PointerEvent>,
    unitId: string
  ) => {
    e.cancelBubble = true;
    const unit = useBoardStore.getState().plan.units.find((u) => u.id === unitId);
    if (!unit) return;
    const c = centroid(unit.bases);
    const start = clientToBoard(e.evt.clientX, e.evt.clientY);
    let lastAngle = Math.atan2(start.y - c.y, start.x - c.x);
    let snapped = false;
    const onMove = (mv: PointerEvent) => {
      const p = clientToBoard(mv.clientX, mv.clientY);
      const a = Math.atan2(p.y - c.y, p.x - c.x);
      const deltaDeg = ((a - lastAngle) * 180) / Math.PI;
      lastAngle = a;
      if (!snapped) {
        snapshot();
        snapped = true;
      }
      rotateUnitBy(unitId, deltaDeg);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Clean up any dangling window listeners on unmount.
  useEffect(() => {
    return () => {
      const s = dragRef.current;
      if (s?.onMove) window.removeEventListener('pointermove', s.onMove);
      if (s?.onUp) window.removeEventListener('pointerup', s.onUp);
    };
  }, []);

  const S = view.pxPerInch;
  const getLoupeSource = () =>
    (layerRef.current?.getCanvas() as unknown as { _canvas: HTMLCanvasElement })
      ?._canvas ?? null;

  const renderBaseShape = (
    unit: DeployedUnit,
    b: PlacedBase,
    i: number,
    isSel: boolean,
    invalid: boolean
  ) => {
    const stroke = invalid ? DANGER : isSel ? ACCENT : UNIT_STROKE[unit.player];
    const sw = (invalid || isSel ? 1.6 : 0.9) / S;
    const common = {
      fill: UNIT_FILL[unit.player],
      stroke,
      strokeWidth: sw,
      onPointerDown: (e: Konva.KonvaEventObject<PointerEvent>) =>
        beginUnitDrag(e, unit.id, i),
    };
    if (unit.base.kind === 'circle') {
      return (
        <Circle key={b.id} x={b.x} y={b.y} radius={mmToInches(unit.base.d) / 2} {...common} />
      );
    }
    if (unit.base.kind === 'oval') {
      return (
        <Ellipse
          key={b.id}
          x={b.x}
          y={b.y}
          radiusX={mmToInches(unit.base.l) / 2}
          radiusY={mmToInches(unit.base.w) / 2}
          rotation={b.rot}
          {...common}
        />
      );
    }
    return (
      <Rect
        key={b.id}
        x={b.x}
        y={b.y}
        width={mmToInches(unit.base.l)}
        height={mmToInches(unit.base.w)}
        offsetX={mmToInches(unit.base.l) / 2}
        offsetY={mmToInches(unit.base.w) / 2}
        rotation={b.rot}
        {...common}
      />
    );
  };

  return (
    <div className="canvas-wrap" ref={ref}>
      {width > 0 && (
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          x={view.offsetX}
          y={view.offsetY}
          scaleX={S}
          scaleY={S}
          draggable={!editing}
          onDragEnd={onStageDragEnd}
          onWheel={onWheel}
          onPointerDown={onBackgroundPointerDown}
          onDblTap={fitToView}
          onDblClick={fitToView}
        >
          <Layer ref={layerRef}>
            <Rect
              name="board-bg"
              x={0}
              y={0}
              width={board.w}
              height={board.h}
              fill="#ffffff"
              stroke="#9aa3a0"
              strokeWidth={0.12}
            />

            {layout.deploymentZones.map((z, i) => (
              <Line
                key={`zone-${i}`}
                points={z.points.flat()}
                closed
                fill={ZONE_COLORS[z.player]}
                opacity={0.14}
                stroke={ZONE_COLORS[z.player]}
                strokeWidth={0.12}
                dash={[0.6, 0.4]}
                listening={false}
              />
            ))}

            {layout.terrain.map((t, i) => {
              const selected = editing && selectedTerrainIndex === i;
              return (
                <Group
                  key={`terrain-${i}`}
                  x={t.x + t.w / 2}
                  y={t.y + t.h / 2}
                  rotation={t.rot}
                  draggable={editing}
                  onDragEnd={(e) =>
                    updateTerrain(i, {
                      x: e.target.x() - t.w / 2,
                      y: e.target.y() - t.h / 2,
                    })
                  }
                  onPointerDown={(e) => {
                    if (editing) {
                      e.cancelBubble = true;
                      selectTerrain(i);
                    }
                  }}
                >
                  <Rect
                    x={-t.w / 2}
                    y={-t.h / 2}
                    width={t.w}
                    height={t.h}
                    fill={t.obscuring ? '#5c6360' : undefined}
                    opacity={t.obscuring ? 0.5 : 1}
                    stroke={selected ? ACCENT : '#5c6360'}
                    strokeWidth={selected ? 0.28 : 0.14}
                    dash={t.obscuring ? undefined : [0.5, 0.4]}
                  />
                </Group>
              );
            })}

            {layout.objectives.map((o, i) => (
              <Group key={`obj-${i}`} x={o.x} y={o.y} listening={false}>
                <Circle
                  radius={3}
                  stroke={OBJ_COLORS[o.type]}
                  strokeWidth={0.1}
                  dash={[0.4, 0.3]}
                  opacity={0.7}
                />
                <Circle radius={0.9} fill={OBJ_COLORS[o.type]} />
              </Group>
            ))}

            {/* Deployed units */}
            {plan.units.map((unit) => {
              const isSel = unit.id === selectedUnitId;
              const zones = layout.deploymentZones
                .filter((z) => z.player === unit.player)
                .map((z) => z.points);
              const v = showOverlays
                ? validateUnit(unit.bases, unit.base, zones)
                : null;
              const invalid = new Set<number>();
              if (v) {
                v.overlappingBaseIndexes.forEach((i) => invalid.add(i));
                v.incoherentBaseIndexes.forEach((i) => invalid.add(i));
                v.outOfZoneBaseIndexes.forEach((i) => invalid.add(i));
              }
              const R = baseRadiusInches(unit.base);
              const bounds = formationBounds(unit.bases, R);
              const cx = (bounds.minX + bounds.maxX) / 2;
              const handleY = bounds.minY - 24 / S;
              return (
                <Group key={unit.id}>
                  {isSel &&
                    v &&
                    v.neighborPairs.map(([a, b], k) => (
                      <Line
                        key={`co-${k}`}
                        points={[
                          unit.bases[a].x,
                          unit.bases[a].y,
                          unit.bases[b].x,
                          unit.bases[b].y,
                        ]}
                        stroke={COHERENT}
                        strokeWidth={1.2 / S}
                        opacity={0.65}
                        listening={false}
                      />
                    ))}
                  {unit.bases.map((b, i) =>
                    renderBaseShape(unit, b, i, isSel, invalid.has(i))
                  )}
                  {isSel && (
                    <>
                      <Rect
                        x={bounds.minX}
                        y={bounds.minY}
                        width={bounds.maxX - bounds.minX}
                        height={bounds.maxY - bounds.minY}
                        stroke={ACCENT}
                        strokeWidth={1.2 / S}
                        dash={[4 / S, 3 / S]}
                        listening={false}
                      />
                      <Line
                        points={[cx, bounds.minY, cx, handleY]}
                        stroke={ACCENT}
                        strokeWidth={1.1 / S}
                        listening={false}
                      />
                      <Circle
                        x={cx}
                        y={handleY}
                        radius={9 / S}
                        fill={ACCENT}
                        onPointerDown={(e) => beginRotate(e, unit.id)}
                      />
                    </>
                  )}
                </Group>
              );
            })}
          </Layer>
        </Stage>
      )}

      <BoardControls />
      <Loupe
        visible={loupe.visible}
        centerX={loupe.x}
        centerY={loupe.y}
        containerW={width}
        containerH={height}
        getSource={getLoupeSource}
      />

      <div className="disclaimer">
        2D terrain-area approximation — true line of sight is judged on the
        table.
      </div>
    </div>
  );
}
