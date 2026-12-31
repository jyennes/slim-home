// From Home to a game's page and back, in three steps that never overlap, as Game Glance does it (by michpalm, MIT; the idea and the
// order are theirs, the code is ours):
//   1. Home itself becomes the page. What is on it fades, its art comes to rest, and the logo glides to its place on the page. Then a
//      picture of the page takes over. The logo and the picture take the Deck up to 100 ms to prepare, so both are put in place first,
//      where nobody sees a difference, and the movement starts once frames come quickly again.
//   2. Steam changes the page under that picture, and holds up everything while it does. Nothing moves then.
//   3. Once the page is complete, with the controller on it, the picture fades away.
// Only with our own game page, whose art fills the screen as Home's does, and not from our Library.
//
// Steam's page that leaves is only ever made see-through: Steam waits for its animation to end before it lets go of the controller, so
// turning that off leaves the new page's buttons dead. Judge changes by the frames on a real Deck, not by when things are called.
import { type RefObject, useEffect } from "react";
import { classes } from "../gamepage/classes";
import { lowShade, missingNames, pageShade } from "../gamepage/css";
import { type Box, logoBox, onto } from "../gamepage/logo";
import { getSettings } from "../settings";
import { go } from "../steam/actions";
import { artworkOf, firstLoadable, readyImage } from "../steam/artwork";
import { hasFocus, takeFocus } from "../steam/focus";
import { attempt } from "../steam/globals";
import type { Game } from "../steam/library";
import { dialogCount, gamePageId, onHomePage, sideMenuOpen, watchPage, watchSideMenus } from "../steam/shell";
import { takeIn, whenClosing } from "./cover";
import { paletteKey, paletteOf } from "./palettes";

/** What is on Home fades. */
const CLEAR_MS = 180;
/** Preparing the logo and the picture may hold up the movement this long. */
const PREPARE_MS = 150;
/** This long after the movement starts, the picture takes over from Home. */
const COVER_AT_MS = 110;
const COVER_MS = 180;
const GLIDE_MS = 320;
const GLIDE_BACK_MS = 300;
/** How the picture goes, and with that the page's buttons or Home come. */
const REVEAL_MS = 220;
/** After Play is there, the page may take this long to come to rest and get the controller. */
const REST_MS = 450;
/** A frame that took longer than this: Steam is still at work. */
const BUSY_MS = 26;
/** As good as unseen, but still prepared by the graphics chip, which nothing at 0 is. */
const UNSEEN = 0.004;
/** The art is nearly always ready. If it takes longer than this, the page opens without all this. */
const ART_MS = 150;
/** Whatever happens, it is gone after this. */
const LONGEST_MS = 2500;
/** Well over what Steam takes to fade in a page, 200 ms of waiting and 600 of fading, which a busy Deck stretches. */
const STEAM_FADE_MS = 2000;
/** How long Home may take to draw its art and logo when we come back. */
const DRAW_MS = 400;
/** A gentle start and a long, soft landing. */
const EASE = "cubic-bezier(.3,.55,.15,1)";
const PRESSES = ["vgp_onbuttondown", "vgp_onok", "vgp_oncancel", "vgp_ondirection", "keydown"];
/** Steam's numbers for A, and for B. Those above the last are its own buttons, such as Steam and Quick Access. */
const OK = 1, CANCEL = 2, LAST = 14;

const first = (doc: Document, name?: string) => (name ? doc.querySelector<HTMLElement>(`.${name}`) : null);
const boxOf = (el: Element): Box => {
  const { left: x, top: y, width: w, height: h } = el.getBoundingClientRect();
  return { x, y, w, h };
};
const loaded = (img?: Element | null): img is HTMLImageElement => !!img && (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0;
/** The art on a game page. Steam gives its blurred copy, often a canvas, the same class, and puts that first. */
const artOn = (doc: Document) => doc.querySelector(`.${classes.header.ImgContainer} .${classes.header.ImgSrc}`);
/** The logo in Home's info, in looks that have one there. */
const logoIn = (home: Element) => {
  const img = home.querySelector<HTMLImageElement>(".sh-logo img");
  return loaded(img) && img.getBoundingClientRect().width > 0 ? img : undefined;
};

/** A background of Home's has its art. Blurred art is drawn on a canvas, which has another size until then. */
const drawn = ({ firstElementChild: art }: Element) => !!art && (art.tagName !== "IMG" || loaded(art)) && ![art, ...art.children].some((el) => el.tagName === "CANVAS" && (el as HTMLCanvasElement).width === 300);

/** Our game page is on, Steam has all the parts it needs, and movement is welcome. */
function wanted(doc: Document): boolean {
  const { enabled, gamePage, gamePageMotion, gamePageStyle } = getSettings();
  return enabled && gamePage && gamePageMotion && !missingNames(classes, gamePageStyle === "menu").length && !doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ───── the picture ─────

let close: (() => void) | undefined;
const stop = () => close?.();
whenClosing(stop);

/** Hides an element for as long as the picture is up. Gives the way back. */
function hide(el: HTMLElement): () => void {
  const old = el.style.visibility;
  el.style.visibility = "hidden";
  return () => void (el.style.visibility = old);
}

/** Puts up the picture, seen at once or not yet. `stays` is asked at every change of page. */
function putUp(doc: Document, art: string, stays: () => boolean, seen: boolean) {
  stop();
  const settings = getSettings();
  const palette = paletteOf(settings[paletteKey(settings)]);
  const root = doc.createElement("div");
  root.dataset.slimHomeOpening = "";
  root.setAttribute("aria-hidden", "true");
  root.style.cssText = "position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none;contain:strict";
  const picture = doc.createElement("div");
  picture.style.cssText = `position:absolute;inset:0;background:rgb(${palette.shade});opacity:${seen ? 1 : UNSEEN};will-change:opacity`;
  const img = doc.createElement("img");
  img.alt = "";
  img.decoding = "sync";
  img.src = art;
  img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%";
  const shade = doc.createElement("div");
  shade.style.cssText = "position:absolute;inset:0";
  shade.style.background = pageShade(palette, lowShade(settings), settings.gamePageStyle === "menu");
  picture.append(img, shade);
  root.append(picture);
  doc.body.append(root);

  const undo: (() => void)[] = [];
  const mine = () => {
    if (close !== mine) return;
    close = undefined;
    root.remove();
    undo.forEach((run) => attempt(run));
  };
  close = mine;
  const limit = setTimeout(mine, LONGEST_MS);
  undo.push(() => clearTimeout(limit), watchPage(() => stays() || mine()), watchSideMenus(() => sideMenuOpen() && mine()));
  return {
    root,
    undo,
    up: () => close === mine,
    end: mine,
    fade(to: 0 | 1, ms: number) {
      takeIn(picture);
      picture.style.transition = `opacity ${ms}ms ease-out`;
      picture.style.opacity = String(to);
    },
    /** Asked of the browser, not told by a clock: Steam holds up everything while it builds a page, and a fade that starts late ends late. */
    moving: () => root.getAnimations({ subtree: true }).some((one) => one.playState === "running"),
    /** Its logo waits for ours to land. */
    preparePage(logo: boolean) {
      const style = doc.createElement("style");
      // And Play has its color at once, not after a moment of gray.
      style.textContent = `${logo ? `.${classes.header.TitleLogo} { visibility: hidden !important; }` : ""} .${classes.basic.PlaySection} * { transition: none !important; }`;
      root.append(style);
    },
    /** The logo that glides, drawn at the size it has at `at`. */
    logo(url: string, at: Box) {
      const el = doc.createElement("img");
      el.alt = "";
      el.decoding = "sync";
      el.src = url;
      el.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;width:${at.w}px;height:${at.h}px;transform-origin:0 0;will-change:transform;filter:drop-shadow(0 2px 7px rgba(0,0,0,.65))`;
      root.append(el);
      return {
        at,
        put: (where: Box) => void (el.style.transform = onto(at, where)),
        glide(where: Box, ms: number) {
          takeIn(el);
          el.style.transition = `transform ${ms}ms ${EASE}`;
          el.style.transform = onto(at, where);
        },
        fade() {
          el.style.transition = `opacity ${COVER_MS}ms ease-out`;
          el.style.opacity = "0";
        },
      };
    },
  };
}

/**
 * Makes what is on the page that leaves see-through, or it shows again as the picture fades: Steam takes 200 ms to fade it out. Only its
 * contents, with Steam's own element and its animation left alone, and never hidden, which would drop the focus.
 * Until the page changes again, not for a set time: a busy Deck can take much longer over that fade.
 */
function vanish(el: HTMLElement, stays: () => boolean) {
  el.style.setProperty("opacity", "0", "important");
  const end = watchPage(() => {
    if (stays()) return;
    end();
    el.style.removeProperty("opacity");
  });
}

let giveBack: (() => void) | undefined;
let skipping: { page: Element; parts: Set<Element>; undo: (() => void)[] } | undefined;
/**
 * Steam fades a page in from black, and from 95% of its size. Under our picture it is there at once. Only for the page that comes in:
 * see the top of this file. Call it on every frame, because Steam can start its fade after we first see the page. At the next change of
 * page everything is given back at once: this page is then the one that leaves, and its animation has to run.
 */
function skipFade(page: Element) {
  if (skipping?.page !== page) {
    giveBack?.();
    const undo: (() => void)[] = [];
    skipping = { page, parts: new Set(), undo };
    const timer = setTimeout(() => giveBack?.(), STEAM_FADE_MS);
    const end = watchPage(() => giveBack?.());
    giveBack = () => {
      giveBack = skipping = undefined;
      clearTimeout(timer);
      end();
      undo.forEach((run) => run());
    };
  }
  const { parts, undo } = skipping!;
  const view = page.ownerDocument.defaultView!;
  for (let el = page.parentElement; el && el !== page.ownerDocument.body; el = el.parentElement) {
    if (parts.has(el)) continue;
    const { opacity, transform } = view.getComputedStyle(el);
    if (Number(opacity) === 1 && transform === "none") continue;
    parts.add(el);
    const { style } = el;
    for (const [name, value] of [["transition", "none"], ["opacity", "1"], ["transform", "none"]]) {
      const old = style.getPropertyValue(name), priority = style.getPropertyPriority(name);
      undo.push(() => (old ? style.setProperty(name, old, priority) : style.removeProperty(name)));
      style.setProperty(name, value, "important");
    }
  }
}

// ───── to the page ─────

/** Where Home's logo was when we left, so that it can go back there before Home is drawn. */
let place: { appid: number; box: Box; width: number; height: number } | undefined;

/** From the press until Steam is told to change the page. */
let leaving = false;

/** Opens a game's page from Home. Without a way to do it nicely, it just opens. */
export function openPage(home: HTMLElement | null, game: Game) {
  if (leaving) return;
  stop();
  const doc = home?.ownerDocument;
  if (!home?.isConnected || !doc || !wanted(doc)) return go.game(game);
  leaving = true;
  const { hero } = artworkOf(game);
  const start = (art?: string | null) => {
    if (!leaving) return;
    const started = !!art && home.isConnected && onHomePage() && attempt(() => (leave(home, game, art), true));
    if (started) return;
    leaving = false;
    stop();
    if (onHomePage()) go.game(game);
  };
  const ready = readyImage(hero);
  if (ready !== undefined) return start(ready);
  let asked = false;
  const once = (art?: string) => asked || ((asked = true), start(art));
  void firstLoadable(hero).then(once);
  setTimeout(once, ART_MS);
}

function leave(home: HTMLElement, game: Game, art: string) {
  const doc = home.ownerDocument, view = doc.defaultView!;
  let told = false;
  const it = putUp(doc, art, () => gamePageId() === game.appid || (!told && onHomePage()), false);
  it.undo.push(() => (leaving = false));

  // Until Steam has the page, Home must not move on under the picture. B stops it all. Then A must not start a game that is not on screen yet.
  let shown = false;
  const pressed = (event: Event) => {
    const { type } = event, { button } = (event as CustomEvent).detail ?? {}, key = (event as KeyboardEvent).key;
    if (shown || button > LAST) return;
    const back = type === "vgp_oncancel" || button === CANCEL || key === "Escape", ok = type === "vgp_onok" || button === OK || key === "Enter";
    if (told && !ok) return;
    event.stopPropagation();
    event.preventDefault();
    if (back && !told) it.end();
  };
  PRESSES.forEach((name) => doc.addEventListener(name, pressed, true));
  it.undo.push(() => PRESSES.forEach((name) => doc.removeEventListener(name, pressed, true)));

  const from = logoIn(home);
  // Home's logo follows the selection a moment later, so it can be another game's.
  const own = from && artworkOf(game).logo.some((url) => new URL(url, doc.baseURI).href === from.src);
  let logo: ReturnType<typeof it.logo> | undefined;
  place = undefined;
  if (own) {
    place = { appid: game.appid, box: boxOf(from), width: view.innerWidth, height: view.innerHeight };
    logo = it.logo(from.src, logoBox(getSettings().gamePageStyle === "menu", { w: from.naturalWidth, h: from.naturalHeight }, { w: view.innerWidth, h: view.innerHeight }));
    logo.put(place.box);
    it.undo.push(hide(from));
  }

  const pressedAt = performance.now();
  let last = pressedAt, quick = 0;
  const begin = () => {
    if (!it.up()) return;
    const now = performance.now();
    quick = now - last > BUSY_MS ? 0 : quick + 1;
    last = now;
    if (quick < 3 && now - pressedAt < PREPARE_MS) return void view.requestAnimationFrame(begin);
    logo?.glide(logo.at, GLIDE_MS);
    const live = clearHome(home);
    it.undo.push(() => live.forEach((one) => one.cancel()));
    setTimeout(() => it.up() && it.fade(1, COVER_MS), COVER_AT_MS);
    // The last of the glide is too slow to see, and Steam takes a moment to get to work.
    setTimeout(change, COVER_AT_MS + COVER_MS);
  };
  const change = () => {
    if (!it.up()) return;
    told = true;
    leaving = false;
    it.preparePage(!!logo);
    go.game(game);
    view.requestAnimationFrame(look);
  };
  view.requestAnimationFrame(begin);

  let there = 0, before = 0, revealed = false, corrected = false;
  const look = () => {
    if (!it.up()) return;
    const again = () => void view.requestAnimationFrame(look);
    const now = performance.now(), busy = now - before > BUSY_MS;
    before = now;
    const page = gamePageId() === game.appid ? first(doc, classes.page.InnerContainer) : null;
    if (!page) return again();
    attempt(() => skipFade(page));
    const real = first(doc, classes.header.TitleLogo);
    if (!there) {
      if (!first(doc, classes.basic.PlaySection)?.getBoundingClientRect().height) return again();
      there = now;
      vanish(home, () => !onHomePage());
      attempt(() => lendArt(doc, art));
      keepFocus(doc, page, game.appid);
      return again();
    }
    if (!revealed) {
      if (now - there < REST_MS && (busy || !hasFocus(page) || (real && !loaded(real)))) return again();
      revealed = shown = true;
      it.fade(0, REVEAL_MS);
      return again();
    }
    if (it.moving()) return again();
    if (!logo || corrected) return it.end();
    if (real && !loaded(real)) return again();
    const to = real ? boxOf(real) : logo.at, { at } = logo;
    if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.w - at.w) > 1) {
      // The page has another picture, or shows it elsewhere.
      corrected = true;
      logo.glide(to, COVER_MS);
      return again();
    }
    it.end();
  };
}

/** What is behind everything on Home, in any look. */
const BEHIND = ".sh-back, .sh-shade, .cn-soft, .dk-plain, .dk-over, .pn-soft, .fr-border";
/** Fades what is on Home and brings its moving art to rest, where the page has it. Gives the animations, which hold until they are cancelled. */
function clearHome(home: HTMLElement): Animation[] {
  const stage = home.querySelector<HTMLElement>(".sh-stage"), view = home.ownerDocument.defaultView!;
  if (!stage) return [];
  const live = [...stage.children].filter((el) => !el.matches(BEHIND)).map((el) => el.animate({ opacity: 0 }, { duration: CLEAR_MS, easing: "ease-out", fill: "forwards" }));
  if (stage.dataset.moving && stage.dataset.covered === "false")
    for (const art of stage.querySelectorAll(":scope > .sh-back img"))
      live.push(art.animate([{ transform: view.getComputedStyle(art).transform }, { transform: "none" }], { duration: GLIDE_MS, easing: EASE, fill: "forwards" }));
  return live;
}

/** Puts our art over Steam's on its page, under the same shade, until that has loaded and faded in. Or the screen dips to dark in between. */
function lendArt(doc: Document, url: string) {
  const settings = getSettings();
  const style = doc.createElement("style");
  style.textContent = `.${classes.page.InnerContainer} .${classes.header.HeaderBackgroundImage}.${classes.header.HeaderBackgroundImage}::after { background: ${pageShade(paletteOf(settings[paletteKey(settings)]), lowShade(settings), settings.gamePageStyle === "menu")}, url(${JSON.stringify(url)}) 50% 20% / cover !important; }`;
  doc.head.append(style);
  const appid = gamePageId();
  const giveBack = (tries: number) => {
    const real = artOn(doc);
    if (tries && gamePageId() === appid && (close || !loaded(real) || Number(doc.defaultView!.getComputedStyle(real).opacity) < 1)) return void setTimeout(giveBack, 100, tries - 1);
    style.remove();
  };
  setTimeout(giveBack, 100, 40);
}

/** Steam puts the controller on Play by itself. If it has not after a moment, we do. */
function keepFocus(doc: Document, page: HTMLElement, appid: number) {
  for (const ms of [350, 900]) setTimeout(() => attempt(() => {
    if (gamePageId() !== appid || !page.isConnected || sideMenuOpen() || dialogCount(doc) || hasFocus(page)) return;
    const play = page.querySelector<HTMLElement>(`.${classes.basic.PlaySection} .${classes.action.ButtonChild}`);
    if (play) takeFocus(play);
  }), ms);
}

// ───── back again ─────

/** Told when Home is there again. */
let arrive: ((home: HTMLElement, selected?: number) => void) | undefined;

/** Puts the picture up at the moment a game page is left for Home, if its art was on screen. `doc` is Steam's window. */
export function watchLeaving(doc: Document): () => void {
  let was = gamePageId();
  const end = watchPage(() => {
    const now = gamePageId(), before = was;
    was = now;
    if (before !== undefined && now === undefined && onHomePage()) attempt(() => comeBack(doc, before));
  });
  return () => (end(), stop(), giveBack?.());
}

function comeBack(doc: Document, appid: number) {
  const page = first(doc, classes.page.InnerContainer), art = artOn(doc);
  if (!page || !loaded(art) || Math.abs(page.getBoundingClientRect().top) > 60 || !wanted(doc)) return;
  const real = first(doc, classes.header.TitleLogo), view = doc.defaultView!;
  const it = putUp(doc, art.src, onHomePage, true);
  const logo = loaded(real) ? it.logo(real.src, boxOf(real)) : undefined;
  vanish(page, onHomePage);
  const known = logo && place?.appid === appid && place.width === view.innerWidth && place.height === view.innerHeight ? place.box : undefined;
  if (known) logo!.glide(known, GLIDE_BACK_MS);
  // Many looks have no logo on Home.
  else logo?.fade();
  // Home works from the start, and a press goes to it as always.
  arrive = (home, selected) => {
    arrive = undefined;
    const started = performance.now();
    let shown = false, landed = !known;
    const look = () => {
      if (!it.up()) return;
      attempt(() => skipFade(home));
      const late = performance.now() - started > DRAW_MS;
      if (!landed) {
        const to = logoIn(home);
        // Home can have another game selected, after L1 or R1.
        if (selected !== appid || (late && !to)) (landed = true), logo!.fade();
        else if (to) {
          landed = true;
          it.undo.push(hide(to));
          const box = boxOf(to);
          if (Math.abs(box.x - known!.x) + Math.abs(box.y - known!.y) + Math.abs(box.w - known!.w) > 1) logo!.glide(box, GLIDE_BACK_MS);
        }
      }
      if (!shown && (late || [...home.querySelectorAll(".sh-back")].every(drawn))) (shown = true), it.fade(0, REVEAL_MS);
      if (shown && landed && !it.moving()) return it.end();
      view.requestAnimationFrame(look);
    };
    look();
  };
  it.undo.push(() => (arrive = undefined));
}

/** For Home: says when it is on screen, with its games. */
export function useReturn(root: RefObject<HTMLElement | null>, game: Game | undefined, ready: boolean) {
  useEffect(() => {
    if (ready && root.current) arrive?.(root.current, game?.appid);
  }, [ready]);
}
