// Keeps the launch art on screen while Steam opens its game page and loading screen behind it.
//
// The cover is a copy of Home, or of our Library, as it looks at that moment, on top of everything in Steam's window, so
// nothing jumps, every look gets it, and Steam's own pages are left alone. It has no React and no
// handlers. A press while it is up only removes it: whatever is behind could be a question.
import { watchLaunch } from "../steam/launch";
import { dialogCount, sideMenuOpen, watchSideMenus } from "../steam/shell";

/** The press that starts a game can come through again here. */
const SETTLE_MS = 700;
const FADE_MS = 200;
const PRESSES = ["vgp_onbuttondown", "vgp_onok", "vgp_oncancel", "keydown"];

let close: ((fade?: boolean) => void) | undefined;
export const closeCover = () => close?.(false);
export const coverUp = () => close !== undefined;

/** Copies what is loaded into Home after the cover was made, such as a logo or the art behind a plain background. */
function follow(home: HTMLElement, cover: HTMLElement): () => void {
  const observers = [".sh-back", ":is(.xb-launch, .sh-hub) .sh-logo"].map((part) => {
    const from = home.querySelector(part), to = cover.querySelector(part);
    if (!from || !to) return;
    const observer = new MutationObserver((changes) => changes.forEach((change) => change.addedNodes.forEach((node) => to.append(node.cloneNode(true)))));
    observer.observe(from, { childList: true });
    return observer;
  });
  return () => observers.forEach((observer) => observer?.disconnect());
}

/**
 * `onPage` tells whether the screen the game was started from is still the one showing. `action` is Steam's number for a
 * launch that has already begun. Then the cover comes in over Steam's own page, so it fades in.
 */
export function showCover(home: HTMLElement, gameid: string, onPage: () => boolean, action?: number) {
  closeCover();
  const doc = home.ownerDocument;
  const cover = home.cloneNode(true) as HTMLElement;
  const stage = cover.querySelector<HTMLElement>(".sh-stage");
  if (!stage) return;
  cover.setAttribute("aria-hidden", "true");
  cover.dataset.slimHomeCover = "";
  cover.style.zIndex = "2147483000";
  stage.removeAttribute("tabindex");
  // Only what is new fades in. The rest is already on screen, so draw it at once. The dots keep moving.
  cover.querySelectorAll<HTMLElement>("*").forEach((el) => !el.matches(".xb-launch, .sh-dots i") && el.style?.setProperty("animation", "none"));
  cover.querySelectorAll("img").forEach((img) => (img.decoding = "sync"));
  // A copied canvas is empty.
  const drawn = home.querySelectorAll("canvas");
  cover.querySelectorAll("canvas").forEach((copy, i) => drawn[i].width && drawn[i].height && copy.getContext("2d")?.drawImage(drawn[i], 0, 0));
  stage.dataset.launching = "false";
  if (action !== undefined) cover.style.opacity = "0";
  doc.body.append(cover);
  void stage.offsetWidth; // so that the change below is animated
  stage.dataset.launching = "true";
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
    follow(home, cover),
    watchLaunch(gameid, () => !onPage(), () => close?.(), action),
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
