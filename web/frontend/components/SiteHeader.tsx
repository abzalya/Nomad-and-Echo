const LINKS = [
  ["Home", "/"],
  ["Projects", "/#projects"],
  ["Photographs", "/photographs"],
  ["CV", "/cv"],
];

// The same header as on the other sites. Without an address it shows only words.
export function SiteHeader({ site }: { site: string }) {
  return (
    <header className="site-header">
      {site ? (
        <a className="site-name" href={`${site}/`}>
          Abzal Amirbay
        </a>
      ) : (
        <span className="site-name">Abzal Amirbay</span>
      )}
      <nav className="site-nav" aria-label="Site">
        {LINKS.map(([name, path]) =>
          site ? (
            <a key={name} href={site + path}>
              {name}
            </a>
          ) : (
            <span key={name}>{name}</span>
          ),
        )}
      </nav>
    </header>
  );
}
