import { useState } from 'react';
import { Sheet } from './Sheet';
import { useBoardStore } from '../state/boardStore';
import { useLibraryStore } from '../state/libraryStore';
import {
  BUNDLED_LAYOUTS,
  MISSIONS,
  bundledLayoutById,
  blankLayout,
} from '../data/layouts';
import type { Layout } from '../domain/types';

export function LayoutPicker({ onClose }: { onClose: () => void }) {
  const loadLayout = useBoardStore((s) => s.loadLayout);
  const currentId = useBoardStore((s) => s.plan.layout.id);
  const customLayouts = useLibraryStore((s) => s.customLayouts);
  const deleteCustomLayout = useLibraryStore((s) => s.deleteCustomLayout);

  const [matchupId, setMatchupId] = useState(MISSIONS.matchups[0]?.id ?? '');
  const matchup = MISSIONS.matchups.find((m) => m.id === matchupId);

  const choose = (layout: Layout) => {
    loadLayout(layout);
    onClose();
  };

  return (
    <Sheet title="Choose layout" onClose={onClose}>
      <p className="hint">
        Placeholder geometry — encode real measurements with the layout editor
        (More → Edit layout).
      </p>

      <div className="section-label">Disposition matchup</div>
      <div className="btn-row">
        {MISSIONS.matchups.map((m) => (
          <button
            key={m.id}
            className={`btn ${m.id === matchupId ? 'primary' : ''}`}
            onClick={() => setMatchupId(m.id)}
          >
            {m.players.join(' vs ')}
          </button>
        ))}
      </div>

      {matchup?.missions.map((mission) => (
        <div key={mission.name}>
          <div className="section-label">{mission.name}</div>
          {mission.layouts.map((lid) => {
            const layout = bundledLayoutById(lid);
            if (!layout) return null;
            return (
              <button
                key={lid}
                className={`list-row ${lid === currentId ? 'active' : ''}`}
                onClick={() => choose(layout)}
              >
                <span>
                  <span className="title">{layout.name}</span>
                  <br />
                  <span className="subtitle">
                    {layout.terrain.length} terrain ·{' '}
                    {layout.objectives.length} objectives
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ))}

      <div className="section-label">Other</div>
      <button
        className={`list-row ${currentId === 'blank' ? 'active' : ''}`}
        onClick={() => choose(blankLayout())}
      >
        <span className="title">Blank board</span>
      </button>
      {BUNDLED_LAYOUTS.filter(
        (l) => !matchup?.missions.some((m) => m.layouts.includes(l.id))
      ).map((l) => (
        <button
          key={l.id}
          className={`list-row ${l.id === currentId ? 'active' : ''}`}
          onClick={() => choose(l)}
        >
          <span className="title">{l.name}</span>
        </button>
      ))}

      {customLayouts.length > 0 && (
        <>
          <div className="section-label">Your layouts</div>
          {customLayouts.map((l) => (
            <div
              key={l.id}
              className={`list-row ${l.id === currentId ? 'active' : ''}`}
            >
              <button
                className="title"
                style={{ border: 'none', background: 'none', flex: 1, textAlign: 'left' }}
                onClick={() => choose(l)}
              >
                {l.name}
              </button>
              <button
                className="btn danger"
                style={{ minHeight: 36, padding: '6px 10px' }}
                onClick={() => deleteCustomLayout(l.id)}
              >
                Delete
              </button>
            </div>
          ))}
        </>
      )}
    </Sheet>
  );
}
