import type { Tool } from '../state/boardStore';
import { useBoardStore } from '../state/boardStore';

const TOOLS: { id: Tool; label: string; glyph: string }[] = [
  { id: 'select', label: 'Select', glyph: '⤢' },
  { id: 'units', label: 'Units', glyph: '❖' },
  { id: 'measure', label: 'Measure', glyph: '📏' },
  { id: 'los', label: 'LOS', glyph: '👁' },
  { id: 'more', label: 'More', glyph: '☰' },
];

export function Toolbar({ onSelect }: { onSelect: (tool: Tool) => void }) {
  const tool = useBoardStore((s) => s.tool);
  return (
    <nav className="toolbar" aria-label="Tools">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={tool === t.id ? 'active' : ''}
          aria-pressed={tool === t.id}
          onClick={() => onSelect(t.id)}
        >
          <span className="glyph" aria-hidden>
            {t.glyph}
          </span>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
