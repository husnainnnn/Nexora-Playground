// Base-path aware pathname helper.
// GitHub Pages serves the site under /Nexora-Playground/, so a raw
// pathname like /Nexora-Playground/dashboard must be normalised before
// comparing it with app routes. Local dev has no base path.

export function normalizePathname(pathname: string | null): string {
  if (!pathname) return "/";
  const base = "/Nexora-Playground";
  let path = pathname;
  if (path.startsWith(base)) path = path.slice(base.length) || "/";
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path || "/";
}
