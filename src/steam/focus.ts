// Which part of Steam the controller is on. Steam keeps this apart from the browser's own focus.
import { getGamepadNavigationTrees } from "@decky/ui";
import { attempt, type Loose } from "./globals.ts";

/** Steam's number for a controller, as the one who moves the focus. */
const GAMEPAD = 1;
const MOST = 5000;

/** The controller is on something in `el`. Not told by `gpfocuswithin`, which Steam can leave behind. */
export const hasFocus = (el: Element) => !!el.querySelector(".gpfocus");

/** Puts the controller on `el`. */
export function takeFocus(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  attempt(() => {
    const left = (Array.from(getGamepadNavigationTrees() ?? []) as Loose[]).map((tree) => tree?.m_Root ?? tree?.Root);
    for (let i = 0; left.length && i < MOST; i++) {
      const node = left.pop();
      if (node && (node.m_element ?? node.Element) === el) return void node.BTakeFocus?.(GAMEPAD);
      if (Array.isArray(node?.m_rgChildren)) left.push(...node.m_rgChildren);
    }
  });
}
