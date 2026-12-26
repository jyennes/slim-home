// The parts of Steam's window around the home: which page is showing, and Steam's top bar.
import { footerClasses, gamepadDialogClasses, Router } from "@decky/ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { attempt, steam } from "./globals";

const HOME = "/library/home";
const mainWindow = () => attempt(() => steam.ui?.WindowStore?.GamepadUIMainWindowInstance);
const history = () => attempt(() => mainWindow()?.m_history);

/** Steam keeps the home mounted under other pages, so being mounted does not mean being visible. */
export function onHomePage(): boolean {
  const path = attempt(() => history()?.location?.pathname);
  return typeof path !== "string" || path === HOME;
}

let libraryPath: string | undefined;
/** Steam's Library page, whichever tab its address names. */
export function onLibraryPage(): boolean {
  const path = attempt(() => history()?.location?.pathname);
  return typeof path !== "string" || path === libraryPath || /^\/library(\/tabs?(\/.*)?)?\/?$/.test(path);
}
/** Call when Steam draws its Library page: that is where we are then, whatever Steam calls it now. False on a page inside it, such as a collection. */
export function arriveAtLibrary(): boolean {
  const path = attempt(() => history()?.location?.pathname);
  if (typeof path !== "string" || onLibraryPage()) return true;
  if (/^\/library\/(app|collection)\b/.test(path)) return false;
  if (path.startsWith("/library") && path !== HOME) libraryPath = path;
  return true;
}

export function watchPage(notify: () => void): () => void {
  const stop = attempt(() => history()?.listen?.(() => notify()));
  return typeof stop === "function" ? stop : () => {};
}

/** The game whose page is showing, if one is. */
export const gamePageId = (): number | undefined => {
  const id = /^\/library\/app\/(\d+)$/.exec(attempt(() => history()?.location?.pathname) ?? "")?.[1];
  return id ? Number(id) : undefined;
};
/** Go to a page without adding to the trail that B follows back. */
export const replacePage = (path: string) => history().replace(path);
export const useOnGamePage = () => useSyncExternalStore(watchPage, () => gamePageId() !== undefined);

/** True while our screen is showing; false under another page or while the window is hidden. */
export function useVisible(doc: Document | null, onPage: () => boolean): boolean {
  const here = useSyncExternalStore(watchPage, onPage);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    if (!doc) return;
    const sync = () => setShown(!doc.hidden);
    sync();
    doc.addEventListener("visibilitychange", sync);
    return () => doc.removeEventListener("visibilitychange", sync);
  }, [doc]);
  return here && shown;
}

export const gameRunning = (): boolean => !!attempt(() => Router.MainRunningApp);

export const sideMenuOpen = () => attempt(() => mainWindow()?.MenuStore?.m_eOpenSideMenu > 0) ?? false;

/** Steam's menu state is a MobX object, which offers no public way to listen, so use its internals. */
export function watchSideMenus(notify: () => void): () => void {
  const stop = attempt(() => {
    const store = mainWindow().MenuStore;
    const mobx = store[Object.getOwnPropertySymbols(store).find((s) => s.description === "mobx administration")!];
    return (mobx.observe_ ?? mobx.observe).call(mobx, () => notify());
  });
  return typeof stop === "function" ? stop : () => {};
}

/**
 * True while the Steam menu or Quick Access is open, and until it has slid away. Steam sizes both to
 * fit between its own bars, so hiding those then leaves gaps above and below the menu.
 */
export function useSideMenuOpen(): boolean {
  const open = useSyncExternalStore(watchSideMenus, sideMenuOpen);
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) return setShown(true);
    const timer = setTimeout(() => setShown(false), 300);
    return () => clearTimeout(timer);
  }, [open]);
  return open || shown;
}

/** How many of Steam's dialogs are open. Steam may keep some elements around, so compare with an earlier count. */
export const dialogCount = (doc: Document): number => attempt(() => (gamepadDialogClasses.ModalPosition ? doc.querySelectorAll(`.${gamepadDialogClasses.ModalPosition}`).length : 0)) ?? 0;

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

/** Steam's footer: the bar with STEAM, A, B and other button prompts. Quick Access has one with the same id. Only the place of its
 * bottom edge is checked, because a theme can make it as wide as what is in it. */
function findFooter(doc: Document): HTMLElement[] {
  const { innerHeight = 800 } = doc.defaultView ?? {};
  const quick = attempt(() => footerClasses.QuickAccessFooter);
  return Array.from(doc.querySelectorAll<HTMLElement>('[id="Footer"]')).filter((el) => {
    const box = el.getBoundingClientRect();
    return !(quick && el.classList.contains(quick)) && box.width > 0 && box.height > 0 && box.height <= 110 && Math.abs(box.bottom - innerHeight) <= 4 && !el.closest('[data-slim-home], [id^="QuickAccess"]');
  });
}

/** Hides one of Steam's bars while `hide` is true, and puts it back exactly as it was. */
function useHiddenBar(doc: Document | null, hide: boolean, find: (doc: Document) => HTMLElement[]) {
  useEffect(() => {
    if (!doc || !hide) return;
    const hidden: HTMLElement[] = [];
    const run = () =>
      attempt(() => {
        for (const el of find(doc)) {
          if (el.hasAttribute(MARK)) continue;
          el.setAttribute(MARK, el.style.visibility);
          el.style.visibility = "hidden";
          hidden.push(el);
        }
      });
    run();
    // Steam may draw its bars shortly after the page changes, and the screen we came from puts them back.
    const retries = [50, 250, 1000, 3000].map((ms) => setTimeout(run, ms));
    return () => {
      retries.forEach(clearTimeout);
      for (const el of hidden) {
        el.style.visibility = el.getAttribute(MARK) ?? "";
        el.removeAttribute(MARK);
      }
    };
  }, [doc, hide, find]);
}

export const useHiddenTopBar = (doc: Document | null, hide: boolean) => useHiddenBar(doc, hide, findTopBars);
export const useHiddenFooter = (doc: Document | null, hide: boolean) => useHiddenBar(doc, hide, findFooter);
