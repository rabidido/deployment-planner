import { useBoardStore } from '../state/boardStore';

export function Header() {
  const name = useBoardStore((s) => s.plan.name);
  const setPlanName = useBoardStore((s) => s.setPlanName);
  const activePlayer = useBoardStore((s) => s.plan.activePlayer);
  const setActivePlayer = useBoardStore((s) => s.setActivePlayer);

  return (
    <header className="header">
      <input
        className="plan-name"
        value={name}
        aria-label="Plan name"
        onChange={(e) => setPlanName(e.target.value)}
      />
      <div className="player-toggle" role="group" aria-label="Active player">
        <button
          data-player="1"
          className={activePlayer === 1 ? 'active' : ''}
          onClick={() => setActivePlayer(1)}
        >
          P1
        </button>
        <button
          data-player="2"
          className={activePlayer === 2 ? 'active' : ''}
          onClick={() => setActivePlayer(2)}
        >
          P2
        </button>
      </div>
    </header>
  );
}
