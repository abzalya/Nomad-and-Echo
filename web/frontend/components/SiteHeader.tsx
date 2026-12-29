const LINKS = [
  ["Home", "/"],
  ["Projects", "/#projects"],
  ["Photographs", "/photographs"],
  ["CV", "/cv"],
];

// The same header as on the other sites.
export function SiteHeader({ site }: { site: string }) {
  return (
    <header className="site-header">
      <a className="site-name" href={`${site}/`}>
        Abzal Amirbay
      </a>
      <nav className="site-nav" aria-label="Site">
        {LINKS.map(([name, path]) => (
          <a key={name} href={site + path}>
            {name}
          </a>
        ))}
      </nav>
    </header>
  );
}
