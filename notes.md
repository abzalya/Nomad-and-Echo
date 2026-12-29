# Notes

A log of what has been done, newest first. Match results are wins - losses - draws. Every match and profile is in `nomad/test/testing.md`.

## 2026-12-29: what stays on the site
- Kept: clocks, resign, the lines of the bots, the settings, random colour, the names of openings.
- Removed, and only in git history: the hint (with `/api/hint` and `HINT_THINK_MS`), the button that saves the game, and `web/frontend/parked/`.
- Nomad stays at "about 1900 Elo" in public texts. Its last match says about 1840.
- `web/README.md` is the guide to the site.

## 2026-12-26: the site in the shared identity
- The commit before this work is `81ceb84f1afa06d7f5ae65cd686325895f05154c`.
- The site is one page now, from the spec `4-chess.md` in the `abzal-identity` skill.
- Fixed on the way: a stuck game after an error, threefold repetition, the PGN, your own time.
- The engines did not change. Open points are in `PLANS.md`.

## 2026-12-24: notes moved
Project notes, plans and to-do lists now live in `CLAUDE.md`, `PLANS.md` and this file.

## Deployment, 2026-05-28 to 2026-06-01
- 06-01: Traefik takes plain HTTP and the Cloudflare tunnel handles TLS. No certificates on the server.
- 06-01: GitHub Actions builds the four images for Intel and ARM and pushes them to GitHub's registry. The Raspberry Pi comes first, a Mac Pro later. The browser now calls `/api` on the site's own address, so one image fits any domain.
- 05-31: fixes after a review: all settings in one env file with a committed example, limits on request sizes, pinned dependencies, containers no longer run as root.
- 05-28: Docker files and three compose files (shared, local, production).

## Site, 2026-05-27 to 2026-05-28
- 05-28: Next.js frontend: landing page, play page with setup, clocks, hints, takeback, move list and end-of-game window. Bot lines are in `lib/quips.ts`, one list per bot and trigger. The game start has no line on purpose.
- 05-28: Echo service, and the gateway as the only public API.
- 05-27: Nomad service. It replays the whole game on every request, so it stores nothing. The same commit rewrote `legalMoves` and brought in the en passant crash listed in `PLANS.md`.

## Echo, 2026-05-24 to 2026-05-25
- 05-25: Maia search raised from 1 to 3 nodes, for a little tactical sense.
- 05-24: Maia through lc0 takes over once the book ends.
- 05-24: v0.1, a UCI engine that plays from the book only, with random moves after it.
- 05-24: game fetcher for chess.com, book builder and a tool to inspect the book. The current book comes from 8,206 games and has 219,281 positions.

## Nomad v1.0, 2026-05-22 to 2026-05-23
- 05-23: v1.0 released. About 1840 Elo over 250 games against Stockfish set to 1900.
- 05-22: endgame knowledge (king and pawns, uncatchable pawns, connected passed pawns, wrong bishop). With all of it on, v1.0pre lost 31-48-21 to v0.16, so the first two were switched off.
- 05-22: code moved into `nomad/` to make room for Echo. The pygame board was dropped.

## Nomad v0.10 to v0.16: a smarter search, 2026-05-12 to 2026-05-22
- v0.16 (05-22): the Komodo opening book (`komodo.bin`), read by a small Polyglot reader. 36-30-34 against v0.15, about +21 Elo.
- 05-20: a time management experiment lost every game on time. The code stayed, with its multipliers at 1.
- v0.15 (05-19): check extensions and a pawn structure cache. 45-32-23, about +45.
- v0.14 (05-19): aspiration windows. 45-31-24, about +49.
- v0.13 (05-17 to 05-19): principal variation search, about +60. Reverse futility pruning came back on top of it for +38. Razoring was neutral and stayed.
- v0.12 (05-15 to 05-17): late move reductions, about +34. The first build also had three kinds of pruning and lazy evaluation, and lost 21-63-16. The pruning was switched off again. Lesson: add one feature at a time.
- v0.11 (05-15): static exchange evaluation and delta pruning, about +40. FEN parsing was added so that test games can start from varied openings.
- v0.10 (05-12): killer moves and history ordering. +195 against v0.8, and 57-41-2 against Stockfish 1700, about 1756 Elo.

## Nomad v0.5 to v0.9: speed, 2026-05-06 to 2026-05-12
- v0.9 (05-11): legal move generation with pin masks, and faster ray attacks. It collapsed as Black against v0.8 (7-34-9). At first this looked like a bug. After v0.10 it was put down to a slower engine and noise.
- 05-12: fixed en passant while in check. It had lost one game for an illegal move.
- v0.8 (05-10): plain integer move flags and a captures-only generator, which doubled the speed from the start position. 56-18-26 against v0.7. Against Stockfish: 71-28-1 at 1500, 48-47-5 at 1600, 40-52-8 at 1700, so about 1600 Elo.
- v0.7 (05-09): pawn, king, rook and bishop evaluation, and null-move pruning. 83 of 100 games against v0.6 were draws because the search was too shallow, so a profiler was written, with AI help.
- 05-08: fixed repetition scores, scores spoiled when time ran out, and mate distances.
- v0.6 (05-07): faster move generation. 82-10-8 against Stockfish 1320.
- v0.5 (05-06): switched to PyPy. 67-28-5 against Stockfish 1320, with no losses on time.

## Nomad v0.1 to v0.4: first engine, 2026-05-04 to 2026-05-05
- v0.2 to v0.4 (05-05): iterative deepening, time management, captures search and a transposition table. At most 1 win in 100 against Stockfish 1320, mostly lost on time.
- v0.1 (05-05): material and piece-square evaluation with alpha-beta search, over UCI.

## The board and the rules, 2026-04-20 to 2026-05-02
- 05-01: Zobrist hashing, threefold repetition, and a perft test that was correct to depth 5.
- 04-28 to 04-30: sliding pieces, check, mate, stalemate, en passant, promotion, castling and draws.
- 04-20: started, with a bitboard board and a pygame window.
