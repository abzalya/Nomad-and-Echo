import { ChessPage } from "@/components/ChessPage";
import { SiteHeader } from "@/components/SiteHeader";
import { siteUrl } from "@/lib/site";

// Rendered for each request: SITE_URL is known only when the server runs.
export const dynamic = "force-dynamic";

// /?opponent=echo opens the page with Echo selected.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ opponent?: string }>;
}) {
  const { opponent } = await searchParams;
  return (
    <div className="page">
      <SiteHeader site={siteUrl()} />
      <ChessPage asked={opponent === "echo" || opponent === "nomad" ? opponent : null} />
    </div>
  );
}
