/**
 * Same-site path to return to, without the store-mode parameters (`mode`, `qr`). Anything that could leave
 * the site (absolute URL, protocol-relative, backslashes) becomes the home page: no open redirect.
 */
export function safeReturnPath(raw: unknown) {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || /[\\\s]/.test(raw)) return "/";
  const url = new URL(raw, "http://local");
  if (url.host !== "local") return "/";
  url.searchParams.delete("mode");
  url.searchParams.delete("qr");
  return url.pathname + url.search;
}
