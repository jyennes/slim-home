// The Steam menu and Quick Access are not in the same window as Home, so styles for them must be put in theirs.
import { getGamepadNavigationTrees } from "@decky/ui";
import { attempt } from "./globals";

/** Steam's ids for what fills these windows. The controller's trees have the same names. */
const MENUS = ["MainNavMenuContainer", "QuickAccess-NA"];

/** The windows that Steam has made for its side menus so far. Looked for in two ways, as either can change. */
export function sideMenuWindows(): Document[] {
  const trees = attempt(() => Array.from(getGamepadNavigationTrees() ?? []) as any[]) ?? [];
  const fromTrees = trees.map((tree) => attempt(() => (MENUS.includes(tree.m_ID) ? tree.Root?.Element?.ownerDocument : undefined)));
  const popups = attempt(() => Array.from((globalThis as any).g_PopupManager.GetPopups()) as any[]) ?? [];
  const fromPopups = popups.map((popup) => attempt(() => {
    const doc = (popup.m_popup ?? popup.window)?.document;
    return MENUS.some((id) => doc.getElementById(id)) ? doc : undefined;
  }));
  return [...new Set([...fromTrees, ...fromPopups].filter((doc): doc is Document => !!doc?.head))];
}
