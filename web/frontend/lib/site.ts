// Address of the home page, without a slash at the end. The server reads it for
// each request, so SITE_URL can replace it without a new image.
export function siteUrl(): string {
  const fallback = process.env.NODE_ENV === "production" ? "https://aamirbay.me" : "http://localhost:3000";
  return (process.env.SITE_URL || fallback).replace(/\/+$/, "");
}
