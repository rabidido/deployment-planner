import { useEffect, useRef } from 'react';
import { Stage, Layer, Rect, Line, Circle, Group } from 'react-konva';
import type Konva from 'konva';
import { useBoardStore } from '../state/boardStore';
import { useSize } from './useSize';
import { fitScale } from '../geometry/scale';
import type { ObjectiveType } from '../domain/types';

const ZONE_COLORS: Record<1 | 2, string> = {
  1: '#3d6fb4',
  2: '#b4713d',
};
const OBJ_COLORS: Record<ObjectiveType, string> = {
  home: '#6b8f3d',
  expansion: '#8f6b3d',
  central: '#d19a2a',
};

const MIN_SCALE_FACTOR = 0.6;
const MAX_SCALE = 60; // px per inch

export function Board() {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const plan = useBoardStore((s) => s.plan);
  const view = useBoardStore((s) => s.view);
  const setView = useBoardStore((s) => s.setView);
  const editing = useBoardStore((s) => s.editing);
  const selectedTerrainIndex = useBoardStore((s) => s.selectedTerrainIndex);
  const selectTerrain = useBoardStore((s) => s.selectTerrain);
  const updateTerrain = useBoardStore((s) => s.updateTerrain);

  const stageRef = useRef<Konva.Stage>(null);
  const layout = plan.layout;
  const board = layout.board;

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
    startMid: { x: number; y: number };
    startOffset: { x: number; y: number };
  } | null>(null);

  // Zoom to fit whenever the board size changes or on first layout.
  const fitToView = () => {
    if (!width || !height) return;
    const scale = fitScale(board.w, board.h, width, height, 20);
    const offsetX = (width - board.w * scale) / 2;
    const offsetY = (height - board.h * scale) / 2;
    setView({ pxPerInch: scale, offsetX, offsetY });
  };

  // Fit on mount and when the board dimensions or viewport change.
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
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const factor = e.evt.deltaY < 0 ? 1.08 : 1 / 1.08;
    zoomAbout(pointer.x, pointer.y, factor);
  };

  // Native touch handling for pinch-zoom. One-finger pan is delegated to the
  // Stage's own drag when not pinching.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const rectOf = () => el.getBoundingClientRect();

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const r = rectOf();
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const p0 = { x: t0.clientX - r.left, y: t0.clientY - r.top };
      const p1 = { x: t1.clientX - r.left, y: t1.clientY - r.top };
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
      const rawScale = (p.startScale * dist) / p.startDist;
      const newScale = clampScale(rawScale);
      // Keep the board point under the initial midpoint stable, and follow the
      // midpoint as fingers move (two-finger pan).
      const boardX = (p.startMid.x - p.startOffset.x) / p.startScale;
      const boardY = (p.startMid.y - p.startOffset.y) / p.startScale;
      setView({
        pxPerInch: newScale,
        offsetX: mid.x - boardX * newScale,
        offsetY: mid.y - boardY * newScale,
      });
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current) {
        pinchRef.current.active = false;
      }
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
    // Only the Stage itself panning should sync the offset.
    if (e.target === stageRef.current) {
      setView({ offsetX: e.target.x(), offsetY: e.target.y() });
    }
  };

  const onBackgroundClick = (
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>
  ) => {
    if (e.target === e.target.getStage() || e.target.name() === 'board-bg') {
      selectTerrain(null);
    }
  };

  const lastTapRef = useRef(0);
  const onStageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) fitToView();
    lastTapRef.current = now;
  };

  const s = view.pxPerInch;

  return (
    <div className="canvas-wrap" ref={ref}>
      {width > 0 && (
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          x={view.offsetX}
          y={view.offsetY}
          scaleX={s}
          scaleY={s}
          draggable={!editing}
          onDragEnd={onStageDragEnd}
          onWheel={onWheel}
          onMouseDown={onBackgroundClick}
          onTouchStart={onBackgroundClick}
          onDblTap={fitToView}
          onDblClick={fitToView}
          onTap={onStageTap}
        >
          <Layer>
            {/* Board surface */}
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

            {/* Deployment zones */}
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

            {/* Terrain areas */}
            {layout.terrain.map((t, i) => {
              const selected = editing && selectedTerrainIndex === i;
              return (
                <Group
                  key={`terrain-${i}`}
                  x={t.x + t.w / 2}
                  y={t.y + t.h / 2}
                  rotation={t.rot}
                  draggable={editing}
                  onDragEnd={(e) => {
                    // Convert the group's centre back to top-left corner.
                    updateTerrain(i, {
                      x: e.target.x() - t.w / 2,
                      y: e.target.y() - t.h / 2,
                    });
                  }}
                  onMouseDown={(e) => {
                    if (editing) {
                      e.cancelBubble = true;
                      selectTerrain(i);
                    }
                  }}
                  onTouchStart={(e) => {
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
                    stroke={selected ? '#2f6f5e' : '#5c6360'}
                    strokeWidth={selected ? 0.28 : 0.14}
                    dash={t.obscuring ? undefined : [0.5, 0.4]}
                  />
                </Group>
              );
            })}

            {/* Objectives: control-range ring + designation disc */}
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
          </Layer>
        </Stage>
      )}

      <div className="disclaimer">
        2D terrain-area approximation — true line of sight is judged on the
        table.
      </div>
    </div>
  );
}
