// Finds what a part of Steam draws in another window.
import type { Loose } from "./globals.ts";

/** React's name for something drawn in another place of the page, or in another window. */
const PORTAL = 4;
const MOST = 400;

/** Where React drew the children of `el` that are in another window. */
export function portalFrom(el: Element): HTMLElement | undefined {
  const key = Object.keys(el).find((name) => name.startsWith("__reactFiber$") || name.startsWith("__reactInternalInstance$"));
  const start = key && (el as Loose)[key];
  // React keeps two copies, and an element can point at the older one.
  for (const fiber of [start, start?.alternate]) {
    const left = [fiber?.child];
    for (let i = 0; left.length && i < MOST; i++) {
      const at = left.pop();
      if (!at) continue;
      const to = at.tag === PORTAL && at.stateNode?.containerInfo;
      if (to?.ownerDocument && to.ownerDocument !== el.ownerDocument) return to;
      left.push(at.sibling, at.child);
    }
  }
  return undefined;
}
