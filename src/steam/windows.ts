// The Steam menu and Quick Access are not in the same window as Home, so styles for them must be put in theirs.
import { getGamepadNavigationTrees } from "@decky/ui";
import { attempt } from "./globals";

/** Steam's names for the parts that the controller can be in. */
const MENUS = ["MainNavMenuContainer", "QuickAccess-NA"];

/** The windows that Steam has made for its side menus so far. */
export function sideMenuWindows(): Document[] {
  const trees = attempt(() => Array.from(getGamepadNavigationTrees() ?? []) as any[]) ?? [];
  const docs = trees.map((tree) => attempt(() => (MENUS.includes(tree.m_ID) ? (tree.Root ?? tree.m_Root)?.Element ?? tree.m_Root?.m_element : undefined)?.ownerDocument as Document | undefined));
  return [...new Set(docs.filter((doc): doc is Document => !!doc?.head))];
}
