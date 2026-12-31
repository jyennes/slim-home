// From Home, or our Library, to a game's page and back. The art stays where it is, the logo travels between its two places, and
// everything else fades. Only with our own game page, whose art fills the screen as Home's does.
//
// Both ways use a still copy of Home on top of everything in Steam's window, as cover.ts does for a launch. Steam changes the
// page behind it at once, so this costs no time, and its own fade through black is never seen.
import { type RefObject, useEffect } from "react";
import { classes } from "../gamepage/classes";
import { lowShade, missingNames, pageShade } from "../gamepage/css";
import { type Box, logoBox, onto } from "../gamepage/logo";
import { getSettings } from "../settings";
import { go } from "../steam/actions";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { attempt } from "../steam/globals";
import type { Game } from "../steam/library";
import { gamePageId, sideMenuOpen, watchPage, watchSideMenus } from "../steam/shell";
import { copyOf, whenClosing } from "./cover";
import { paletteKey, paletteOf } from "./palettes";
import { u } from "./styles";

/** How long the logo travels. */
const GO_MS = 420, BACK_MS = 320;
const FADE_MS = 220;
/** Steam's page shows after this, ready or not. */
const LONGEST_MS = 1500;
/** Longer than Steam takes to fade from one page to another. */
const STEAM_FADE_MS = 1000;
/** How long Home may take to draw its art and logo when we come back. */
const DRAW_MS = 250;
const PRESSES = ["vgp_onbuttondown", "vgp_onok", "vgp_oncancel", "vgp_ondirection", "keydown"];
/** Steam's number for A. */
const OK = 1;
const EASE = "cubic-bezier(.3,.6,.15,1)";

/** The end of a launch (`data-launching`) without its slow zoom and its words. In Frame the window grows, as it does there, and in Noir the art. */
const COVER = "[data-slim-home-cover=page]";
const CSS = `
${COVER} .sh-stage > .sh-back { visibility: visible !important; }
${COVER} .sh-stage[data-launching=true]:not([data-style=frame], [data-style=noir]) > .sh-back { transform: none; }
${COVER} .sh-stage:not([data-style=frame], [data-style=noir]) > .sh-back { transition: transform ${GO_MS}ms ${EASE}; }
${COVER} .sh-back :is(img, canvas) { transition: transform ${GO_MS}ms ${EASE}; }
${COVER} .sh-stage[data-launching=true] .sh-back :is(img, canvas) { transform: none !important; }
${COVER} :is(.dk-plain, .dk-over, .cn-soft, .pn-soft, .sh-hub, .cn-info, .cu-info, .gl-info, .ll-info, .sh-top, .lb-back, .lb-bar, .lb-wall, .lb-foot, .ms-foot) { transition: opacity ${FADE_MS}ms ease-out; }
${COVER} .sh-stage[data-launching=true] :is(.sh-hub, .cn-info, .cu-info, .gl-info, .ll-info) { opacity: 0; }
${COVER} .sh-stage[data-launching=true] > .sh-shade { opacity: 0; }
${COVER} .sh-stage > .sh-shade { transition: opacity ${FADE_MS}ms ease-out, transform ${GO_MS}ms ${EASE}; }
${COVER} .sh-page-shade { position: absolute; inset: 0; opacity: 0; transition: opacity ${FADE_MS}ms ease-out; }
${COVER} .sh-stage[data-launching=true] > .sh-page-shade { opacity: 1; }
${COVER} .sh-stage:not([data-style=curtain]) .sh-row { transition: opacity ${FADE_MS}ms ease-out, translate ${BACK_MS}ms ${EASE}; }
${COVER} .sh-stage[data-launching=true]:not([data-style=curtain]) .sh-row { translate: 0 ${u(36)}; }
${COVER} .sh-travel { position: absolute; z-index: 2; transform-origin: 0 0; }
${COVER} .sh-travel img { display: block; width: 100%; height: 100%; filter: drop-shadow(0 2px 7px rgba(0, 0, 0, .65)); }
${COVER}[data-still] * { transition: none !important; }
`;

const first = (doc: Document, name?: string) => (name ? doc.querySelector<HTMLElement>(`.${name}`) : null);
const boxOf = (el: Element): Box => {
  const { left: x, top: y, width: w, height: h } = el.getBoundingClientRect();
  return { x, y, w, h };
};
const loaded = (img?: Element | null): img is HTMLImageElement => !!img && (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0;
/** The logo in Home's info, in looks that have one there. */
const logoIn = (home: Element) => {
  const img = home.querySelector<HTMLImageElement>(".sh-logo img");
  return loaded(img) && img.getBoundingClientRect().width > 0 ? img : undefined;
};

/** Our game page is on, and Steam has all the parts it needs. */
const usesOurPage = () => {
  const { enabled, gamePage, gamePageStyle } = getSettings();
  return enabled && gamePage && !missingNames(classes, gamePageStyle === "menu").length;
};
const calm = (doc: Document) => !!doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;

let close: ((fade?: number) => void) | undefined;
let giveWay: (() => void) | undefined;
const stop = () => (close?.(), giveWay?.());
whenClosing(stop);

/** Steam fades one page out before the next one in. Shows `front` at once instead, and not `behind`, until Steam is done. */
function skipFade(front: Element, behind: Element | null) {
  giveWay?.();
  const undo: (() => void)[] = [];
  const set = (el: HTMLElement, opacity: string) => {
    // A running transition outranks even an important style.
    for (const [name, value] of [["transition", "none"], ["animation", "none"], ["opacity", opacity]]) {
      const old = el.style.getPropertyValue(name), priority = el.style.getPropertyPriority(name);
      undo.push(() => (old ? el.style.setProperty(name, old, priority) : el.style.removeProperty(name)));
      el.style.setProperty(name, value, "important");
    }
  };
  for (let el = front.parentElement; el && el !== el.ownerDocument.body; el = el.parentElement) if (Number(getComputedStyle(el).opacity) < 1) set(el, "1");
  let top = behind instanceof (front.ownerDocument.defaultView as any).HTMLElement && behind?.isConnected ? (behind as HTMLElement) : null;
  while (top?.parentElement && !top.parentElement.contains(front)) top = top.parentElement;
  if (top && !top.contains(front)) set(top, "0");
  const timer = setTimeout(() => giveWay?.(), STEAM_FADE_MS);
  giveWay = () => {
    clearTimeout(timer);
    giveWay = undefined;
    undo.forEach((run) => run());
  };
}

/** Puts a copy of `home` up. It goes when Steam goes to any page but `page`, or opens a menu. `pressed` hears of every press first. */
function putUp(home: HTMLElement, page: () => boolean, pressed: (event: Event) => void) {
  const doc = home.ownerDocument;
  const copy = copyOf(home);
  if (!copy) return undefined;
  const { cover, stage } = copy;
  cover.dataset.slimHomeCover = "page";
  const style = doc.createElement("style");
  style.textContent = CSS;
  cover.append(style);
  cover.style.pointerEvents = "none";
  // Plain backgrounds have no art behind them.
  let back = cover.querySelector<HTMLElement>(".sh-stage > .sh-back");
  if (!back) {
    back = doc.createElement("div");
    back.className = "sh-back";
    stage.prepend(back);
  }
  // The art darkens as it does on the page, not as on Home.
  const settings = getSettings();
  const shade = doc.createElement("div");
  shade.className = "sh-page-shade";
  shade.style.background = pageShade(paletteOf(settings[paletteKey(settings)]), lowShade(settings), settings.gamePageStyle === "menu");
  back.after(shade);
  doc.body.append(cover);
  PRESSES.forEach((name) => doc.addEventListener(name, pressed, true));
  const stops = [watchPage(() => page() || stop()), watchSideMenus(() => sideMenuOpen() && stop())];
  const mine = (close = (fade = 0) => {
    if (close === mine) close = undefined;
    stops.forEach((end) => end());
    PRESSES.forEach((name) => doc.removeEventListener(name, pressed, true));
    if (!fade) return cover.remove();
    cover.style.transition = `opacity ${fade}ms ease-out`;
    cover.style.opacity = "0";
    setTimeout(() => cover.remove(), fade);
  });
  return { doc, cover, stage, back, up: () => close === mine, end: mine };
}

function addArt(back: HTMLElement, url: string, fade = false) {
  if (back.lastElementChild?.getAttribute("src") === url) return;
  const img = back.ownerDocument.createElement("img");
  img.alt = "";
  img.decoding = "sync";
  if (!fade) img.style.animation = "none";
  img.src = url;
  back.append(img);
}

/** The logo that travels, drawn at `at`. */
function addLogo(cover: HTMLElement, url: string, at: Box) {
  const doc = cover.ownerDocument;
  const box = doc.createElement("div");
  box.className = "sh-travel";
  Object.assign(box.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px` });
  const img = doc.createElement("img");
  img.alt = "";
  img.decoding = "sync";
  img.src = url;
  box.append(img);
  cover.append(box);
  return box;
}

/** Steam's footer goes as the page does: our game page has none. A copy, as Steam's own is under the cover. */
function fadeFooter(cover: HTMLElement) {
  const doc = cover.ownerDocument, view = doc.defaultView;
  const footer = Array.from(doc.querySelectorAll<HTMLElement>('[id="Footer"]')).find((el) => el.getBoundingClientRect().height > 0);
  if (!footer || !view || !getSettings().footer) return;
  const { x, y, w, h } = boxOf(footer), look = view.getComputedStyle(footer);
  const copy = footer.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  Object.assign(copy.style, { position: "absolute", zIndex: "3", left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, margin: "0", boxSizing: "border-box", padding: look.padding, display: look.display, alignItems: look.alignItems, background: look.background, transition: `opacity ${FADE_MS}ms ease-out` });
  cover.append(copy);
  void copy.offsetWidth;
  copy.style.opacity = "0";
}

/** Opens a game's page. Without a way to do it nicely, it just opens. */
export function openPage(home: HTMLElement | null, game: Game) {
  stop();
  if (home?.isConnected && usesOurPage() && !calm(home.ownerDocument)) attempt(() => leave(home, game));
  go.game(game);
}

function leave(home: HTMLElement, game: Game) {
  const started = performance.now();
  let there = false;
  const onItsPage = () => (gamePageId() === game.appid ? (there = true) : !there && gamePageId() === undefined);
  const it = putUp(home, onItsPage, (event) => {
    // A second press of A must not start a game that is not on screen yet. B and the others reach Steam as usual.
    const { type } = event;
    if (type === "vgp_onok" || (type === "vgp_onbuttondown" && (event as CustomEvent).detail?.button === OK) || (type === "keydown" && (event as KeyboardEvent).key === "Enter")) event.stopPropagation(), event.preventDefault();
  });
  if (!it) return;
  const { doc, cover, stage, back } = it;
  const view = doc.defaultView!;
  const { hero, logo } = artworkOf(game);
  void firstLoadable(hero).then((url) => url && addArt(back, url, true));

  const menu = getSettings().gamePageStyle === "menu";
  const place = (img: HTMLImageElement) => logoBox(menu, { w: img.naturalWidth, h: img.naturalHeight }, { w: view.innerWidth, h: view.innerHeight });
  let travel: HTMLElement | undefined, at: Box | undefined;
  const source = logoIn(home);
  if (source) {
    at = place(source);
    travel = addLogo(cover, source.src, at);
    travel.style.transform = onto(at, boxOf(source));
    cover.querySelector<HTMLElement>(".sh-logo img")!.style.visibility = "hidden";
  } else void firstLoadable(logo).then(async (url) => {
    if (!url) return;
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    if (!it.up() || !img.naturalWidth) return;
    at = place(img);
    travel = addLogo(cover, url, at);
    travel.style.opacity = "0";
    void travel.offsetWidth;
    travel.style.transition = `opacity ${FADE_MS}ms ease-out`;
    travel.style.opacity = "1";
  });
  void stage.offsetWidth; // so that the changes below are animated
  fadeFooter(cover);
  stage.dataset.launching = "true";
  if (source && travel) {
    travel.style.transition = `transform ${GO_MS}ms ${EASE}`;
    travel.style.transform = "none";
  }

  let shown = false;
  const look = () => {
    if (!it.up()) return;
    const time = performance.now() - started;
    const page = gamePageId() === game.appid ? first(doc, classes.page.InnerContainer) : null;
    if (page && !shown) (shown = true), attempt(() => skipFade(page, home));
    const ready = page && loaded(first(doc, classes.header.ImgSrc)) && !!first(doc, classes.basic.PlaySection)?.getClientRects().length;
    if ((!ready || time < GO_MS) && time < LONGEST_MS) return void view.requestAnimationFrame(look);
    // The logo on the page can be another picture, or not where we thought.
    const real = first(doc, classes.header.TitleLogo);
    if (travel && at && loaded(real)) {
      const to = boxOf(real);
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.w - at.w) > 1) travel.style.transition = `transform ${FADE_MS}ms ease-out`, travel.style.transform = onto(at, to);
    }
    it.end(FADE_MS);
  };
  view.requestAnimationFrame(look);
}

// ───── back again ─────

/** The game page that was just left with its art on screen, not its details. */
let left: { appid: number; at: number; logo?: { box: Box; url: string }; art?: string } | undefined;

/** Notes how each game page looked when it was left. `doc` is Steam's window. */
export function watchLeaving(doc: Document): () => void {
  let was = gamePageId();
  const end = watchPage(() => {
    const now = gamePageId();
    if (was !== undefined && now === undefined) attempt(() => {
      const page = first(doc, classes.page.InnerContainer), logo = first(doc, classes.header.TitleLogo), art = first(doc, classes.header.ImgSrc);
      left = page && Math.abs(page.getBoundingClientRect().top) < 60 && loaded(art) ? { appid: was!, at: performance.now(), art: art.src, logo: loaded(logo) ? { box: boxOf(logo), url: logo.src } : undefined } : undefined;
    });
    was = now;
  });
  return () => (end(), stop());
}

/** For Home and our Library: comes in from the game page that was just left, if its game is the selected one. */
export function useReturn(root: RefObject<HTMLElement | null>, game: Game | undefined, ready: boolean) {
  useEffect(() => {
    const from = left, home = root.current;
    if (!ready || !from) return;
    left = undefined;
    if (home && game?.appid === from.appid && performance.now() - from.at < STEAM_FADE_MS && usesOurPage() && !calm(home.ownerDocument)) attempt(() => arrive(home, from));
  }, [ready]);
}

function arrive(home: HTMLElement, from: NonNullable<typeof left>) {
  const started = performance.now();
  /** The page we left, as it looked but for its buttons. */
  const show = () => {
    close?.();
    // Home is under it and works at once, so any press shows it. The press that brought us here can come through again.
    const it = putUp(home, () => gamePageId() === undefined, () => performance.now() - started > 100 && stop());
    if (!it) return undefined;
    it.cover.toggleAttribute("data-still", true);
    if (from.art) addArt(it.back, from.art);
    it.stage.dataset.launching = "true";
    const logo = from.logo && addLogo(it.cover, from.logo.url, from.logo.box);
    void it.stage.offsetWidth;
    return { ...it, logo };
  };
  let it = show();
  if (!it) return;
  const view = it.doc.defaultView!;
  attempt(() => skipFade(home, first(it!.doc, classes.page.InnerContainer)));

  const assemble = () => {
    // Again, as Home has its art and logo now.
    if (!it?.up() || !(it = show())) return;
    const { cover, stage, logo } = it;
    cover.toggleAttribute("data-still", false);
    void stage.offsetWidth;
    stage.dataset.launching = "false";
    const target = logoIn(home);
    if (logo && from.logo) {
      logo.style.transition = target ? `transform ${BACK_MS}ms ${EASE}` : `opacity ${FADE_MS}ms ease-out`;
      if (target) {
        cover.querySelector<HTMLElement>(".sh-logo img")!.style.visibility = "hidden";
        logo.style.transform = onto(from.logo.box, boxOf(target));
      } else logo.style.opacity = "0";
    }
    const { end } = it;
    setTimeout(() => it?.up() && end(120), BACK_MS + 30);
  };
  const look = () => {
    if (!it?.up()) return;
    const drawn = [...home.querySelectorAll(".sh-back")].every((back) => back.firstElementChild) && [...home.querySelectorAll(".sh-logo")].every((logo) => logo.firstElementChild);
    if (drawn || performance.now() - started > DRAW_MS) assemble();
    else view.requestAnimationFrame(look);
  };
  view.requestAnimationFrame(look);
}
