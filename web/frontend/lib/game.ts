"use client";

import { Chess, type Move, type Square } from "chess.js";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { api, type MoveResponse, type Opponent as Bot } from "./api";
import { pickQuip } from "./quips";

export type PlayerColor = "w" | "b";
export type GameStatus = "idle" | "playing" | "ended";
export type EndReason =
  | "checkmate"
  | "stalemate"
  | "threefold"
  | "fifty-move"
  | "insufficient"
  | "timeout"
  | "resign";

export type TimeControl =
  | "unlimited"
  | "1+0"
  | "3+2"
  | "10+0"
  | "15+10"
  | "custom";

export type SpeechTrigger =
  | "start"
  | "check-given"
  | "check-received"
  | "big-capture"
  | "win"
  | "loss"
  | "draw";

export type MoveEntry = { uci: string; san: string };

type GameState = {
  initialFen: string;
  fen: string;
  history: string[]; // UCI moves applied on top of initialFen
  moveList: MoveEntry[];
  status: GameStatus;
  result: "user" | "bot" | "draw" | null;
  endReason: EndReason | null;

  opponent: Bot;
  playerColor: PlayerColor;
  timeControl: TimeControl;
  customMinutes: number;
  customIncrement: number;
  whiteTimeMs: number;
  blackTimeMs: number;
  lastTickAt: number | null;

  selectedSquare: Square | null;
  scrubIndex: number | null;

  info: string; // second line of the status box
  turned: boolean; // the visitor turned the board
  lastBotMessage: { trigger: SpeechTrigger; text: string } | null;
  hintHighlight: { from: string; to: string } | null;
  pendingPromotion: { from: Square; to: Square } | null;

  botThinking: boolean;
  error: string | null;
  startedAt: number | null;
};

type GameActions = {
  startGame: (opts: {
    opponent: Bot;
    color: PlayerColor | "random";
    timeControl: TimeControl;
    customMinutes?: number;
    customIncrement?: number;
  }) => Promise<void>;
  selectSquare: (sq: Square | null) => void;
  userMove: (from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") => boolean;
  applyPendingPromotion: (piece: "q" | "r" | "b" | "n") => void;
  cancelPromotion: () => void;
  takeback: () => void;
  askBot: () => Promise<void>;
  resign: () => void;
  rematch: () => Promise<void>;
  requestHint: () => Promise<void>;
  turnBoard: () => void;
  newGame: () => void;
  discardSaved: () => void;
  scrubTo: (ply: number | null) => void;
  tickClock: () => void;
};

export type GameSnapshot = GameState & GameActions;

export const BOT_NAME: Record<Bot, string> = { nomad: "Nomad", echo: "Echo" };

// How the bot found its move, in words. Only what the server says.
function describeReply(res: MoveResponse): string {
  if (res.source === "book") return "From my opening book.";
  if (res.source === "maia") return "Answered the way I would.";
  if (res.source === "random") return "Not in my opening book, so this move is random.";
  const nodes = res.nodes ? `at ${res.nodes.toLocaleString("en-GB")} positions` : "";
  const depth = res.depth ? `${res.depth} ${res.depth === 1 ? "ply" : "plies"} ahead` : "";
  return depth || nodes ? `Looked ${[depth, nodes].filter(Boolean).join(" ")}.` : "";
}

function describeLength(plies: number): string {
  const moves = Math.ceil(plies / 2);
  return `The game had ${moves} ${moves === 1 ? "move" : "moves"}.`;
}

const presetMs: Record<TimeControl, { base: number; inc: number } | null> = {
  unlimited: null,
  "1+0": { base: 60_000, inc: 0 },
  "3+2": { base: 180_000, inc: 2_000 },
  "10+0": { base: 600_000, inc: 0 },
  "15+10": { base: 900_000, inc: 10_000 },
  custom: null,
};

function tcMs(
  tc: TimeControl,
  customMinutes: number,
  customIncrement: number,
): { base: number; inc: number } | null {
  if (tc === "unlimited") return null;
  if (tc === "custom") {
    return { base: customMinutes * 60_000, inc: customIncrement * 1_000 };
  }
  return presetMs[tc];
}

// Builds a { trigger, text } entry — or null if the catalog has no line for
// this trigger (e.g. `start` is intentionally empty).
function makeQuip(
  bot: Bot,
  trigger: SpeechTrigger,
): { trigger: SpeechTrigger; text: string } | null {
  const text = pickQuip(bot, trigger);
  return text ? { trigger, text } : null;
}

const PIECE_VALUE: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

function isBigCapture(move: Move): boolean {
  if (!move.captured) return false;
  return (PIECE_VALUE[move.captured] ?? 0) >= 3;
}

function resolveColor(c: PlayerColor | "random"): PlayerColor {
  if (c === "random") return Math.random() < 0.5 ? "w" : "b";
  return c;
}

function terminalState(chess: Chess): { reason: EndReason; result: "user" | "bot" | "draw" } | null {
  if (chess.isCheckmate()) {
    return { reason: "checkmate", result: "user" };
  }
  if (chess.isStalemate()) return { reason: "stalemate", result: "draw" };
  if (chess.isThreefoldRepetition()) return { reason: "threefold", result: "draw" };
  if (chess.isInsufficientMaterial()) return { reason: "insufficient", result: "draw" };
  if (chess.isDraw()) return { reason: "fifty-move", result: "draw" };
  return null;
}

// The game as chess.js knows it. Replays every move, because a board that is
// built from a FEN has no earlier positions and never sees a repetition.
export function replay(initialFen: string, history: string[]): Chess {
  const chess = new Chess(initialFen);
  for (const uci of history) {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  return chess;
}

// Number of moves left after a takeback: the user is to move again, one user
// move earlier. Null if the user has not moved yet.
function pliesAfterTakeback(st: GameState): number | null {
  const whiteStarts = new Chess(st.initialFen).turn() === "w";
  for (let ply = st.history.length - 1; ply >= 0; ply--) {
    const mover = (ply % 2 === 0) === whiteStarts ? "w" : "b";
    if (mover === st.playerColor) return ply;
  }
  return null;
}

const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function initial(): GameState {
  return {
    initialFen: INITIAL_FEN,
    fen: INITIAL_FEN,
    history: [],
    moveList: [],
    status: "idle",
    result: null,
    endReason: null,
    opponent: "nomad",
    playerColor: "w",
    timeControl: "unlimited",
    customMinutes: 5,
    customIncrement: 3,
    whiteTimeMs: 0,
    blackTimeMs: 0,
    lastTickAt: null,
    selectedSquare: null,
    scrubIndex: null,
    info: "",
    turned: false,
    lastBotMessage: null,
    hintHighlight: null,
    pendingPromotion: null,
    botThinking: false,
    error: null,
    startedAt: null,
  };
}

export const useGame = create<GameSnapshot>()(
  persist(
    (set, get) => {
      // Apply the bot's move from the gateway response onto current state. Safe
      // to call at any time: it does nothing unless the bot is to move.
      async function requestBotMove() {
        const st = get();
        if (st.status !== "playing" || st.botThinking) return;
        const chess = new Chess(st.fen);
        if (chess.turn() === st.playerColor) return;
        set({ botThinking: true, error: null });
        try {
          // Engine reconstructs the board from `fen` then replays `history`.
          // Send the starting fen + full history so e.g. e2e4 stays legal on
          // turn 1 of a fresh game (sending current-fen would mean replaying
          // already-applied moves).
          const res = await api.botMove({
            fen: st.initialFen,
            history: st.history,
            opponent: st.opponent,
            think_ms: st.timeControl === "unlimited" ? undefined : 1500,
          });
          // Re-read state. A new game or a takeback makes a new history array:
          // then this answer belongs to an old position, so drop it.
          const cur = get();
          if (cur.status !== "playing" || cur.history !== st.history) return;
          const board = replay(cur.initialFen, cur.history);
          const move = board.move({
            from: res.uci.slice(0, 2),
            to: res.uci.slice(2, 4),
            promotion: res.uci.length === 5 ? (res.uci[4] as "q" | "r" | "b" | "n") : undefined,
          });
          const inc = tcMs(cur.timeControl, cur.customMinutes, cur.customIncrement)?.inc ?? 0;
          // Bot just moved → add increment to bot's clock (the side that moved).
          const botColor: PlayerColor = cur.playerColor === "w" ? "b" : "w";
          const whiteTimeMs =
            cur.timeControl === "unlimited"
              ? cur.whiteTimeMs
              : botColor === "w"
              ? cur.whiteTimeMs + inc
              : cur.whiteTimeMs;
          const blackTimeMs =
            cur.timeControl === "unlimited"
              ? cur.blackTimeMs
              : botColor === "b"
              ? cur.blackTimeMs + inc
              : cur.blackTimeMs;

          const term = terminalState(board);
          let result: GameState["result"] = null;
          let endReason: EndReason | null = null;
          let status: GameStatus = "playing";
          // Quips live for at most one move — default to null and overwrite
          // only when this move's trigger has a line.
          let speech: GameState["lastBotMessage"] = null;

          if (term) {
            status = "ended";
            // Checkmate by bot means user lost.
            result = term.reason === "checkmate" ? "bot" : term.result;
            endReason = term.reason;
            const trig: SpeechTrigger =
              result === "bot" ? "win" : result === "user" ? "loss" : "draw";
            speech = makeQuip(cur.opponent, trig);
          } else if (board.inCheck()) {
            speech = makeQuip(cur.opponent, "check-given");
          } else if (isBigCapture(move)) {
            speech = makeQuip(cur.opponent, "big-capture");
          }

          set({
            fen: board.fen(),
            history: [...cur.history, res.uci],
            moveList: [...cur.moveList, { uci: res.uci, san: move.san }],
            info: describeReply(res),
            botThinking: false,
            whiteTimeMs,
            blackTimeMs,
            lastTickAt: Date.now(),
            status,
            result,
            endReason,
            lastBotMessage: speech,
          });
        } catch (err) {
          if (get().history !== st.history) return;
          set({
            botThinking: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      return {
        ...initial(),

        async startGame({ opponent, color, timeControl, customMinutes, customIncrement }) {
          const playerColor = resolveColor(color);
          const cm = customMinutes ?? get().customMinutes;
          const cinc = customIncrement ?? get().customIncrement;
          const tc = tcMs(timeControl, cm, cinc);
          const baseMs = tc?.base ?? 0;
          set({
            ...initial(),
            opponent,
            playerColor,
            timeControl,
            customMinutes: cm,
            customIncrement: cinc,
            whiteTimeMs: baseMs,
            blackTimeMs: baseMs,
            status: "playing",
            lastTickAt: Date.now(),
            startedAt: Date.now(),
            // The board stays turned, unless the visitor gets the other colour.
            turned: get().turned && get().playerColor === playerColor,
          });
          // If user is black, bot moves first.
          if (playerColor === "b") {
            await requestBotMove();
          }
        },

        selectSquare(sq) {
          set({ selectedSquare: sq });
        },

        userMove(from, to, promotion) {
          const st = get();
          if (st.status !== "playing") return false;
          if (st.scrubIndex !== null) return false;
          const chess = replay(st.initialFen, st.history);
          if (chess.turn() !== st.playerColor) return false;

          // Promotion check: if pawn reaching last rank, defer until user picks piece.
          if (!promotion) {
            const piece = chess.get(from);
            if (
              piece &&
              piece.type === "p" &&
              ((piece.color === "w" && to[1] === "8") ||
                (piece.color === "b" && to[1] === "1"))
            ) {
              // Verify the move is otherwise legal before opening the popover.
              const legalMoves = chess.moves({ square: from, verbose: true });
              if (!legalMoves.some((m: Move) => m.to === to)) return false;
              set({ pendingPromotion: { from, to }, selectedSquare: null });
              return false;
            }
          }

          let move: Move | null;
          try {
            move = chess.move({ from, to, promotion });
          } catch {
            return false;
          }
          if (!move) return false;

          const inc = tcMs(st.timeControl, st.customMinutes, st.customIncrement)?.inc ?? 0;
          const whiteTimeMs =
            st.timeControl === "unlimited"
              ? st.whiteTimeMs
              : st.playerColor === "w"
              ? st.whiteTimeMs + inc
              : st.whiteTimeMs;
          const blackTimeMs =
            st.timeControl === "unlimited"
              ? st.blackTimeMs
              : st.playerColor === "b"
              ? st.blackTimeMs + inc
              : st.blackTimeMs;

          const uci = move.from + move.to + (move.promotion ?? "");
          const term = terminalState(chess);
          let result: GameState["result"] = null;
          let endReason: EndReason | null = null;
          let status: GameStatus = "playing";
          // Same one-move lifecycle as the bot side — clear unless a trigger
          // on this move says otherwise.
          let speech: GameState["lastBotMessage"] = null;

          if (term) {
            status = "ended";
            result = term.reason === "checkmate" ? "user" : term.result;
            endReason = term.reason;
            const trig: SpeechTrigger =
              result === "user" ? "loss" : result === "bot" ? "win" : "draw";
            speech = makeQuip(st.opponent, trig);
          } else if (chess.inCheck()) {
            speech = makeQuip(st.opponent, "check-received");
          }

          set({
            fen: chess.fen(),
            history: [...st.history, uci],
            moveList: [...st.moveList, { uci, san: move.san }],
            info: term ? describeLength(st.history.length + 1) : "",
            selectedSquare: null,
            pendingPromotion: null,
            hintHighlight: null,
            whiteTimeMs,
            blackTimeMs,
            lastTickAt: Date.now(),
            status,
            result,
            endReason,
            lastBotMessage: speech,
          });

          if (status === "playing") {
            requestBotMove();
          }
          return true;
        },

        applyPendingPromotion(piece) {
          const st = get();
          if (!st.pendingPromotion) return;
          const { from, to } = st.pendingPromotion;
          get().userMove(from, to, piece);
        },

        cancelPromotion() {
          set({ pendingPromotion: null });
        },

        takeback() {
          const st = get();
          if (st.endReason === "resign" || st.endReason === "timeout") {
            set({ info: "This game is over. Start a new one." });
            return;
          }
          const left = pliesAfterTakeback(st);
          if (left === null) {
            set({ info: "You have not moved yet, so there is nothing to take back." });
            return;
          }
          const newHistory = st.history.slice(0, left);
          const newMoveList = st.moveList.slice(0, left);
          set({
            fen: replay(st.initialFen, newHistory).fen(),
            history: newHistory,
            moveList: newMoveList,
            status: "playing",
            result: null,
            endReason: null,
            info:
              st.history.length - left === 2 ? "Took back one move each." : "Took back your move.",
            lastTickAt: Date.now(),
            selectedSquare: null,
            pendingPromotion: null,
            hintHighlight: null,
            scrubIndex: null,
            lastBotMessage: null,
            botThinking: false,
            error: null,
          });
        },

        askBot: requestBotMove,

        resign() {
          const st = get();
          if (st.status !== "playing") return;
          set({
            status: "ended",
            result: "bot",
            endReason: "resign",
            info: describeLength(st.history.length),
            selectedSquare: null,
            pendingPromotion: null,
            botThinking: false,
            error: null,
            lastBotMessage: makeQuip(st.opponent, "win"),
          });
        },

        async rematch() {
          const st = get();
          await get().startGame({
            opponent: st.opponent,
            color: st.playerColor === "w" ? "b" : "w",
            timeControl: st.timeControl,
            customMinutes: st.customMinutes,
            customIncrement: st.customIncrement,
          });
        },

        async requestHint() {
          const st = get();
          if (st.status !== "playing") {
            set({ info: "This game is over, so there is no hint." });
            return;
          }
          if (replay(st.initialFen, st.history).turn() !== st.playerColor) return;
          set({ info: "Nomad is looking for a hint." });
          let next: Partial<GameState>;
          try {
            const res = await api.hint({ fen: st.initialFen, history: st.history });
            next = {
              info: `Nomad would play ${res.san}.`,
              hintHighlight: { from: res.uci.slice(0, 2), to: res.uci.slice(2, 4) },
              selectedSquare: null,
            };
          } catch {
            next = { info: "Nomad did not give a hint. Your game is still here." };
          }
          // The visitor may have moved while Nomad was looking.
          if (get().history === st.history && get().status === "playing") set(next);
        },

        newGame() {
          set({ ...initial(), status: "idle" });
        },

        discardSaved() {
          set({ ...initial(), status: "idle" });
        },

        turnBoard() {
          set({ turned: !get().turned });
        },

        scrubTo(ply) {
          set({ scrubIndex: ply });
        },

        tickClock() {
          const st = get();
          if (st.status !== "playing") return;
          if (st.timeControl === "unlimited") return;
          if (st.lastTickAt === null) return;
          const now = Date.now();
          // The clocks wait for the first move.
          if (st.history.length === 0) {
            set({ lastTickAt: now });
            return;
          }
          const chess = new Chess(st.fen);
          const delta = now - st.lastTickAt;
          const turn = chess.turn();
          const whiteTimeMs =
            turn === "w" ? Math.max(0, st.whiteTimeMs - delta) : st.whiteTimeMs;
          const blackTimeMs =
            turn === "b" ? Math.max(0, st.blackTimeMs - delta) : st.blackTimeMs;
          if (whiteTimeMs <= 0 || blackTimeMs <= 0) {
            const userTimedOut =
              (st.playerColor === "w" && whiteTimeMs <= 0) ||
              (st.playerColor === "b" && blackTimeMs <= 0);
            set({
              whiteTimeMs,
              blackTimeMs,
              lastTickAt: now,
              status: "ended",
              result: userTimedOut ? "bot" : "user",
              endReason: "timeout",
              info: describeLength(st.history.length),
              selectedSquare: null,
              pendingPromotion: null,
              botThinking: false,
              error: null,
              lastBotMessage: makeQuip(st.opponent, userTimedOut ? "win" : "loss"),
            });
            return;
          }
          set({ whiteTimeMs, blackTimeMs, lastTickAt: now });
        },
      };
    },
    {
      name: "chess-room:game",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        initialFen: s.initialFen,
        fen: s.fen,
        history: s.history,
        moveList: s.moveList,
        status: s.status,
        result: s.result,
        endReason: s.endReason,
        opponent: s.opponent,
        playerColor: s.playerColor,
        timeControl: s.timeControl,
        customMinutes: s.customMinutes,
        customIncrement: s.customIncrement,
        whiteTimeMs: s.whiteTimeMs,
        blackTimeMs: s.blackTimeMs,
        startedAt: s.startedAt,
        info: s.info,
        turned: s.turned,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (!state.initialFen) state.initialFen = INITIAL_FEN;
          state.lastTickAt = Date.now();
          state.botThinking = false;
          state.error = null;
          state.hintHighlight = null;
          state.pendingPromotion = null;
          state.scrubIndex = null;
          state.selectedSquare = null;
        }
      },
    },
  ),
);

export function formatClock(ms: number): string {
  if (ms <= 0) return "0:00";
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function legalMovesFrom(fen: string, square: Square): Move[] {
  const chess = new Chess(fen);
  return chess.moves({ square, verbose: true });
}

export function pieceAt(fen: string, square: Square) {
  return new Chess(fen).get(square);
}

export function isInCheck(fen: string): boolean {
  return new Chess(fen).inCheck();
}

export function checkedKingSquare(fen: string): Square | null {
  const chess = new Chess(fen);
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === "k" && cell.color === turn) {
        return cell.square;
      }
    }
  }
  return null;
}

export function lastMoveSquares(history: string[]): { from: Square; to: Square } | null {
  if (history.length === 0) return null;
  const uci = history[history.length - 1];
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
  };
}

// Who won and how, in one line.
export function describeEnd(
  bot: Bot,
  result: "user" | "bot" | "draw" | null,
  reason: EndReason | null,
): string {
  const winner = result === "user" ? "You win" : `${BOT_NAME[bot]} wins`;
  switch (reason) {
    case "checkmate":
      return `${winner} by checkmate`;
    case "timeout":
      return `${winner} on time`;
    case "resign":
      return `You resigned. ${winner}`;
    case "stalemate":
      return "Draw by stalemate";
    case "threefold":
      return "Draw by repetition";
    case "fifty-move":
      return "Draw by the fifty-move rule";
    case "insufficient":
      return "Draw. Too few pieces are left to win";
    default:
      return "Game over";
  }
}
