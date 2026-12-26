// Deciding whether a GitHub release is a newer, installable version. No Steam or Decky here.

export const REPO = "jyennes/slim-home";

export interface Update {
  version: string;
  url: string;
  sha256: string;
}

/** The numbers to compare, in order. A finished 1.2.0 comes after every 1.2.0-beta.n. */
const parse = (version: string) => {
  const [, major, minor, patch, beta] = /^v?(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/.exec(version) ?? [];
  return major === undefined ? undefined : [major, minor, patch, beta ?? Infinity].map(Number);
};

export const isTest = (version: string) => /-beta\.\d+$/.test(version);

export function isNewer(candidate: string, current: string): boolean {
  const a = parse(candidate);
  const b = parse(current);
  if (!a || !b) return false;
  const i = a.findIndex((n, at) => n !== b[at]);
  return i >= 0 && a[i] > b[i];
}

/** The newest update in a list of releases, for Decks that get test versions as well as finished ones. */
export function newestUpdate(releases: any, current: string): Update | undefined {
  let newest: Update | undefined;
  for (const release of Array.isArray(releases) ? releases : []) newest = updateFrom(release, newest?.version ?? current, true) ?? newest;
  return newest;
}

/** The update in a release, or undefined. Anything without a checksum, or hosted elsewhere, is refused, and so are
 * test versions unless they are asked for. */
export function updateFrom(release: any, current: string, tests = false): Update | undefined {
  const version = String(release?.tag_name ?? "").replace(/^v/, "");
  if (release?.draft || (!tests && (release?.prerelease || isTest(version))) || !isNewer(version, current)) return undefined;
  const asset = release.assets?.find?.((a: any) => a?.name === `SlimHome-v${version}.zip`);
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? "")?.[1];
  const url = String(asset?.browser_download_url ?? "");
  if (!sha256 || !url.startsWith(`https://github.com/${REPO}/releases/download/`)) return undefined;
  return { version, url, sha256 };
}
