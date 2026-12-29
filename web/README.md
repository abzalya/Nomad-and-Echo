# Nomad and Echo: guide to the site

This guide tells you what to change, where, and how. The files of the page are described in [`frontend/README.md`](frontend/README.md).

Public address: https://chess.aamirbay.me

| Folder | What it does | Port |
| --- | --- | --- |
| `frontend/` | The page | 3001 |
| `gateway/` | Takes the requests of the page and asks the correct bot | 8000 |
| `nomad/` | Connects the Nomad engine to the gateway | 8001 |
| `echo/` | Connects Echo to the gateway | 8002 |

The engines are in `../nomad` and `../echo`, not in this folder.

## Run it on your computer

Run these commands in the root folder of the repo.

1. Install the packages once:

   ```bash
   venv/bin/python -m pip install -r web/nomad/requirements.txt -r web/echo/requirements.txt -r web/gateway/requirements.txt
   ```

2. Start each service in its own terminal:

   ```bash
   venv/bin/python -m uvicorn main:app --app-dir web/nomad --port 8001
   venv/bin/python -m uvicorn main:app --app-dir web/echo --port 8002
   venv/bin/python -m uvicorn main:app --app-dir web/gateway --port 8000
   ```

3. Start the page in a fourth terminal:

   ```bash
   cd web/frontend && bun install && NEXT_PUBLIC_API_URL=http://localhost:8000 bun dev
   ```

4. Open http://localhost:3001.

On Windows, use `.\venv\Scripts\python.exe` in place of `venv/bin/python`.

Echo needs lc0, the Maia weights and the book. If they are not on your computer, only Nomad answers. To use the book without lc0, set `ECHO_BOOK_ONLY=true` before you start Echo.

## What to change, and where

| I want to change | File |
| --- | --- |
| The article How it works | `frontend/components/HowItWorks.tsx` |
| The table of test matches | `TESTS` in the same file |
| What the bots say | `frontend/lib/quips.ts` |
| The names of openings | `frontend/lib/openings.ts` |
| The time controls | `TIMES` in `frontend/components/GameOptions.tsx`, and `TimeControl` in `frontend/lib/game.ts` |
| The settings and their first values | `CHECKS` in `GameOptions.tsx`, and `frontend/lib/settings.ts` |
| The title in the browser tab | `frontend/app/layout.tsx` |
| The four links at the top | `frontend/components/SiteHeader.tsx` |
| A style that only this site needs | `frontend/app/chess.css` |
| How long Nomad thinks | `UNLIMITED_THINK_MS` in `.env` |
| The rating of Maia for Echo | `MAIA_ELO` in `.env`. Its weights must be on the server. |

Do not edit `frontend/app/globals.css`. It is a copy of the `abzal-identity` skill. Change the skill, then copy the file again.

## Add a line that a bot says

Open `frontend/lib/quips.ts` and add a string to a list:

```ts
"big-capture": ["A reasonable trade.", "Your new line."],
```

The page chooses one line of the list at random. An empty list says nothing.

## Add an opening

Open `frontend/lib/openings.ts` and add a line with the moves from move one:

```ts
{ moves: ["e4", "e5", "f4"], name: "King's Gambit" },
```

If more than one line agrees with the game, the page shows the one with the most moves.

## Publish

1. Merge your change into `main`. GitHub then builds the four images. This takes some minutes.
2. On the server, get the images and start them:

   ```bash
   cd web
   docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

3. To go back to an older version, set `TAG=sha-<short hash>` in `.env` and do step 2 again.

The settings of the server are in `web/.env`. `.env.example` shows all of them. Only `CHESS_DOMAIN` is necessary: `CHESS_DOMAIN=chess.aamirbay.me`. Set `SITE_URL` only if the home page moves from https://aamirbay.me.

## Check your change

```bash
cd web/frontend && bunx tsc --noEmit && bun run build
```
