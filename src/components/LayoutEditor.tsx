import { useState } from 'react';
import { Sheet } from './Sheet';
import { useBoardStore } from '../state/boardStore';
import { useLibraryStore } from '../state/libraryStore';
import type { Layout, ObjectiveType } from '../domain/types';

function NumberField({
  label,
  value,
  step = 0.5,
  onChange,
}: {
  label: string;
  value: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  );
}

const OBJ_CYCLE: ObjectiveType[] = ['central', 'expansion', 'home'];

export function LayoutEditor({ onClose }: { onClose: () => void }) {
  const layout = useBoardStore((s) => s.plan.layout);
  const selected = useBoardStore((s) => s.selectedTerrainIndex);
  const addTerrain = useBoardStore((s) => s.addTerrain);
  const updateTerrain = useBoardStore((s) => s.updateTerrain);
  const removeTerrain = useBoardStore((s) => s.removeTerrain);
  const updateObjective = useBoardStore((s) => s.updateObjective);
  const updateBoardSize = useBoardStore((s) => s.updateBoardSize);
  const loadLayout = useBoardStore((s) => s.loadLayout);
  const saveCustomLayout = useLibraryStore((s) => s.saveCustomLayout);

  const [name, setName] = useState(layout.name);
  const t = selected != null ? layout.terrain[selected] : undefined;

  const exportJson = () => {
    const data = JSON.stringify(layout, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layout.id || 'layout'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveAsCustom = async () => {
    const id = layout.custom
      ? layout.id
      : `custom-${Date.now().toString(36)}`;
    const custom: Layout = { ...layout, id, name, custom: true };
    await saveCustomLayout(custom);
    loadLayout(custom);
    onClose();
  };

  return (
    <Sheet title="Layout editor" onClose={onClose}>
      <p className="hint">
        Tap a terrain area on the board to select it, then adjust its numbers
        here. Drag areas directly on the board to reposition. All values in
        inches.
      </p>

      <div className="section-label">Layout name</div>
      <input
        className="plan-name"
        style={{
          width: '100%',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: 10,
        }}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <div className="section-label">Board size</div>
      <NumberField
        label="Width"
        value={layout.board.w}
        step={1}
        onChange={(v) => updateBoardSize(v, layout.board.h)}
      />
      <NumberField
        label="Height"
        value={layout.board.h}
        step={1}
        onChange={(v) => updateBoardSize(layout.board.w, v)}
      />

      <div className="section-label">Terrain</div>
      <button className="btn primary" onClick={() => addTerrain()}>
        + Add terrain area
      </button>

      {t && selected != null ? (
        <div style={{ marginTop: 12 }}>
          <div className="section-label">
            Selected area #{selected + 1}
          </div>
          <NumberField
            label="X (left)"
            value={t.x}
            onChange={(v) => updateTerrain(selected, { x: v })}
          />
          <NumberField
            label="Y (top)"
            value={t.y}
            onChange={(v) => updateTerrain(selected, { y: v })}
          />
          <NumberField
            label="Width"
            value={t.w}
            onChange={(v) => updateTerrain(selected, { w: v })}
          />
          <NumberField
            label="Height"
            value={t.h}
            onChange={(v) => updateTerrain(selected, { h: v })}
          />
          <NumberField
            label="Rotation°"
            value={t.rot}
            step={5}
            onChange={(v) => updateTerrain(selected, { rot: v })}
          />
          <div className="field">
            <label>Obscuring (blocks LOS)</label>
            <input
              type="checkbox"
              checked={t.obscuring}
              onChange={(e) =>
                updateTerrain(selected, { obscuring: e.target.checked })
              }
            />
          </div>
          <button
            className="btn danger"
            onClick={() => removeTerrain(selected)}
          >
            Remove area
          </button>
        </div>
      ) : (
        <p className="hint">No terrain selected.</p>
      )}

      {layout.objectives.length > 0 && (
        <>
          <div className="section-label">Objectives</div>
          {layout.objectives.map((o, i) => (
            <div className="field" key={i}>
              <label>
                #{i + 1} ({o.x}, {o.y})
              </label>
              <button
                className="btn"
                style={{ minHeight: 36, padding: '6px 10px' }}
                onClick={() => {
                  const next =
                    OBJ_CYCLE[
                      (OBJ_CYCLE.indexOf(o.type) + 1) % OBJ_CYCLE.length
                    ];
                  updateObjective(i, { type: next });
                }}
              >
                {o.type}
              </button>
            </div>
          ))}
        </>
      )}

      <div className="section-label">Save & export</div>
      <div className="btn-row">
        <button className="btn primary" onClick={saveAsCustom}>
          Save layout
        </button>
        <button className="btn" onClick={exportJson}>
          Export JSON
        </button>
      </div>
    </Sheet>
  );
}
