"use client";

import { useGame, type TimeControl } from "@/lib/game";
import { downloadPgn } from "@/lib/pgn";
import { useSettings, type Settings } from "@/lib/settings";

const COLOURS = [
  ["w", "White"],
  ["b", "Black"],
  ["random", "Random"],
] as const;
const TIMES: [TimeControl, string][] = [
  ["unlimited", "No clock"],
  ["1+0", "1 minute"],
  ["3+2", "3 minutes, 2 seconds for each move"],
  ["10+0", "10 minutes"],
  ["15+10", "15 minutes, 10 seconds for each move"],
  ["custom", "Your own"],
];
const CHECKS = [
  ["showDots", "Show legal squares"],
  ["showCoords", "Show letters and numbers"],
  ["autoPromoteQueen", "Always promote to a queen"],
] as const;

// Everything that the first two columns do not need.
export function GameOptions({ onNewGame }: { onNewGame: () => void }) {
  const settings = useSettings();
  const resign = useGame((s) => s.resign);
  const requestHint = useGame((s) => s.requestHint);

  // Colour and time are for the next game. If the visitor has not moved yet,
  // that is this game.
  const change = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    settings.set(key, value);
    const { history, playerColor, status } = useGame.getState();
    if (status === "playing" && history.length <= (playerColor === "w" ? 0 : 1)) onNewGame();
  };
  const number = (key: "customMinutes" | "customIncrement", min: number, max: number, text: string) => (
    <label className="field-row">
      {text}
      <input
        className="field"
        type="number"
        min={min}
        max={max}
        defaultValue={settings[key]}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        onBlur={(e) => {
          const n = Math.min(max, Math.max(min, Math.round(Number(e.target.value)) || min));
          e.target.value = String(n);
          if (n !== settings[key]) change(key, n);
        }}
      />
    </label>
  );

  return (
    <>
      <h2>Options</h2>
      <div className="button-row options">
        <div className="field-row">
          <span>Your colour</span>
          <div className="toggle" role="group" aria-label="Your colour">
            {COLOURS.map(([id, text]) => (
              <button
                key={id}
                type="button"
                aria-pressed={settings.color === id}
                onClick={() => change("color", id)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
        <label className="field-row">
          Time for each side
          <select
            className="field"
            value={settings.timeControl}
            onChange={(e) => change("timeControl", e.target.value as TimeControl)}
          >
            {TIMES.map(([id, text]) => (
              <option key={id} value={id}>
                {text}
              </option>
            ))}
          </select>
        </label>
        {settings.timeControl === "custom" && (
          <>
            {number("customMinutes", 1, 180, "Minutes")}
            {number("customIncrement", 0, 60, "Seconds for each move")}
          </>
        )}
      </div>
      <p className="note">
        A new colour or time starts with the next new game. A hint always comes from Nomad.
      </p>
      <div className="button-row options">
        <button type="button" className="button" onClick={() => requestHint()}>
          Show a hint
        </button>
        <button type="button" className="button" onClick={() => downloadPgn(useGame.getState())}>
          Save the game
        </button>
        <button type="button" className="button" onClick={() => resign()}>
          Resign
        </button>
        {CHECKS.map(([key, text]) => (
          <label key={key} className="field-row">
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => settings.set(key, e.target.checked)}
            />
            {text}
          </label>
        ))}
      </div>
    </>
  );
}
