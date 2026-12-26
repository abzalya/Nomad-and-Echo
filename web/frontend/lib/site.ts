// Address of the home page, without a slash at the end. The server reads it for
// each request, so one image works on any domain. Empty if it is not known.
export function siteUrl(): string {
  const fallback = process.env.NODE_ENV === "production" ? "" : "http://localhost:3000";
  return (process.env.SITE_URL || fallback).replace(/\/+$/, "");
}
