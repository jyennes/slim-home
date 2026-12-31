// A copy of Steam's play bar, kept from the last game page, so that Play can be on screen before Steam has built the next page (opening.ts).
// It is made of the same elements and class names, so Steam's styles and ours draw it as they draw the real one. It is only a picture:
// nothing in it works, and the real bar is right behind it when it goes.
import { classes } from "../gamepage/classes";
import { attempt } from "../steam/globals";
import type { Game } from "../steam/library";
import { statusOf } from "../steam/status";

interface Kept {
  appid: number;
  /** It fits only a screen of this size, and only while Steam and we call and draw things as when it was made. */
  fits: string;
  /** The class names around it, from the outside in, which the styles ask for. */
  around: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  html: string;
}

const KEY = "slim-home:playbar";
/** An image written out in the markup can be 2 MB (the icon of a game that is not from Steam). */
const LONG_SRC = 4000;
const CLEAR = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
/** Far more than Steam's has. Something else is not worth keeping. */
const MOST = 60_000;
let kept: Kept | undefined | null;

const find = (el: ParentNode, name: string) => el.querySelector<HTMLElement>(`.${name}`);
const fitsNow = (doc: Document) => [doc.defaultView!.innerWidth, doc.defaultView!.innerHeight, classes.basic.PlaySection, classes.action.PlayButton].join();

/** The bar's markup, with clear images of the same size for the very long ones. In a document that is not shown, so that nothing loads twice. */
function markup(bar: HTMLElement): string {
  const copy = bar.ownerDocument.implementation.createHTMLDocument("").importNode(bar, true), real = bar.querySelectorAll("img");
  copy.querySelectorAll("img").forEach((img, i) => {
    if ((img.getAttribute("src") ?? "").length < LONG_SRC) return;
    img.src = CLEAR;
    img.style.width = `${real[i].offsetWidth}px`;
    img.style.height = `${real[i].offsetHeight}px`;
  });
  return copy.outerHTML;
}

function draw(doc: Document, { around, x, y, w, h, html }: Kept): HTMLElement {
  const holder = doc.createElement("div");
  holder.innerHTML = html;
  const bar = holder.firstElementChild as HTMLElement;
  for (const [name, value] of Object.entries({ position: "absolute", left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, margin: "0", "box-sizing": "border-box" })) bar.style.setProperty(name, value, "important");
  // Those around it have no box of their own: their margins and heights are for a whole page.
  let el: HTMLElement = bar;
  for (const name of [...around].reverse()) {
    const outer = doc.createElement("div");
    outer.className = name;
    outer.style.setProperty("display", "contents", "important");
    outer.append(el);
    el = outer;
  }
  holder.replaceChildren(el);
  holder.style.cssText = "position:absolute;inset:0;will-change:transform,opacity";
  return holder;
}

/** Keeps the bar of the page that is on screen, and gives a copy of it as it is now. Call it before that page moves. */
export function keepBar(doc: Document, page: HTMLElement, appid: number): HTMLElement | undefined {
  return attempt(() => {
    const bar = find(page, classes.basic.PlaySection);
    if (!bar) return undefined;
    const { left: x, top, width: w, height: h } = bar.getBoundingClientRect();
    const around: string[] = [];
    // Up to the body: Steam's layout of the bar asks for names far outside its page.
    for (let el = bar.parentElement; el && el !== doc.body; el = el.parentElement) around.unshift(el.className);
    // As with the page at its top.
    const now = { appid, fits: fitsNow(doc), around, x, y: top - page.getBoundingClientRect().top, w, h, html: markup(bar) };
    if (!w || !h || now.html.length > MOST) return undefined;
    // Only one that says Play: Install and Update look different.
    if (find(bar, classes.action.Green)) {
      kept = now;
      attempt(() => localStorage.setItem(KEY, JSON.stringify(now)));
    }
    return draw(doc, now);
  });
}

/** The bar that a game's page will have, if that is known. `focused`: Steam shows where the controller is, which will be on Play. */
export function barFor(doc: Document, game: Game, focused: boolean): HTMLElement | undefined {
  return attempt(() => {
    if (kept === undefined) kept = attempt(() => JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null) ?? null;
    if (!kept || kept.fits !== fitsNow(doc) || !game.installed || statusOf(game)) return undefined;
    const bar = draw(doc, kept);
    bar.querySelectorAll(".gpfocus").forEach((el) => el.classList.remove("gpfocus"));
    if (focused) find(bar, classes.action.PlayButton)?.classList.add("gpfocus");
    // What it says about the game is another game's. Steam's own comes as this goes.
    const row = find(bar, classes.basic.ActionRow);
    if (kept.appid !== game.appid) for (const el of row?.children ?? []) if (!el.matches(`.${classes.basic.ActionButtonAndStatusPanel}, .${classes.basic.AppButtons}`)) (el as HTMLElement).style.setProperty("visibility", "hidden", "important");
    return bar;
  });
}
