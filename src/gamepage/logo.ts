// Where our game page puts the logo, in CSS pixels, for the styles in css.ts and for the logo that travels there from Home.

/** Space under the play bar, and the bar's height. Steam's footer is hidden here. */
export const GAP = 14;
export const BAR = 80;
/** From the bottom of the screen to the logo, and from the left. */
export const LOGO = { bottom: GAP + BAR + 34, left: 24 };
/** In the game menu: shares of the screen, from its top right corner. */
export const MENU_LOGO = { top: 0.13, right: 0.045, width: 0.3, height: 0.2 };

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A logo is never drawn larger than it is. */
export function logoBox(menu: boolean, natural: { w: number; h: number }, screen: { w: number; h: number }): Box {
  const most = menu ? { w: MENU_LOGO.width * screen.w, h: MENU_LOGO.height * screen.h } : { w: 0.4 * screen.w, h: 0.26 * screen.h };
  const scale = Math.min(1, most.w / natural.w, most.h / natural.h);
  const w = natural.w * scale, h = natural.h * scale;
  return menu ? { x: screen.w * (1 - MENU_LOGO.right) - w, y: MENU_LOGO.top * screen.h, w, h } : { x: LOGO.left, y: screen.h - LOGO.bottom - h, w, h };
}

/** The transform that puts something drawn at `at` where `to` is, with its top left corner as the origin. */
export const onto = (at: Box, to: Box) => `translate(${to.x - at.x}px, ${to.y - at.y}px) scale(${to.w / at.w})`;
