import { Sheet } from './Sheet';

const COPY: Record<string, { title: string; body: string }> = {
  units: {
    title: 'Units',
    body: 'Staging tray, army import (paste + BSData browser), and drag-to-deploy arrive in the next build phase. The board, layouts, and layout editor are ready to use now.',
  },
  measure: {
    title: 'Measure',
    body: 'The distance tool (edge-to-edge between bases, exact point-to-point) is part of the measurement phase and builds on the geometry core that ships in this build.',
  },
  los: {
    title: 'Line of sight',
    body: 'The LOS tool uses the 2D terrain-area approximation already wired into the geometry core. It arrives alongside the measurement tools.',
  },
};

export function SoonSheet({
  which,
  onClose,
}: {
  which: string;
  onClose: () => void;
}) {
  const c = COPY[which] ?? { title: 'Coming soon', body: '' };
  return (
    <Sheet title={c.title} onClose={onClose}>
      <p className="hint">{c.body}</p>
    </Sheet>
  );
}
