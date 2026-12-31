// From Home to a game's page and back. One picture, the game's art shaded as on its page, fades in over Home, and the logo
// glides on it to its place on the page. Only then does Steam change the page, unseen, and the picture fades away again. Only with
// our own game page, whose art fills the screen as Home's does, and not from our Library.
//
// Kept this small on purpose. There are two moving parts, which the graphics chip moves by itself, and they are done before Steam
// builds its page, which holds up everything else. Home is never copied, and Steam's page that leaves is only ever hidden: Steam waits
// for its animation to end before it lets go of the controller, so turning that off leaves the new page's buttons dead.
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

/** The picture covers Home after this. */
const COVER_MS = 120;
/** Steam may change the page once the graphics chip has the movement, and goes on with it by itself. At the latest after this. */
const HEAD_START_MS = 100;
const GLIDE_MS = 300;
const GLIDE_BACK_MS = 220;
/** How the picture goes, and with that the page's buttons come. */
const REVEAL_MS = 120;
/** The art is nearly always ready. If it takes longer than this, the page opens without all this. */
const ART_MS = 150;
/** Whatever happens, it is gone after this. */
const LONGEST_MS = 1800;
/** Well over what Steam takes to fade in a page, 200 ms of waiting and 600 of fading, which a busy Deck stretches. */
const STEAM_FADE_MS = 2000;
/** How long Home may take to draw its art and logo when we come back. */
const DRAW_MS = 400;
const EASE = "cubic-bezier(.35,.1,.15,1)";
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
  picture.style.cssText = `position:absolute;inset:0;background:rgb(${palette.shade});opacity:${seen ? 1 : 0};will-change:opacity`;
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
      picture.style.transition = `opacity ${ms}ms ${to ? "ease-out" : "ease-in-out"}`;
      picture.style.opacity = String(to);
    },
    /** Asked of the browser, not told by a clock: Steam holds up everything while it builds a page, and a fade that starts late ends late. */
    moving: () => root.getAnimations({ subtree: true }).some((one) => one.playState === "running"),
    /** Runs when all that was set to move is moving. */
    onceMoving(run: () => void) {
      const once = () => {
        clearTimeout(limit);
        if (run) attempt(run);
        run = undefined!;
      };
      const limit = setTimeout(once, HEAD_START_MS);
      // One frame more: the start is told of before that frame is on screen.
      void Promise.all(root.getAnimations({ subtree: true }).map((one) => one.ready)).then(() => doc.defaultView!.requestAnimationFrame(once), once);
    },
    hidePageLogo() {
      const style = doc.createElement("style");
      style.textContent = `.${classes.header.TitleLogo} { visibility: hidden !important; }`;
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
    logo.glide(logo.at, GLIDE_MS);
  }
  it.fade(1, COVER_MS);

  it.onceMoving(() => {
    if (!it.up()) return;
    told = true;
    leaving = false;
    go.game(game);
    view.requestAnimationFrame(look);
  });

  let skipped = false, revealed = false, corrected = false;
  const look = () => {
    if (!it.up()) return;
    const again = () => void view.requestAnimationFrame(look);
    const page = gamePageId() === game.appid ? first(doc, classes.page.InnerContainer) : null;
    if (!page) return again();
    if (!skipped) (skipped = true), vanish(home, () => !onHomePage()), attempt(() => lendArt(doc, art)), keepFocus(doc, page, game.appid);
    attempt(() => skipFade(page));
    const real = first(doc, classes.header.TitleLogo);
    if (!revealed) {
      if (!first(doc, classes.basic.PlaySection)?.getBoundingClientRect().height) return again();
      revealed = shown = true;
      // The page has the same logo in the same place, but maybe not yet. Ours stays until it does.
      if (logo) it.hidePageLogo();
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

/** Puts our art behind Steam's on its page, which has yet to load, and takes it away once that is there. */
function lendArt(doc: Document, url: string) {
  const box = first(doc, classes.header.HeaderBackgroundImage);
  if (!box || loaded(artOn(doc))) return;
  const old = box.style.background;
  box.style.background = `url(${JSON.stringify(url)}) 50% 20% / cover`;
  const giveBack = (tries: number) => {
    if (tries && box.isConnected && !loaded(artOn(doc))) return void setTimeout(giveBack, 100, tries - 1);
    box.style.background = old;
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
