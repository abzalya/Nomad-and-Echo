const SECTIONS = [
  ["search", "How Nomad searches"],
  ["tests", "How I tested it"],
  ["book", "Echo\u2019s opening book"],
  ["maia", "Maia"],
  ["here", "On this site"],
] as const;

// From nomad/test/testing.md: 100 games in each row.
const TESTS = [
  ["0.5", "A faster Python, PyPy", "Stockfish at 1320", 67, 28, 5],
  ["0.8", "Faster lists of moves", "Nomad 0.7", 56, 18, 26],
  ["0.10", "A better order of moves", "Stockfish at 1700", 57, 41, 2],
  ["0.12, first try", "Five new parts at once", "Nomad 0.11", 21, 63, 16],
  ["0.14", "A narrower range of scores", "Nomad 0.13", 45, 31, 24],
  ["0.15", "A longer look at checks", "Nomad 0.14", 45, 32, 23],
  ["0.16", "An opening book", "Nomad 0.15", 36, 30, 34],
] as const;

function Heading({ index }: { index: number }) {
  const [id, text] = SECTIONS[index];
  return <h2 id={id}>{text}</h2>;
}

export function HowItWorks() {
  return (
    <>
      <h1>How it works</h1>
      <p>
        <b>Nomad and Echo are two programs that play chess.</b> Nomad works a move out. Echo
        remembers what I played, and asks a model of a human player when it has no memory of the
        position.
      </p>
      <nav className="contents" aria-label="Contents">
        <b>Contents</b>
        <ol>
          {SECTIONS.map(([id, text]) => (
            <li key={id}>
              <a href={`#${id}`}>{text}</a>
            </li>
          ))}
        </ol>
      </nav>

      <Heading index={0} />
      <p>
        Nomad tries a move, then each answer, then each answer to that. One move by one side is a
        ply. At the end of a line it gives the position a number: it counts the pieces, and looks at
        where they stand, at the pawns, at the rooks and at the safety of each king.
      </p>
      <p>There are far too many lines to follow all of them. These ideas make it possible:</p>
      <ul>
        <li>
          <b>Alpha-beta.</b> Nomad leaves a line as soon as it is worse than one that it already
          has.
        </li>
        <li>
          <b>One ply more each time.</b> It searches one ply deep, then two, then three, until its
          time is up. The best move of one round is the first move of the next.
        </li>
        <li>
          <b>No stop in the middle of an exchange.</b> It follows the captures until the position is
          quiet, and only then counts.
        </li>
        <li>
          <b>Memory.</b> Different moves often lead to the same position. Nomad stores what it found
          and does not do the work twice.
        </li>
        <li>
          <b>Less time for unlikely moves.</b> A quiet move late in the list gets a shorter search
          first, and a full one only if it surprises.
        </li>
      </ul>
      <p>
        After each move, the page says how many plies ahead Nomad looked and how many positions that
        took.
      </p>

      <Heading index={1} />
      <p>
        A new version played 100 games against the last one, or against Stockfish with its strength
        turned down. These are some of the matches:
      </p>
      <div className="table-scroll">
        <table className="wikitable">
          <thead>
            <tr>
              <th scope="col">Nomad</th>
              <th scope="col">New in this version</th>
              <th scope="col">Against</th>
              <th scope="col" className="num">
                Won
              </th>
              <th scope="col" className="num">
                Lost
              </th>
              <th scope="col" className="num">
                Drawn
              </th>
            </tr>
          </thead>
          <tbody>
            {TESTS.map(([version, change, against, won, lost, drawn]) => (
              <tr key={version}>
                <th scope="row">{version}</th>
                <td>{change}</td>
                <td>{against}</td>
                <td className="num">{won}</td>
                <td className="num">{lost}</td>
                <td className="num">{drawn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">100 games in each row, played with cutechess-cli.</p>
      <p>
        The first try at version 0.12 had five new parts and was about 155 Elo weaker. To add them all
        at once was a mistake. I took them out and tested them one at a time.
      </p>
      <p>
        A profiler showed where the time went. From version 0.7 to 0.8, the same search went from
        15.1 seconds to 8.3.
      </p>
      <p>
        Version 1.0 is from May 2026. Its last test was 250 games against Stockfish at 1900 Elo.
      </p>

      <Heading index={2} />
      <p>
        The book holds 219,281 positions from 8,206 of my own games on chess.com. For each position it
        knows which moves I played, and how often. Echo picks one of them at random, and a move that I
        played often comes up often.
      </p>
      <p>
        My blunders are still in there. Echo should play like me, not better. The book usually ends
        after 8 to 15 plies.
      </p>

      <Heading index={3} />
      <p>
        When the book has no move,{" "}
        <a href="https://github.com/CSSLab/maia-chess">Maia</a> gives one. Maia is a neural network
        that predicts what a person of a certain rating would play. Its authors describe it in{" "}
        <a href="https://arxiv.org/abs/2006.01855">a paper</a>. Echo uses the version for a rating of
        1700.
      </p>
      <p>
        Maia runs in a program called lc0, with a search of only 3 positions for each move. A real
        search would find better moves, and then Echo would play like any other engine.
      </p>

      <Heading index={4} />
      <p>
        Nomad is weaker here than in the tests. There it ran on PyPy, which is much faster, and later
        with an opening book. Here it runs on normal Python without the book.
      </p>
      <p>
        The server does not store your game. This browser keeps it, and sends all the moves each time.
        Each program works on one move at a time, so sometimes you wait for the game of somebody else.
      </p>
    </>
  );
}
