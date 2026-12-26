import type { ComponentType } from "react";

export const globals = new Map<string, ComponentType>();
export const patches = new Map<string, ((route: any) => any)[]>();
export const routerHook = {
  addPatch: (path: string, patch: any) => (patches.set(path, [...(patches.get(path) ?? []), patch]), (globalThis as any).redraw?.(), patch),
  addGlobalComponent: (name: string, component: ComponentType) => (globals.set(name, component), (globalThis as any).redraw?.()),
  removeGlobalComponent: (name: string) => (globals.delete(name), (globalThis as any).redraw?.()),
  removePatch: (path: string, patch: any) => (patches.set(path, (patches.get(path) ?? []).filter((p) => p !== patch)), (globalThis as any).redraw?.()),
};
export const definePlugin = (setup: any) => setup;
