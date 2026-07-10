import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Board } from './components/Board';
import { Toolbar } from './components/Toolbar';
import { LayoutPicker } from './components/LayoutPicker';
import { LayoutEditor } from './components/LayoutEditor';
import { MoreSheet } from './components/MoreSheet';
import { SoonSheet } from './components/SoonSheet';
import { UnitsSheet } from './components/UnitsSheet';
import { useBoardStore } from './state/boardStore';
import { useLibraryStore } from './state/libraryStore';
import type { Tool } from './state/boardStore';

type SheetName = 'none' | 'layout' | 'editor' | 'more' | 'soon' | 'units';

export default function App() {
  const [sheet, setSheet] = useState<SheetName>('none');
  const [soonWhich, setSoonWhich] = useState<Tool>('units');
  const setTool = useBoardStore((s) => s.setTool);
  const editing = useBoardStore((s) => s.editing);
  const setEditing = useBoardStore((s) => s.setEditing);
  const hydrate = useLibraryStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const onToolSelect = (tool: Tool) => {
    setTool(tool);
    switch (tool) {
      case 'select':
        setSheet('none');
        break;
      case 'more':
        setSheet('more');
        break;
      case 'units':
        setSheet('units');
        break;
      case 'measure':
      case 'los':
        setSoonWhich(tool);
        setSheet('soon');
        break;
    }
  };

  return (
    <div className="app">
      <Header />
      <Board />
      <Toolbar onSelect={onToolSelect} />

      {sheet === 'units' && (
        <UnitsSheet onClose={() => setSheet('none')} />
      )}
      {sheet === 'layout' && (
        <LayoutPicker onClose={() => setSheet('none')} />
      )}
      {sheet === 'editor' && (
        <LayoutEditor onClose={() => setSheet('none')} />
      )}
      {sheet === 'soon' && (
        <SoonSheet which={soonWhich} onClose={() => setSheet('none')} />
      )}
      {sheet === 'more' && (
        <MoreSheet
          editing={editing}
          onClose={() => setSheet('none')}
          onChooseLayout={() => setSheet('layout')}
          onEditLayout={() => {
            setEditing(true);
            setSheet('editor');
          }}
          onStopEditing={() => {
            setEditing(false);
            setSheet('none');
          }}
        />
      )}
    </div>
  );
}
