import { useBoardStore } from '../state/boardStore';

export function BoardControls() {
  const undo = useBoardStore((s) => s.undo);
  const redo = useBoardStore((s) => s.redo);
  const canUndo = useBoardStore((s) => s.past.length > 0);
  const canRedo = useBoardStore((s) => s.future.length > 0);
  const showOverlays = useBoardStore((s) => s.showOverlays);
  const toggleOverlays = useBoardStore((s) => s.toggleOverlays);
  const selectedUnitId = useBoardStore((s) => s.selectedUnitId);
  const removeUnit = useBoardStore((s) => s.removeUnit);

  return (
    <div className="board-controls">
      <button
        className="ctl"
        disabled={!canUndo}
        onClick={undo}
        aria-label="Undo"
        title="Undo"
      >
        ↶
      </button>
      <button
        className="ctl"
        disabled={!canRedo}
        onClick={redo}
        aria-label="Redo"
        title="Redo"
      >
        ↷
      </button>
      <button
        className={`ctl ${showOverlays ? 'on' : ''}`}
        onClick={toggleOverlays}
        aria-pressed={showOverlays}
        aria-label="Toggle validation overlays"
        title="Validation overlays"
      >
        ◎
      </button>
      {selectedUnitId && (
        <button
          className="ctl danger"
          onClick={() => removeUnit(selectedUnitId)}
          aria-label="Remove selected unit"
          title="Remove unit"
        >
          🗑
        </button>
      )}
    </div>
  );
}
