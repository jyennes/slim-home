// The parts of Steam's window around the home: which page is showing, and Steam's top bar.
import { useEffect, useState, useSyncExternalStore } from "react";
import { attempt, steam } from "./globals";

const HOME = "/library/home";
const history = () => attempt(() => steam.ui?.WindowStore?.GamepadUIMainWindowInstance?.m_history);

/** Steam keeps the home mounted under other pages, so being mounted does not mean being visible. */
export function onHomePage(): boolean {
  const path = attempt(() => history()?.location?.pathname);
  return typeof path !== "string" || path === HOME;
}

export function watchPage(notify: () => void): () => void {
  const stop = attempt(() => history()?.listen?.(() => notify()));
  return typeof stop === "function" ? stop : () => {};
}

export const useOnHomePage = () => useSyncExternalStore(watchPage, onHomePage);

/** True while the home is on screen; false under another page or while the window is hidden. */
export function useVisible(doc: Document | null): boolean {
  const onHome = useOnHomePage();
  const [shown, setShown] = useState(true);
  useEffect(() => {
    if (!doc) return;
    const sync = () => setShown(!doc.hidden);
    sync();
    doc.addEventListener("visibilitychange", sync);
    return () => doc.removeEventListener("visibilitychange", sync);
  }, [doc]);
  return onHome && shown;
}

const MARK = "data-slim-home-hidden";

/** Steam's bar has no stable class name, so find it by shape: a thin full-width strip at the top. */
function findTopBars(doc: Document): HTMLElement[] {
  const width = doc.defaultView?.innerWidth ?? 1280;
  const bars: HTMLElement[] = [];
  for (const el of Array.from(doc.body.querySelectorAll<HTMLElement>("div, header"))) {
    const box = el.getBoundingClientRect();
    if (Math.abs(box.top) > 2 || box.height < 24 || box.height > 90 || box.width < width * 0.8) continue;
    if (bars.some((bar) => bar.contains(el))) continue;
    if (el.closest("[data-slim-home],[role=dialog],[role=menu]") || el.querySelector("[data-slim-home],[role=dialog],[role=menu]")) continue;
    bars.push(el);
  }
  return bars;
}

export function restoreTopBar(doc: Document) {
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>(`[${MARK}]`))) {
    el.style.visibility = el.getAttribute(MARK) ?? "";
    el.removeAttribute(MARK);
  }
}

export function useHiddenTopBar(doc: Document | null, hide: boolean) {
  useEffect(() => {
    if (!doc || !hide) return;
    const run = () =>
      attempt(() => {
        for (const el of findTopBars(doc)) {
          if (el.hasAttribute(MARK)) continue;
          el.setAttribute(MARK, el.style.visibility);
          el.style.visibility = "hidden";
        }
      });
    run();
    // Steam may draw its bar shortly after the page changes.
    const retries = [250, 1000, 3000].map((ms) => setTimeout(run, ms));
    return () => {
      retries.forEach(clearTimeout);
      restoreTopBar(doc);
    };
  }, [doc, hide]);
}
