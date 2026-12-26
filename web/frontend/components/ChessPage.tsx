"use client";

import { useEffect, useState } from "react";
import { GameOptions } from "./GameOptions";
import { HowItWorks } from "./HowItWorks";
import { PlayPanel } from "./PlayPanel";
import type { Opponent } from "@/lib/api";
import { BOT_NAME, useGame } from "@/lib/game";
import { useSettings } from "@/lib/settings";

function startGame(opponent: Opponent) {
  const { color, timeControl, customMinutes, customIncrement } = useSettings.getState();
  useGame.getState().startGame({ opponent, color, timeControl, customMinutes, customIncrement });
}

export function ChessPage({ asked }: { asked: Opponent | null }) {
  const [article, setArticle] = useState(false);
  const opponent = useGame((s) => s.opponent);
  const status = useGame((s) => s.status);
  const timeControl = useGame((s) => s.timeControl);
  const botThinking = useGame((s) => s.botThinking);

  // Read the saved game, or start one. A program in the address wins, once:
  // after that the address is clean, so a reload keeps the game.
  useEffect(() => {
    useSettings.persist.rehydrate();
    useGame.persist.rehydrate();
    const game = useGame.getState();
    if (game.status === "idle" || (asked && asked !== game.opponent)) {
      startGame(asked ?? game.opponent);
    } else {
      game.askBot();
    }
    if (asked) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
  }, [asked]);

  // An address with a section of the article opens the article.
  useEffect(() => {
    const open = () => {
      const section = document.getElementById(window.location.hash.slice(1));
      if (!section?.closest("article")) return;
      setArticle(true);
      requestAnimationFrame(() => section.scrollIntoView());
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  useEffect(() => {
    if (status !== "playing" || timeControl === "unlimited") return;
    const id = setInterval(() => useGame.getState().tickClock(), 250);
    return () => clearInterval(id);
  }, [status, timeControl]);

  // The left and right arrow keys go through the moves, except on the board
  // and in a field, where they have another use.
  useEffect(() => {
    if (article) return;
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step || (e.target as HTMLElement).closest?.(".board, input, select")) return;
      const { history, scrubIndex, scrubTo } = useGame.getState();
      const newest = history.length - 1;
      const to = (scrubIndex ?? newest) + step;
      if (to < -1 || to > newest) return;
      e.preventDefault();
      scrubTo(to === newest ? null : to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [article]);

  useEffect(() => {
    const name = BOT_NAME[opponent];
    document.title = article
      ? "How it works: Nomad and Echo"
      : status === "ended"
        ? `Game over: ${name}`
        : botThinking
          ? `${name} to move`
          : `Your move: ${name}`;
  }, [article, opponent, status, botThinking]);

  const play = (bot: Opponent) => {
    setArticle(false);
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    if (bot !== opponent) startGame(bot);
  };

  return (
    <>
      <div className="tabs">
        {(["nomad", "echo"] as const).map((bot) => (
          <button
            key={bot}
            type="button"
            aria-pressed={!article && opponent === bot}
            onClick={() => play(bot)}
          >
            Play {BOT_NAME[bot]}
          </button>
        ))}
        <button type="button" aria-pressed={article} onClick={() => setArticle(true)}>
          How it works
        </button>
      </div>
      <main className={article ? "panel article" : "panel"}>
        <section hidden={article}>
          <PlayPanel onNewGame={() => startGame(opponent)} />
          <GameOptions onNewGame={() => startGame(opponent)} />
        </section>
        <article hidden={!article}>
          <HowItWorks />
        </article>
      </main>
    </>
  );
}
