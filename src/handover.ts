// Keeps our place on Steam's home while Decky swaps one version of the plugin for another.
//
// Decky removes the old plugin before it loads the new one. If our route patch went with it, Steam
// could redraw in between, show its own home, and stay there until the user visited another page.
// So the patch is added once and never removed. It holds only a slot, which asks this shared
// registry what to draw; with nothing registered it draws Steam's own home.
// Slots outlive the version that made them, so every version must keep the registry's shape.
import { type ComponentType, createElement, Fragment, type ReactNode, useSyncExternalStore } from "react";

type HomeComponent = ComponentType<{ original: ReactNode }>;
interface Router {
  addPatch(path: string, patch: (route: any) => any): unknown;
}
interface Registry {
  Current?: HomeComponent;
  listeners: Set<() => void>;
  /** Marks which start of the plugin last took the screen. */
  owner?: object;
  /** The router holding our slot. Decky makes a new one when Decky itself restarts. */
  router?: Router;
}

const registry: Registry = ((globalThis as any).__slimHome ??= { listeners: new Set() });

/** How long the old version stays on screen for the new one to replace it. */
const HOLD_MS = 3000;

function setCurrent(Current: HomeComponent | undefined) {
  registry.Current = Current;
  registry.listeners.forEach((notify) => notify());
}

export function Slot({ original }: { original: ReactNode }) {
  const Current = useSyncExternalStore(
    (notify) => (registry.listeners.add(notify), () => void registry.listeners.delete(notify)),
    () => registry.Current,
  );
  return Current ? createElement(Current, { original }) : createElement(Fragment, null, original);
}

/** Draw this home from now on. Returns a function that gives the screen back, unless a new version takes it first. */
export function takeOver(router: Router, path: string, Home: HomeComponent): () => void {
  if (registry.router !== router) {
    registry.router = router;
    router.addPatch(path, (route) => {
      if (route.children) route.children = createElement(Slot, { original: route.children });
      return route;
    });
  }
  const owner = (registry.owner = {});
  setCurrent(Home);
  return () => void setTimeout(() => {
    if (registry.owner === owner) setCurrent(undefined);
  }, HOLD_MS);
}
