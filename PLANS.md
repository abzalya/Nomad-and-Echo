# Plans

Nothing is in progress. The last work was the redesign of the site in December 2026.

## Bugs, most urgent first
1. **Nomad crashes when an en passant capture is possible.** `legalMoves` in `nomad/core/move_generator.py` adds the en passant move to the list it is looping over and flips the side to move once too often, so the next step raises `StopIteration`. Try `e2e4 a7a6 e4e5 d7d5`. On the site Nomad stops answering, also when only the user could capture. Two takebacks usually help. Over UCI the engine stops. It came with the Nomad adapter on 2026-05-27, so the v1.0 matches weren't affected.
2. **The pawn cache mixes up games that start from a FEN.** `gamestate_from_fen` keeps the pawn hash of the normal start position. When one engine process plays from several openings, it can reuse pawn scores from another game. The test matches from `openings.epd` since v0.15 may be affected. The site isn't.
3. **Fetching games twice in one month adds that month twice**, which skews the book. `echo/fetcher.py` appends the current month on every run.

## Site: open points after the redesign
The spec is `4-chess.md` in the `abzal-identity` skill.
- The page says "Still thinking." after five seconds, without "This position is hard.": Nomad has a fixed time, so a long wait means a busy server.
- Decide what stays: random colour, clocks, hint, resign, save the game, the three settings, the names of openings and the lines that the bots say.
- Decide what comes back from `web/frontend/parked/`: landing page, About window (its links are placeholders and its text about Echo is wrong), welcome window, end-of-game window.
- Decide if a piece slides for 120 ms, as it does now.
- Test the page with the real Echo. It was tested with a stand-in for the book, lc0 and Maia.
- Set `SITE_URL` in `web/.env` on the server. Without it, the name and the four links at the top are only words.
- Sounds were planned for move, capture, check, castling, promotion and game end.
- Only 20 openings are recognised by name.
- If the landing page comes back: rotate its position through some interesting ones, say which games they are from, and maybe link to the game.

## Nomad
The numbers are the user's own priorities within each group, lower first.
- Evaluation: mobility, a bonus for having more legal moves (5). Keep the evaluation in the transposition table so it isn't computed again (7).
- Speed: magic bitboards, precomputed attack tables for sliding pieces (7). If speed is still the limit, rewrite the hot paths in C with pybind11.
- Move ordering: maybe generate moves in stages. Not decided.
- Connected rooks were left out of the evaluation because they are expensive to compute.
- Endgame knowledge: `king_and_pawn` and `unchatable_pawns` are switched off because they cost Elo. Tune them, then test them one at a time.
- Add a perft test that starts from a FEN. The FEN parser is done, but this needs bug 1 fixed first.
- `nomad/README.md` has a longer v2.0 list with expected gains. Three of its rows are already in: aspiration windows, check extensions and the pawn hash table.

## Echo
- Add a delay that feels like human thinking. Echo answers almost instantly.

## Open questions
- How strong is Nomad? The README says 1900 to 2000, the last match says about 1840, and the site says about 1900.
- Should Nomad on the site use PyPy and its opening book? It runs on normal Python without the book, so it is weaker there than in the matches.
- Which Maia level should Echo use? The code uses 1700. The README and the UCI option list say 1500.
- The READMEs need a refresh. `echo/README` says 1 node (it is 3) and tells you to get the 1500 weights.

## Ideas left out of version 1
None are started: difficulty levels, live engine output, reviewing a finished game, premoves, a Lichess account for Echo, and giving recent games more weight in Echo's book. Links to share a game would need stored games, which the site avoids today.
