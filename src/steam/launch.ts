// Follows a game Steam is starting, step by step, to know how long a launch may be covered.
import { attempt, steam } from "./globals.ts";

const SECOND = 1000;
/** Longest a launch is covered, whatever Steam reports. */
const LIMIT = 120 * SECOND;
/** The last steps, which show nothing but Steam's loading screen. */
const LOADING = ["CreatingProcess", "WaitingGameWindow", "Completed"];

/** How long a step may stay covered. One that takes longer may be asking something, or showing progress. */
export function patience(task: string): number {
  if (LOADING.includes(task)) return 45 * SECOND;
  return task.startsWith("Show") ? SECOND : 6 * SECOND;
}

/** A launch as Steam tells of it, with Steam's number for it. */
export interface Begun {
  gameid: string;
  action: number;
}

/** Tells of every game that Steam starts, wherever it was started from. */
export function onLaunch(started: (launch: Begun) => void): () => void {
  const it: any = attempt(() => steam.client.Apps.RegisterForGameActionStart((id: number, app: unknown, name: string) => name === "LaunchApp" && started({ gameid: String(app), action: id })));
  return () => void attempt(() => it?.unregister?.());
}

/**
 * Calls `reveal` once, when Steam's own screens should show again: the launch failed, needs an
 * answer, is slow, or the game has closed. Returns a function that stops watching.
 * `gone` tells whether Steam has left the page the game was started from. `action` is Steam's
 * number for the launch, if it has already begun.
 */
export function watchLaunch(gameid: string, gone: () => boolean, reveal: () => void, action?: number): () => void {
  let running = false;
  let loading = false;
  let timer: ReturnType<typeof setTimeout>;
  const registrations: any[] = [];
  const stop = () => {
    clearTimeout(timer);
    clearTimeout(limit);
    registrations.splice(0).forEach((it) => attempt(() => it?.unregister?.()));
  };
  const finish = () => (stop(), reveal());
  const wait = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(finish, ms);
  };
  const limit = setTimeout(finish, LIMIT);
  // Without any news, trust the page: still where we were means nothing started.
  timer = setTimeout(() => (gone() ? wait(10 * SECOND) : finish()), 5 * SECOND);
  if (action !== undefined) wait(patience("Starting"));

  const on = (register: () => unknown) => registrations.push(attempt(register));
  const ours = (id: number, app: unknown, name: string) => {
    if (name !== "LaunchApp" || String(app) !== gameid) return false;
    action = id;
    return true;
  };
  const step = (task: string) => {
    if (task === "Failed" || task === "Cancelled") return finish();
    loading = LOADING.includes(task);
    wait(patience(task));
  };
  on(() => steam.client.Apps.RegisterForGameActionStart((id: number, app: string, name: string) => ours(id, app, name) && step("Starting")));
  on(() => steam.client.Apps.RegisterForGameActionTaskChange((id: number, app: string, name: string, task: string) => ours(id, app, name) && step(String(task))));
  // Steam answers some of these itself at once, and the next step then sets a new time.
  on(() => steam.client.Apps.RegisterForGameActionUserRequest((id: number, app: string, name: string) => ours(id, app, name) && wait(SECOND)));
  on(() => steam.client.Apps.RegisterForGameActionShowError((id: number) => id === action && finish()));
  on(() => steam.client.Apps.RegisterForGameActionEnd((id: number) => id === action && wait(running || loading ? patience("Completed") : 3 * SECOND)));
  on(() => steam.client.GameSessions.RegisterForAppLifetimeNotifications((app: { bRunning?: boolean }) => {
    if (app?.bRunning) running = true;
    else if (running) finish();
  }));
  return stop;
}
