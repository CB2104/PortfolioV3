export function normalizePath(path: string): string {
  return path.replace(/\/+$/, "") || "/";
}

function isSpanish(path: string): boolean {
  return path === "/es" || path.startsWith("/es/");
}

/** Only full-page, same-root navigation is eligible; archive detail opens a modal. */
export function shouldAnimateNavigation(current: string, href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return false;
  try {
    const from = normalizePath(new URL(current, "https://portfolio.invalid").pathname);
    const target = new URL(href, "https://portfolio.invalid");
    if (target.origin !== "https://portfolio.invalid") return false;
    const to = normalizePath(target.pathname);
    if (from === to || isSpanish(from) !== isSpanish(to)) return false;
    const archive = isSpanish(from) ? "/es/projects" : "/projects";
    if (from === archive && to.startsWith(`${archive}/`)) return false;
    return true;
  } catch {
    return false;
  }
}
