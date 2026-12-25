// After an update, Decky replaces the plugin but Steam does not redraw the home until the user
// visits another page. So the part placed in Steam's route is only a slot. It asks a shared
// registry what to draw, which lets a new version take over a slot an older one left on screen.
// Every version must keep this registry's shape.
import { ComponentType, ReactNode, useSyncExternalStore } from "react";

type HomeComponent = ComponentType<{ original: ReactNode }>;
interface Registry {
  Current?: HomeComponent;
  listeners: Set<() => void>;
}

const registry: Registry = ((globalThis as any).__slimHome ??= { listeners: new Set() });

function setCurrent(Current: HomeComponent | undefined) {
  registry.Current = Current;
  registry.listeners.forEach((notify) => notify());
}

/** Draw this home from now on. Returns a function that gives the screen back to Steam. */
export function takeOver(Home: HomeComponent): () => void {
  setCurrent(Home);
  return () => {
    if (registry.Current === Home) setCurrent(undefined);
  };
}

export function Slot({ original }: { original: ReactNode }) {
  const Current = useSyncExternalStore(
    (notify) => (registry.listeners.add(notify), () => void registry.listeners.delete(notify)),
    () => registry.Current,
  );
  return Current ? <Current original={original} /> : <>{original}</>;
}
