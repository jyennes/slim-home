import { Router } from "@decky/ui";
import { useSyncExternalStore } from "react";
import { version as CURRENT } from "../../package.json";
import { getSettings, updateSettings } from "../settings";
import { attempt } from "../steam/globals";
import { onHomePage } from "../steam/shell";
import { isTest, newestUpdate, REPO, Update, updateFrom } from "./release";

export { CURRENT };

const MINUTE = 60_000;
const CHECK_EVERY = 6 * 60 * MINUTE;
const OFFERED = "slim-home:offered-update";
const UPDATE = 2; // Decky's InstallType.UPDATE

export interface UpdateState {
  status: "idle" | "checking" | "current" | "available" | "failed";
  update?: Update;
}

let state: UpdateState = { status: "idle" };
let lastCheck = 0;
let run = 0;
const listeners = new Set<() => void>();
const set = (next: UpdateState) => {
  state = next;
  listeners.forEach((notify) => notify());
};

export const useUpdate = () =>
  useSyncExternalStore((notify) => (listeners.add(notify), () => void listeners.delete(notify)), () => state);

export async function check() {
  if (state.status === "checking") return;
  lastCheck = Date.now();
  const mine = ++run;
  const tests = !!getSettings().testVersions;
  set({ ...state, status: "checking" });
  try {
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases${tests ? "?per_page=10" : "/latest"}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const found = await response.json();
    if (mine !== run) return;
    const update = tests ? newestUpdate(found, CURRENT) : updateFrom(found, CURRENT);
    set(update ? { status: "available", update } : { status: "current" });
  } catch (error) {
    console.warn("[Slim Home] update check failed", error);
    if (mine === run) set({ status: "failed", update: state.update });
  }
}

/** Forgets what was found for the other kind of version, even by a check that is still running, and looks again. */
export function setTestVersions(on: boolean) {
  updateSettings({ testVersions: on });
  run++;
  set({ status: "idle" });
  void check();
}

/** Opens Decky's own update prompt. Decky downloads the file, verifies the checksum and installs it. */
export async function offer({ url, version, sha256 }: Update) {
  attempt(() => localStorage.setItem(OFFERED, version));
  await (window as any).DeckyBackend.call("utilities/install_plugin", url, "Slim Home", version, sha256, UPDATE);
}

const alreadyOffered = (version: string) => attempt(() => localStorage.getItem(OFFERED)) === version;

/** Prompts once per version, and only on the home with no game running. */
async function tick() {
  if (!getSettings().autoUpdate) return;
  if (Date.now() - lastCheck > CHECK_EVERY) await check();
  const { update } = state;
  if (update && !alreadyOffered(update.version) && onHomePage() && !attempt(() => Router.MainRunningApp))
    await offer(update).catch((error) => console.warn("[Slim Home] could not show the update", error));
}

export function startUpdates(): () => void {
  // Installing a test version is asking for the next ones, until that is turned off.
  if (isTest(CURRENT) && getSettings().testVersions === undefined) updateSettings({ testVersions: true });
  const first = setTimeout(tick, MINUTE); // let Steam finish starting
  const timer = setInterval(tick, 10 * MINUTE);
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
