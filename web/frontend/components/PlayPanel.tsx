"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import { ChessBoard } from "./ChessBoard";
import { MoveList } from "./MoveList";
import {
  BOT_NAME,
  describeEnd,
  formatClock,
  lastMoveSquares,
  legalMovesFrom,
  replay,
  useGame,
} from "@/lib/game";
import { detectOpening } from "@/lib/openings";
import { useSettings } from "@/lib/settings";

const ABOUT = {
  nomad:
    "An engine I wrote from scratch in Python. It plays at about 1900 Elo and does not get tired.",
  echo: "A bot built from more than 8,000 of my own games. It opens the way I open and makes mistakes I recognise.",
};
const PROMOTIONS = [
  ["q", "Queen"],
  ["r", "Rook"],
  ["b", "Bishop"],
  ["n", "Knight"],
] as const;
const SLOW_MS = 5000;

export function PlayPanel({ onNewGame }: { onNewGame: () => void }) {
  const game = useGame();
  const showDots = useSettings((s) => s.showDots);
  const showCoords = useSettings((s) => s.showCoords);
  const autoQueen = useSettings((s) => s.autoPromoteQueen);

  const { opponent, history, scrubIndex, status, botThinking, playerColor } = game;
  const name = BOT_NAME[opponent];
  const pending = game.pendingPromotion;

  // The position on the board: the live one, or an earlier one from the move list.
  const ply = scrubIndex === null ? history.length : scrubIndex + 1;
  const position = useMemo(
    () => replay(game.initialFen, history.slice(0, ply)),
    [game.initialFen, history, ply],
  );
  const fen = position.fen();
  const yourTurn = status === "playing" && scrubIndex === null && position.turn() === playerColor;

  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!botThinking) return;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [botThinking, history]);

  // The question takes the focus, and gives it back to the board.
  const firstChoice = useRef<HTMLButtonElement>(null);
  const boardColumn = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pending) return;
    firstChoice.current?.focus();
    firstChoice.current?.closest(".status")?.scrollIntoView({ block: "nearest" });
  }, [pending]);
  const promote = (piece: "q" | "r" | "b" | "n" | null) => {
    const back = piece ? pending?.to : pending?.from;
    if (piece) game.applyPendingPromotion(piece);
    else game.cancelPromotion();
    boardColumn.current?.querySelector<HTMLElement>(`[data-square="${back}"]`)?.focus();
  };

  const selected = yourTurn && !pending ? game.selectedSquare : null;
  const legal = selected ? legalMovesFrom(fen, selected).map((m) => m.to as string) : [];
  const last = lastMoveSquares(history.slice(0, ply));
  const marks: Record<string, string> = {};
  if (pending) {
    marks[pending.from] = "selected";
    marks[pending.to] = "promotion square";
  } else if (selected) {
    marks[selected] = "selected";
  } else if (game.hintHighlight && scrubIndex === null) {
    marks[game.hintHighlight.from] = "hint, from here";
    marks[game.hintHighlight.to] = "hint, to here";
  } else if (last) {
    marks[last.from] = "last move, from here";
    marks[last.to] = "last move, to here";
  }

  const isOwn = (square: string) =>
    yourTurn && position.get(square as Square)?.color === playerColor;
  const move = (from: string, to: string) => {
    if (!game.userMove(from as Square, to as Square, autoQueen ? "q" : undefined)) {
      game.selectSquare(null);
    }
  };
  const pick = (square: string) => {
    if (pending) return game.cancelPromotion();
    if (!yourTurn) return;
    if (selected && legal.includes(square)) return move(selected, square);
    game.selectSquare(isOwn(square) && square !== selected ? (square as Square) : null);
  };

  let title: string;
  let info = game.info;
  let actions = null;
  if (pending) {
    title = "Queen, rook, bishop or knight?";
    info = "Your pawn is on the last rank. Choose what it becomes.";
    actions = PROMOTIONS.map(([piece, word], i) => (
      <button
        key={piece}
        ref={i === 0 ? firstChoice : undefined}
        type="button"
        className="button"
        onClick={() => promote(piece)}
      >
        {word}
      </button>
    ));
  } else if (scrubIndex !== null) {
    title = "An earlier position";
    info =
      scrubIndex < 0
        ? "The start of the game."
        : `After move ${Math.floor(scrubIndex / 2) + 1}, ${game.moveList[scrubIndex]?.san}.`;
    actions = (
      <button type="button" className="button" onClick={() => game.scrubTo(null)}>
        Back to the game
      </button>
    );
  } else if (status === "ended") {
    title = describeEnd(opponent, game.result, game.endReason);
  } else if (game.error) {
    title = `${name} is not answering.`;
    info = "Your game is still here.";
    actions = (
      <button type="button" className="button" onClick={() => game.askBot()}>
        Try again
      </button>
    );
  } else if (status === "playing" && !yourTurn) {
    title = `${name} to move`;
    info = slow ? "Still thinking." : "Thinking";
  } else {
    title = position.inCheck() ? "You are in check" : "Your move";
    info ||= `You have ${playerColor === "w" ? "white" : "black"}. Click a piece, then a square.`;
  }

  const opening = detectOpening(game.moveList.map((m) => m.san));
  const timed = game.timeControl !== "unlimited";

  return (
    <div
      className="columns"
      onKeyDown={(e) => {
        if (e.key === "Escape" && pending) promote(null);
      }}
    >
      <div className="main" ref={boardColumn}>
        <ChessBoard
          fen={fen}
          label="Chess board. The arrow keys move between squares. Enter picks a square."
          marks={marks}
          moves={showDots ? legal : []}
          turned={(playerColor === "b") !== game.turned}
          coordinates={showCoords}
          last={last}
          ply={ply}
          onPick={pick}
          onDrop={move}
          onCancel={() => game.selectSquare(null)}
          canDrag={isOwn}
        />
      </div>
      <div className="side">
        <div>
          <h1>{name}</h1>
          <p>{ABOUT[opponent]}</p>
        </div>
        <div className="status" aria-live="polite">
          <b>{title}</b>
          <span>{info}</span>
          {actions && <div className="button-row">{actions}</div>}
        </div>
        {timed && (
          <table className="wikitable">
            <tbody>
              {(["bot", "user"] as const).map((side) => {
                const colour = (side === "user") === (playerColor === "w") ? "w" : "b";
                const running = status === "playing" && game.fen.split(" ")[1] === colour;
                return (
                  <tr key={side} className={running ? "marked" : undefined}>
                    <th scope="row">
                      {side === "user" ? "Your clock" : `Clock of ${name}`}
                      {running && ", running"}
                    </th>
                    <td className="num">
                      {formatClock(colour === "w" ? game.whiteTimeMs : game.blackTimeMs)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <MoveList />
        <div className="button-row">
          <button type="button" className="button" onClick={onNewGame}>
            New game
          </button>
          <button type="button" className="button" onClick={() => game.takeback()}>
            Take back
          </button>
          <button type="button" className="button" onClick={() => game.turnBoard()}>
            Turn the board
          </button>
        </div>
        {(opening || game.lastBotMessage) && (
          <p className="note">
            {opening && `Opening: ${opening}. `}
            {game.lastBotMessage && `${name} says: ${game.lastBotMessage.text}`}
          </p>
        )}
      </div>
    </div>
  );
}
