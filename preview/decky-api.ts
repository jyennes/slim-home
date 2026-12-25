export const patches: ((route: any) => any)[] = [];
export const routerHook = {
  addPatch: (_path: string, patch: any) => (patches.push(patch), patch),
  removePatch: (_path: string, patch: any) => void patches.splice(patches.indexOf(patch), 1),
};
export const definePlugin = (setup: any) => setup;
