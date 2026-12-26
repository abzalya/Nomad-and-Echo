"use client";

import { useGame } from "@/lib/game";

// The moves of the game, newest first. A move shows its position on the board.
// Only the shown move is in the tab order: the arrow keys go to the others.
export function MoveList() {
  const moveList = useGame((s) => s.moveList);
  const scrubIndex = useGame((s) => s.scrubIndex);
  const scrubTo = useGame((s) => s.scrubTo);

  const shown = scrubIndex ?? moveList.length - 1;
  const move = (ply: number) =>
    moveList[ply] && (
      <button
        type="button"
        aria-current={ply === shown ? "true" : undefined}
        tabIndex={ply === shown ? 0 : -1}
        onClick={() => scrubTo(ply === moveList.length - 1 ? null : ply)}
      >
        {moveList[ply].san}
      </button>
    );
  const rows = Array.from({ length: Math.ceil(moveList.length / 2) }, (_, i) => i).reverse();

  return (
    <div className="list-box moves">
      <div>Moves</div>
      <div>
        {rows.length === 0 && <span className="note">No moves yet.</span>}
        {rows.map((i) => (
          <div key={i}>
            <span>{i + 1}.</span>
            {move(2 * i)}
            {move(2 * i + 1)}
          </div>
        ))}
      </div>
    </div>
  );
}
