// Keeps the launch art on screen while Steam opens its game page and loading screen behind it.
//
// The cover is a copy of Home, or of our Library, as it looks at that moment, on top of everything in Steam's window, so
// nothing jumps, every look gets it, and Steam's own pages are left alone. It has no React and no
// handlers. A press while it is up only removes it: whatever is behind could be a question.
import { artworkOf, firstLoadable } from "../steam/artwork";
import { type Begun, watchLaunch } from "../steam/launch";
import type { Game } from "../steam/library";
import { dialogCount, sideMenuOpen, watchSideMenus } from "../steam/shell";

/** The press that starts a game can come through again here. */
const SETTLE_MS = 700;
const FADE_MS = 200;
const PRESSES = ["vgp_onbuttondown", "vgp_onok", "vgp_oncancel", "keydown"];

let close: ((fade?: boolean) => void) | undefined;
/** Takes away the picture of opening.ts, if one is up. */
let closeOther: (() => void) | undefined;
export const whenClosing = (run: () => void) => void (closeOther = run);
export const closeCover = () => (closeOther?.(), close?.(false));
export const coverUp = () => close !== undefined;

/** Adds the art and logo that had not loaded when the cover was made. Our Library is closed by then, so they cannot come from the screen that was copied. */
function complete(cover: HTMLElement, game: Game) {
  const { hero, logo } = artworkOf(game);
  const add = (to: Element, url: string) => {
    const image = cover.ownerDocument.createElement("img");
    image.src = url;
    image.alt = "";
    to.append(image);
  };
  const back = cover.querySelector(".sh-stage > .sh-back");
  if (back) void firstLoadable(hero).then((url) => url && back.lastElementChild?.getAttribute("src") !== url && add(back, url));
  const name = cover.querySelector(":is(.xb-launch, .sh-hub, .cn-info) .sh-logo");
  if (name && !name.firstElementChild) void firstLoadable(logo).then((url) => {
    if (url) return add(name, url);
    const title = cover.ownerDocument.createElement("div");
    title.className = "sh-title";
    title.textContent = game.name;
    name.append(title);
  });
}

/** A still copy of Home or our Library, exactly as it looks now, to put above everything. Not on screen yet. */
export function copyOf(home: HTMLElement): { cover: HTMLElement; stage: HTMLElement } | undefined {
  const cover = home.cloneNode(true) as HTMLElement;
  const stage = cover.querySelector<HTMLElement>(".sh-stage");
  if (!stage) return undefined;
  cover.setAttribute("aria-hidden", "true");
  cover.dataset.slimHomeCover = "";
  cover.style.zIndex = "2147483000";
  stage.removeAttribute("tabindex");
  // Moving art stays where it is now.
  const art = home.querySelectorAll<HTMLElement>(".sh-back :is(img, canvas)");
  cover.querySelectorAll<HTMLElement>(".sh-back :is(img, canvas)").forEach((copy, i) => (copy.style.transform = home.ownerDocument.defaultView?.getComputedStyle(art[i]).transform ?? ""));
  // Only what is new fades in. The rest is already on screen, so draw it at once. The dots keep moving.
  cover.querySelectorAll<HTMLElement>("*").forEach((el) => !el.matches(".xb-launch, .sh-dots i") && el.style?.setProperty("animation", "none"));
  cover.querySelectorAll("img").forEach((img) => (img.decoding = "sync"));
  // A copied canvas is empty.
  const drawn = home.querySelectorAll("canvas");
  cover.querySelectorAll("canvas").forEach((copy, i) => drawn[i].width && drawn[i].height && copy.getContext("2d")?.drawImage(drawn[i], 0, 0));
  stage.dataset.launching = "false";
  return { cover, stage };
}

/**
 * `onPage` tells whether the screen the game was started from is still the one showing. `begun` is a launch
 * that Steam has told of already. Then the cover comes in over Steam's own page, so it fades in.
 */
export function showCover(home: HTMLElement, game: Game, onPage: () => boolean, begun?: Begun) {
  closeCover();
  const doc = home.ownerDocument;
  const copy = copyOf(home);
  if (!copy) return;
  const { cover, stage } = copy;
  if (begun) cover.style.opacity = "0";
  doc.body.append(cover);
  void stage.offsetWidth; // so that the change below is animated
  stage.dataset.launching = "true";
  complete(cover, game);
  cover.style.transition = `opacity ${FADE_MS}ms`;
  cover.style.opacity = "1";

  const started = Date.now();
  const dialogs = dialogCount(doc);
  const swallow = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
    if (Date.now() - started > SETTLE_MS) close?.();
  };
  PRESSES.forEach((name) => doc.addEventListener(name, swallow, true));
  cover.addEventListener("click", swallow, true);
  const stops = [
    watchLaunch(begun?.gameid ?? game.gameid, () => !onPage(), () => close?.(), begun?.action),
    watchSideMenus(() => sideMenuOpen() && close?.(false)),
  ];
  const look = setInterval(() => dialogCount(doc) > dialogs && close?.(), 200);

  close = (fade = true) => {
    close = undefined;
    clearInterval(look);
    stops.forEach((stop) => stop());
    const release = () => PRESSES.forEach((name) => doc.removeEventListener(name, swallow, true));
    if (!fade) return release(), cover.remove();
    cover.style.pointerEvents = "none";
    cover.style.opacity = "0";
    // One press arrives as several events, so keep stopping them for a moment.
    setTimeout(() => (release(), cover.remove()), FADE_MS);
  };
}
