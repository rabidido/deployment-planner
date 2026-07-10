import { useState } from 'react';
import { Sheet } from './Sheet';
import { useBoardStore } from '../state/boardStore';
import {
  baseSizeCatalog,
  baseByCode,
  baseToCode,
  resolveBase,
  seededFactionIds,
} from '../data/baseSizes';
import type { BaseShape } from '../domain/types';

function baseLabel(base: BaseShape): string {
  switch (base.kind) {
    case 'circle':
      return `${base.d}mm circle`;
    case 'oval':
      return `${base.l}×${base.w}mm oval`;
    case 'rect':
      return `${base.l}×${base.w}mm rect`;
  }
}

export function UnitsSheet({ onClose }: { onClose: () => void }) {
  const tray = useBoardStore((s) => s.tray);
  const addTrayUnit = useBoardStore((s) => s.addTrayUnit);
  const removeTrayUnit = useBoardStore((s) => s.removeTrayUnit);
  const deployUnit = useBoardStore((s) => s.deployUnit);
  const units = useBoardStore((s) => s.plan.units);
  const activePlayer = useBoardStore((s) => s.plan.activePlayer);

  const catalog = baseSizeCatalog();
  const [name, setName] = useState('');
  const [count, setCount] = useState(5);
  const [baseCode, setBaseCode] = useState('circle:32');
  const [autoBase, setAutoBase] = useState(true);
  const faction = seededFactionIds()[0]; // Adeptus Mechanicus seed

  const resolvedForName = autoBase && name.trim()
    ? resolveBase(name, faction)
    : null;
  const effectiveBase =
    resolvedForName?.base ?? baseByCode(baseCode) ?? catalog[0].base;

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    addTrayUnit({
      name: trimmed,
      modelCount: Math.max(1, count),
      base: effectiveBase,
      source: 'manual',
    });
    setName('');
    setCount(5);
    setAutoBase(true);
  };

  const deploy = (id: string) => {
    const u = tray.find((t) => t.id === id);
    if (!u) return;
    deployUnit(u);
    onClose();
  };

  return (
    <Sheet title="Units" onClose={onClose}>
      <p className="hint">
        Add units to the tray, then deploy into the active player's zone (P
        {activePlayer}) and drag into place on the board. Base size is guessed
        from the name where possible — override it below.
      </p>

      <div className="section-label">Add a unit</div>
      <input
        className="text-input"
        placeholder="Unit name (e.g. Skitarii Vanguard)"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <div className="field">
        <label>Models</label>
        <div className="stepper">
          <button onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
          <span>{count}</span>
          <button onClick={() => setCount((c) => c + 1)}>+</button>
        </div>
      </div>

      <div className="field">
        <label>
          Base size
          {resolvedForName && autoBase && (
            <span className="subtitle"> · auto ({resolvedForName.source})</span>
          )}
        </label>
        <select
          value={autoBase && resolvedForName?.base ? baseToCode(resolvedForName.base) : baseCode}
          onChange={(e) => {
            setBaseCode(e.target.value);
            setAutoBase(false);
          }}
        >
          {catalog.map(({ code, base }) => (
            <option key={code} value={code}>
              {baseLabel(base)}
            </option>
          ))}
        </select>
      </div>

      <button className="btn primary" onClick={add} disabled={!name.trim()}>
        Add to tray
      </button>

      <div className="section-label">Staging tray ({tray.length})</div>
      {tray.length === 0 && (
        <p className="hint">No units yet. Add one above.</p>
      )}
      {tray.map((u) => (
        <div key={u.id} className="list-row">
          <span style={{ flex: 1 }}>
            <span className="title">{u.name}</span>
            <br />
            <span className="subtitle">
              {u.modelCount} models · {baseLabel(u.base)}
            </span>
          </span>
          <button
            className="btn primary"
            style={{ minHeight: 36, padding: '6px 12px' }}
            onClick={() => deploy(u.id)}
          >
            Deploy
          </button>
          <button
            className="btn"
            style={{ minHeight: 36, padding: '6px 10px' }}
            onClick={() => removeTrayUnit(u.id)}
            aria-label={`Remove ${u.name} from tray`}
          >
            ✕
          </button>
        </div>
      ))}

      {units.length > 0 && (
        <p className="hint">
          {units.length} unit{units.length > 1 ? 's' : ''} on the board. Tap a
          unit to select, drag to move, use the handle to rotate.
        </p>
      )}
    </Sheet>
  );
}
