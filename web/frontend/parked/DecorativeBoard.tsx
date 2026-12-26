"use client";

import { ChessBoard } from "@/components/ChessBoard";

// Landing endgame position (R+P vs R+2P · black to move).
export const LANDING_FEN = "6k1/5p1p/8/3r4/6P1/5K2/R7/8 b - - 0 1";

export function DecorativeBoard({
  fen,
  orientation = "white",
}: {
  fen: string;
  orientation?: "white" | "black";
}) {
  return <ChessBoard fen={fen} turned={orientation === "black"} />;
}
