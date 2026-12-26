"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

// The ChessBoard of the identity (assets/identity.js) as a React component.
const PIECE: Record<string, string> = {
  p: "M22.5 9a5.2 5.2 0 0 0-3.2 9.3c-3 1.7-4.6 4.6-4.6 7.4 0 2 .8 3.8 2 5.2-3.6 1.6-6.2 4.6-6.2 8.1h24c0-3.5-2.6-6.5-6.2-8.1 1.2-1.4 2-3.2 2-5.2 0-2.8-1.6-5.7-4.6-7.4A5.2 5.2 0 0 0 22.5 9z",
  r: "M11 39h23v-4h-2.5L30 21l2.5-3v-8H28v3.5h-3.5V10h-4v3.5H17V10h-4.5v8l2.5 3-1.5 14H11z",
  n: "M13 39h20c.6-9 .3-17-4.2-22.2C26.6 14 24 12.6 21.4 12l-.6-3.6-3.4 3.4-2-2-1 4.2c-2.4 2.6-4.2 6-5.4 9.2-.6 1.7.2 3.4 1.9 3.9 1.3.4 2.6 0 3.6-1l2.3-2.2c1.6.5 3.3.4 4.9-.3-.4 5.4-6.9 7.6-8.7 15.4z",
  b: "M22.5 6.5a2.6 2.6 0 0 0-1.6 4.6c-4.2 3-7 7-7 11 0 2.9 1.4 5.3 3.4 7l-.9 4.4c-2.3.3-4.5.9-6.4 1.9V39h25v-3.6c-1.9-1-4.1-1.6-6.4-1.9l-.9-4.4c2-1.7 3.4-4.1 3.4-7 0-4-2.8-8-7-11a2.6 2.6 0 0 0-1.6-4.6z",
  q: "M8 13.5L12.5 29l-1 6v4h22v-4l-1-6L37 13.5 31 22l-1.5-12-4.6 11-2.4-13-2.4 13-4.6-11L14 22z",
  k: "M21 5h3v3h3v3h-3v3.4c2-2 4.6-2.9 7-2.6 4 .5 6 4 5 8-.8 3.2-3.6 6-6 9l1 5.2v5H14v-5l1-5.2c-2.4-3-5.2-5.8-6-9-1-4 1-7.5 5-8 2.4-.3 5 .6 7 2.6V11h-3V8h3z",
};
const NAME: Record<string, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};
const SLIDE_MS = 120;

type Props = {
  fen: string;
  /** Amber squares, each with the word that a screen reader says. */
  marks?: Record<string, string>;
  /** Squares with a dot: the selected piece can move there. */
  moves?: string[];
  /** Black at the bottom. */
  turned?: boolean;
  /** Letters and numbers at the edge. */
  coordinates?: boolean;
  label?: string;
  /** The move that led to this position, and its number. The piece slides when the number goes up by one. */
  last?: { from: string; to: string } | null;
  ply?: number;
  /** Without onPick the board is only a picture. */
  onPick?: (square: string) => void;
  onDrop?: (from: string, to: string) => void;
  onCancel?: () => void;
  canDrag?: (square: string) => boolean;
};

function squares(fen: string) {
  return fen
    .split(" ")[0]
    .split("/")
    .flatMap((row, r) =>
      [...row.replace(/\d/g, (n) => " ".repeat(Number(n)))].map((c, f) => ({
        name: "abcdefgh"[f] + (8 - r),
        dark: (r + f) % 2 === 1,
        piece: c.trim(),
      })),
    );
}

function Piece({ code }: { code: string }) {
  const white = code < "a";
  return (
    <svg viewBox="0 0 45 45" aria-hidden="true">
      <path
        d={PIECE[code.toLowerCase()]}
        fill={white ? "var(--piece-light)" : "var(--piece-dark)"}
        stroke={white ? "var(--piece-dark)" : "var(--page)"}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChessBoard({
  fen,
  marks = {},
  moves = [],
  turned = false,
  coordinates = false,
  label = "Chess position",
  last = null,
  ply = 0,
  onPick,
  onDrop,
  onCancel,
  canDrag,
}: Props) {
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: string; x: number; y: number; on: boolean } | null>(null);
  const dropped = useRef(false); // a piece that was dropped is already in its place
  const swallowClick = useRef(false);
  const plyBefore = useRef(ply);
  // Only one square is in the tab order. The arrow keys move to the others.
  const [stop, setStop] = useState("");

  const list = squares(fen);
  if (turned) list.reverse();
  const tabStop = stop || (turned ? "e7" : "e2");

  const square = (name: string) =>
    board.current?.querySelector<HTMLElement>(`[data-square="${name}"]`) ?? null;

  useLayoutEffect(() => {
    const forward = ply === plyBefore.current + 1;
    plyBefore.current = ply;
    const wasDropped = dropped.current;
    dropped.current = false;
    if (!forward || !last || wasDropped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = square(last.from)?.getBoundingClientRect();
    const target = square(last.to);
    const svg = target?.querySelector("svg");
    if (!from || !target || !svg) return;
    const to = target.getBoundingClientRect();
    target.style.zIndex = "1";
    svg.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }],
      SLIDE_MS,
    ).onfinish = () => {
      target.style.zIndex = "";
    };
  }, [ply]);

  if (!onPick) {
    return (
      <div className="board" role="img" aria-label={label}>
        {list.map((s) => (
          <span key={s.name} className={s.dark ? "dark" : undefined}>
            {s.piece && <Piece code={s.piece} />}
          </span>
        ))}
      </div>
    );
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onCancel?.();
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = list.findIndex((s) => s.name === (e.target as HTMLElement).dataset.square);
    const to = at + step;
    const sameRow = Math.floor(at / 8) === Math.floor(to / 8);
    if (to < 0 || to > 63 || (Math.abs(step) === 1 && !sameRow)) return;
    square(list[to].name)?.focus();
  };

  const place = (name: string, x: number, y: number) => {
    const el = square(name);
    const svg = el?.querySelector("svg");
    if (!el || !svg) return;
    el.style.zIndex = x || y ? "2" : "";
    svg.style.transform = x || y ? `translate(${x}px, ${y}px)` : "";
  };

  const onPointerDown = (e: PointerEvent) => {
    dropped.current = false;
    swallowClick.current = false;
    const from = (e.target as Element).closest<HTMLElement>("[data-square]")?.dataset.square;
    if (e.button === 0 && from && onDrop && canDrag?.(from)) {
      drag.current = { from, x: e.clientX, y: e.clientY, on: false };
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    const y = e.clientY - d.y;
    if (!d.on) {
      if (Math.hypot(x, y) < 5) return;
      d.on = true;
      board.current?.setPointerCapture(e.pointerId);
      if (!marks[d.from]?.startsWith("selected")) onPick(d.from);
    }
    place(d.from, x, y);
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    place(d.from, 0, 0);
    swallowClick.current = true;
    const to = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((el) => el.closest<HTMLElement>("[data-square]"))
      .find((el) => el && board.current?.contains(el))?.dataset.square;
    if (to && to !== d.from) {
      dropped.current = true;
      onDrop?.(d.from, to);
    }
  };

  return (
    <div
      ref={board}
      className="board"
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        if (drag.current) place(drag.current.from, 0, 0);
        drag.current = null;
      }}
      onClickCapture={(e) => {
        if (swallowClick.current) e.stopPropagation();
        swallowClick.current = false;
      }}
    >
      {list.map((s, i) => {
        const can = moves.includes(s.name);
        const words = [
          s.name,
          s.piece && `${s.piece < "a" ? "white" : "black"} ${NAME[s.piece.toLowerCase()]}`,
        ]
          .filter(Boolean)
          .join(" ");
        const cls = [s.dark && "dark", marks[s.name] && "mark", can && "can"].filter(Boolean);
        return (
          <button
            key={s.name}
            type="button"
            data-square={s.name}
            className={cls.join(" ") || undefined}
            aria-label={[words, marks[s.name], can && "can move here"].filter(Boolean).join(", ")}
            tabIndex={s.name === tabStop ? 0 : -1}
            onFocus={() => setStop(s.name)}
            onClick={() => onPick(s.name)}
            style={canDrag?.(s.name) ? { touchAction: "none" } : undefined}
          >
            {s.piece && <Piece code={s.piece} />}
            {coordinates && i % 8 === 0 && (
              <small className="rank" aria-hidden="true">
                {s.name[1]}
              </small>
            )}
            {coordinates && i > 55 && (
              <small className="file" aria-hidden="true">
                {s.name[0]}
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}
