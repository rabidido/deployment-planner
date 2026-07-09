import { Sheet } from './Sheet';

interface MoreSheetProps {
  onClose: () => void;
  onChooseLayout: () => void;
  onEditLayout: () => void;
  editing: boolean;
  onStopEditing: () => void;
}

export function MoreSheet({
  onClose,
  onChooseLayout,
  onEditLayout,
  editing,
  onStopEditing,
}: MoreSheetProps) {
  return (
    <Sheet title="More" onClose={onClose}>
      <button className="list-row" onClick={onChooseLayout}>
        <span className="title">Choose layout</span>
        <span aria-hidden>›</span>
      </button>

      {editing ? (
        <button className="list-row active" onClick={onStopEditing}>
          <span className="title">Stop editing layout</span>
          <span aria-hidden>■</span>
        </button>
      ) : (
        <button className="list-row" onClick={onEditLayout}>
          <span className="title">Edit layout</span>
          <span aria-hidden>›</span>
        </button>
      )}

      <p className="footer-note">
        Unofficial fan-made tool. Not affiliated with or endorsed by Games
        Workshop. Unit data, where used, comes from the community-maintained
        BSData project.
      </p>
    </Sheet>
  );
}
