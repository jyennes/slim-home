import type { ComponentType } from "react";

export const globals = new Map<string, ComponentType>();
export const patches: ((route: any) => any)[] = [];
export const routerHook = {
  addPatch: (_path: string, patch: any) => (patches.push(patch), patch),
  addGlobalComponent: (name: string, component: ComponentType) => (globals.set(name, component), (globalThis as any).redraw?.()),
  removeGlobalComponent: (name: string) => (globals.delete(name), (globalThis as any).redraw?.()),
  removePatch: (_path: string, patch: any) => void patches.splice(patches.indexOf(patch), 1),
};
export const definePlugin = (setup: any) => setup;
