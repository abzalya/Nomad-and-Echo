# Nomad and Echo: the site

**The site** is one page on which a visitor plays chess against Nomad or Echo.

| | |
| --- | --- |
| Written in | TypeScript, Next.js, chess.js, zustand |
| Look | The `abzal-identity` skill, spec `4-chess.md` |
| Needs | The gateway in `web/gateway`, which talks to Nomad and Echo |
| Runs on | http://localhost:3001 in development |

## Use it

1. Start Nomad, Echo and the gateway. The commands are in `../README.md`, which also tells what to change where.
2. Run `bun install`.
3. Run `NEXT_PUBLIC_API_URL=http://localhost:8000 bun dev`.

`SITE_URL` is the address of the home page, for the links at the top. In development it is http://localhost:3000. In production it is https://aamirbay.me.

`/?opponent=echo` opens the page with Echo. `/#maia` and the other section names open the article. `/play` sends old links to the page.

## Files

| File | Use |
| --- | --- |
| `app/page.tsx` | The page. The server renders it for each request, because it reads `SITE_URL`. |
| `app/globals.css` | An exact copy of the shared identity. Do not edit it. |
| `app/chess.css` | The few styles that the identity does not have. |
| `components/ChessPage.tsx` | The tabs. It also loads the saved game or starts a new one. |
| `components/PlayPanel.tsx` | The board, the status box, the clocks and the three buttons. |
| `components/ChessBoard.tsx` | The board: click, drag, keyboard. |
| `components/GameOptions.tsx` | Colour, time, resign and settings. |
| `components/HowItWorks.tsx` | The article. |
| `lib/game.ts` | The game. It is saved in the browser, so a reload keeps it. |

## Good to know

- `chess.js` decides which moves are legal and when the game ends. The server only gives a move.
- If the server does not answer, the page keeps the game and shows a button to try again.
- The clocks start after the first move.
