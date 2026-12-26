import { BOT_NAME, replay, type GameSnapshot } from "./game";

// Saves the game on the visitor's computer, as a PGN file.
export function downloadPgn(game: GameSnapshot) {
  const chess = replay(game.initialFen, game.history);
  const bot = BOT_NAME[game.opponent];
  const userIsWhite = game.playerColor === "w";
  const whiteWon = game.result === (userIsWhite ? "user" : "bot");
  chess.setHeader("Event", `Game against ${bot}`);
  chess.setHeader("White", userIsWhite ? "You" : bot);
  chess.setHeader("Black", userIsWhite ? bot : "You");
  chess.setHeader(
    "Result",
    !game.result ? "*" : game.result === "draw" ? "1/2-1/2" : whiteWon ? "1-0" : "0-1",
  );
  const url = URL.createObjectURL(new Blob([chess.pgn()], { type: "application/x-chess-pgn" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${game.opponent}-${Date.now()}.pgn`;
  a.click();
  URL.revokeObjectURL(url);
}
