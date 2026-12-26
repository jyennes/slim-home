// Keeps our place on Steam's home while Decky swaps one version of the plugin for another.
//
// Decky removes the old plugin before it loads the new one. If our route patch went with it, Steam
// could redraw in between, show its own home, and stay there until the user visited another page.
// So the patch is added once and never removed. It holds only a slot, which asks this shared
// registry what to draw; with nothing registered it draws Steam's own home.
// Slots outlive the version that made them, so every version must keep the registry's shape.
import { type ComponentType, createElement, Fragment, type ReactNode, useSyncExternalStore } from "react";

type PageComponent = ComponentType<{ original: ReactNode }>;
interface Router {
  addPatch(path: string, patch: (route: any) => any): unknown;
  removePatch(path: string, patch: any): void;
}
interface Registry {
  Current?: PageComponent;
  listeners: Set<() => void>;
  /** The newest version's settings. Missing if only versions before 0.8.0-beta.10 have run. */
  Panel?: ComponentType;
  /** Marks which start of the plugin last took the screen. */
  owner?: object;
  /** The router holding our slot. Decky makes a new one when Decky itself restarts. */
  router?: Router;
  /** Our Library. All of these are missing if only versions without one have run. */
  Library?: PageComponent;
  libraryOwner?: object;
  libraryPatch?: { router: Router; path: string; patch: unknown };
}

const registry: Registry = ((globalThis as any).__slimHome ??= { listeners: new Set() });

/** How long the old version stays on screen for the new one to replace it. */
const HOLD_MS = 3000;

function setCurrent(Current: PageComponent | undefined) {
  registry.Current = Current;
  registry.listeners.forEach((notify) => notify());
}

const subscribe = (notify: () => void) => (registry.listeners.add(notify), () => void registry.listeners.delete(notify));

export function Slot({ original }: { original: ReactNode }) {
  const Current = useSyncExternalStore(subscribe, () => registry.Current);
  return Current ? createElement(Current, { original }) : createElement(Fragment, null, original);
}

/** Our settings. Decky keeps an open panel on the old version after an update, so this draws the newest one's instead. */
export function PanelSlot() {
  const Panel = useSyncExternalStore(subscribe, () => registry.Panel);
  return Panel ? createElement(Panel) : null;
}

/** Draw this home and these settings from now on. Returns a function that gives the screen back, unless a new version takes it first. */
export function takeOver(router: Router, path: string, Home: PageComponent, Panel: ComponentType): () => void {
  if (registry.router !== router) {
    registry.router = router;
    router.addPatch(path, (route) => {
      if (route.children) route.children = createElement(Slot, { original: route.children });
      return route;
    });
  }
  const owner = (registry.owner = {});
  registry.Panel = Panel;
  setCurrent(Home);
  return () => void setTimeout(() => {
    if (registry.owner === owner) setCurrent(undefined);
  }, HOLD_MS);
}

/** A list, and not one element: a plugin that changes Steam's Library may look inside what this returns, and stops at a list. */
export function LibrarySlot({ original }: { original: ReactNode }) {
  const Library = useSyncExternalStore(subscribe, () => registry.Library);
  return [Library ? createElement(Library, { key: "slim-home", original }) : createElement(Fragment, { key: "steam" }, original)] as ReactNode;
}

/**
 * Steam's Library page. Unlike the home's, this patch is there only while our Library is in use, so that other plugins which
 * change that page find it as Steam made it. It stays through an update, as the home does. `show` can be called again and again.
 */
export function takeLibrary(router: Router, path: string, Library: PageComponent) {
  const owner = (registry.libraryOwner = {});
  const show = (on: boolean) => {
    const old = registry.libraryPatch;
    if (old && (!on || old.router !== router)) {
      registry.libraryPatch = undefined;
      try {
        old.router.removePatch(old.path, old.patch);
      } catch {
        /* a Decky that is gone */
      }
    }
    registry.Library = on ? Library : undefined;
    if (on && !registry.libraryPatch) {
      const patch = (route: any) => {
        if (route.children) route.children = createElement(LibrarySlot, { original: route.children });
        return route;
      };
      registry.libraryPatch = { router, path, patch };
      router.addPatch(path, patch);
    }
    registry.listeners.forEach((notify) => notify());
  };
  return {
    show,
    giveBack: () => void setTimeout(() => {
      if (registry.libraryOwner === owner) show(false);
    }, HOLD_MS),
  };
}
