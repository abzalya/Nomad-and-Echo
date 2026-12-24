# CLAUDE.md

Three parts: Nomad (`nomad/`, the user's own engine), Echo (`echo/`, plays like the user) and the site (`web/`). Run everything from the repo root. Treat the repo as public: keep private details out of it.

## Quick checks
There is no test suite or linter. These take a second or two:
```
venv/bin/python -c "import sys; sys.path[:0]=['.','nomad/test']; from nomad.core.board import GameState; from perft import perft; print([perft(GameState(),d) for d in (1,2,3)])"   # [20, 400, 8902]
printf 'uci\nposition startpos\ngo movetime 500\nquit\n' | venv/bin/python nomad/engine/uci.py
printf 'uci\nsetoption name BookOnly value true\nisready\nposition startpos\ngo\nquit\n' | venv/bin/python -m echo.uci
venv/bin/python echo/inspect_book.py stats
```
- `nomad/test/perft_test.py` goes to depth 5. It is slow, and depth 5 can't pass until the en passant bug in `PLANS.md` is fixed.
- `venv/` (Python 3.13) runs Nomad, Echo's book mode and the book scripts. It has none of the web packages.

## Nomad
- The user writes this engine by hand, without AI, on purpose (see `nomad/README.md`). Don't write or rewrite code in `nomad/core` or `nomad/engine` unless asked to. AI help with profiling and test tools has been fine.
- `generateMoves` returns legal moves, except en passant: that one isn't checked. Every caller has to test it after `applyMove`.
- Add one search or evaluation feature at a time, and play 100 games against the last version before keeping it. The first v0.12 build added five at once and lost about 155 Elo, and each one had to be isolated to find out why.
- `nomad/test/testing.md` has the result of every match. Since v0.5 they were played under PyPy, with cutechess-cli and Ordo. This Mac has none of those, and normal Python is much slower, so don't judge strength here.
- `go depth N` searches only that depth, without iterative deepening. `go infinite` never comes back, because `stop` isn't handled.
- Keep `HARD_TIME_LIMIT_MULTI` and `INSTABILITY_TIME_LIMIT_MULTI` at 1: raising them lost every game on time.

## Echo
- `echo/` must not import Nomad. It uses `python-chess` to read games and to hash positions, and the book's keys are that hash (`chess.polyglot.zobrist_hash`).
- lc0 runs as a separate process, so no machine learning packages are needed. Keep the search at 3 nodes and never use `movetime`: Maia predicts human moves, and a real search on top makes it play like a normal engine.
- The book holds only the user's own moves, weighted by how often they were played. Blunders stay in. The aim is to play like the user, not better.
- `echo/bin/` and `echo/artifacts/` aren't in git. This Mac has the book and the raw games but not lc0 or the Maia weights, so only `BookOnly` works here (random moves once the book ends).
- The default is Maia 1700 (`echo/config.py`), so it needs `maia-1700.pb.gz`. `echo/README` and the UCI option list still say 1500.
- UCI options only count before the first `isready`, which builds the engine.

## Site
- With Docker: `cd web && docker compose up --build`. It needs a Linux lc0 and the Maia weights in `echo/` first. The production command is at the top of `docker-compose.prod.yml`.
- Without Docker, the commands in `web/README` are for Windows. On this Mac use `venv/bin/python -m uvicorn ...`, after installing the three `web/*/requirements.txt`. For the frontend: `bun install`, then `NEXT_PUBLIC_API_URL=http://localhost:8000 bun dev`. Without that variable, `/api` goes to a host called `gateway`, which only exists inside Docker.
- The services keep no game state, so a restart can't break a game. Each request has all the moves, and `fen` is the position the game started from, not the current one.
- Each bot works on one move at a time (a lock). The gateway gives up after the thinking time plus 5 seconds.
- The browser only calls `/api` on its own address. That way one image works on any domain, and the browser never needs CORS.
- Pushing to `main` with changes in `web/`, `nomad/` or `echo/` rebuilds all four images and moves `latest`. To roll back, set `TAG=sha-<short hash>`, with the `sha-` prefix.
- The Echo image that GitHub builds has no lc0, weights or book, so the server has to supply them. Echo's `/health` answers 200 even when Echo failed to start: read the `status` text.
- Hints always come from Nomad, because Echo's would be bad on purpose.
- The landing page must not import `lib/game.ts`. It only links to `/play`, so it can be redesigned without risk to the game.
- Design: light mode only, because the warm cream look is the identity. DM Sans for words, DM Mono for numbers and chess notation. The wordmark is lowercase DM Mono with its second half in the accent colour. No drop shadows, no exclamation marks. `chess-room` is a placeholder name.
- Board colours are repeated in `globals.css`, `GameBoard.tsx` and `DecorativeBoard.tsx`. Change all three.
