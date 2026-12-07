const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const normalizedBasePath = basePath.replace(/\/+$/, "");
const githubRawPublicUrl = "https://raw.githubusercontent.com/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/main/public";

export function sitePublicPath(path: string): string {
  if (/^\/downloads\/.*\.(exe|dll|bat)$/i.test(path)) {
    return `${githubRawPublicUrl}${path}`;
  }

  if (!basePath || !path.startsWith("/") || path.startsWith("//")) {
    return path;
  }

  return `${normalizedBasePath}${path}`;
}

export function stripSiteBasePath(pathname: string): string {
  if (!normalizedBasePath) return pathname;
  if (pathname === normalizedBasePath) return "/";
  if (pathname.startsWith(`${normalizedBasePath}/`)) {
    return pathname.slice(normalizedBasePath.length);
  }
  return pathname;
}
