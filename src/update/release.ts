// Deciding whether a GitHub release is a newer, installable version. No Steam or Decky here.

export const REPO = "jyennes/slim-home";

export interface Update {
  version: string;
  url: string;
  sha256: string;
}

const parse = (version: string) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version)?.slice(1).map(Number);

/** Test versions (1.2.0-beta.1) are never offered, but someone using one is offered the finished 1.2.0. */
export function isNewer(candidate: string, current: string): boolean {
  const finished = current.replace(/-beta\.\d+$/, "");
  const a = parse(candidate);
  const b = parse(finished);
  if (!a || !b) return false;
  const i = a.findIndex((n, at) => n !== b[at]);
  return i >= 0 ? a[i] > b[i] : finished !== current;
}

/** The update in a release, or undefined. Anything without a checksum, or hosted elsewhere, is refused. */
export function updateFrom(release: any, current: string): Update | undefined {
  const version = String(release?.tag_name ?? "").replace(/^v/, "");
  if (release?.draft || release?.prerelease || !isNewer(version, current)) return undefined;
  const asset = release.assets?.find?.((a: any) => a?.name === `SlimHome-v${version}.zip`);
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? "")?.[1];
  const url = String(asset?.browser_download_url ?? "");
  if (!sha256 || !url.startsWith(`https://github.com/${REPO}/releases/download/`)) return undefined;
  return { version, url, sha256 };
}
