// Steam's own menus as floating cards and pills, inspired by the Float theme (which has no licence: copy nothing from it).
// Parts are found by Steam's ids and roles, as newer versions of Steam no longer list most of their class names. Names are only
// for older versions and small details, so a missing one never stops a menu, except where a menu has nothing else to go by.
import { fill } from "../home/gradient.ts";
import type { Palette } from "../home/palettes.ts";

type Names = Record<string, string> | undefined;
export interface MenuClasses {
  context: Names;
  /** The Steam menu's list. */
  steam: Names;
  /** The panels beside it while a game runs. */
  running: Names;
  quick: Names;
  dialog: Names;
  slider: Names;
  /** Steam's settings and a game's properties: a list of pages at the left. */
  paged: Names;
}

const known = (names: Names, name: string) => (names?.[name] && !/\s/.test(names[name]) ? `.${names[name]}` : undefined);
/** Selectors for Steam's class names. One that is missing matches nothing. */
const from = (names: Names) => (name: string) => known(names, name) ?? ".slim-home-none";

const LINE = "rgba(255, 255, 255, .12)";
const SOFT = "rgba(255, 255, 255, .1)";
/** Cards are a little lighter than the colour set's shade, so that they stand out from what is behind them. */
const surface = ({ shade }: Palette) => shade.split(",").map((n) => Number(n) + 15).join(", ");
const look = (palette: Palette) => `background: rgb(${surface(palette)}) padding-box !important; box-shadow: inset 0 0 0 1px ${LINE} !important;`;
/** Space around a card is a clear border, so that the outside size, which Steam sets and animates, stays the same. */
const gap = (size: number, radius: number) => `box-sizing: border-box !important; border: ${size}px solid transparent !important; border-radius: ${size + radius}px !important;`;

/** For switches and sliders: deep enough for Steam's white knobs. White itself is not, so that set keeps Steam's blue. */
export function tint({ accent }: Pick<Palette, "accent">): string | undefined {
  const rgb = accent.split(",").map(Number);
  return Math.min(...rgb) > 225 ? undefined : rgb.map((n) => Math.round(n * 0.8)).join(", ");
}

/** Rows in a list, which look the same in every menu: quiet, then a soft fill for the current one, then the colour set's accent. */
function rows(row: string, focus: string, current: string, palette: Palette) {
  const { accent, onAccent } = palette;
  return `
${row} { box-sizing: border-box !important; background: none !important; color: rgba(255, 255, 255, .78) !important; border: 0 !important; border-radius: 11px !important; transform: none !important; animation: none !important; transition: none !important; }
${row} > * { color: inherit !important; transform: none !important; }
${row}:is(${current}) { background: ${SOFT} !important; color: #fff !important; }
${row}:is(${current}) svg { color: rgb(${accent}) !important; }
${row}${focus} { background: ${fill(palette)} !important; color: rgb(${onAccent}) !important; }
${row}${focus} :is(div, span, svg) { color: inherit !important; }
`;
}

/** How tall Steam's top bar and footer are when thin. They are 40 otherwise. */
const THIN = 28;
/** Steam's top bar and its button prompts on every page, thinner. Pages follow: Steam measures the footer, and reads the top bar's
 * height from a variable. Quick Access has bars of its own, with the same ids. */
export function thinBarsCSS(classes: MenuClasses): string {
  const c = from(classes.quick), full = known(classes.quick, "FullHeight");
  const not = `:not([id="QuickAccess-Menu"] *)`, top = `[id="header"]${not}`, foot = `[id="Footer"]${not}`;
  return `
[style*="--basicui-header-height: 40px"] { --basicui-header-height: ${THIN}px !important; }
${top} { height: ${THIN}px !important; min-height: ${THIN}px !important; max-height: ${THIN}px !important; }
${top} > * { zoom: .8; }
${/* Where Steam puts Quick Access, unless a game runs and it has the whole height. */ full ? `${c("ViewPlaceholder")}:not(${full}) { bottom: ${THIN}px !important; }` : ""}
${foot} { min-height: ${THIN}px !important; }
${foot} > div { padding-top: 0 !important; padding-bottom: 0 !important; }
${foot} > div > div { padding-top: 2px !important; padding-bottom: 2px !important; }
${foot} > div > div :is(svg, img) { height: 18px !important; width: auto !important; }
${foot} > div > div > :last-child:not(:first-child) { margin-left: 6px !important; font-size: 11px !important; line-height: 18px !important; }
`;
}

/** Steam's own Steam menu, made to reach the thin bars. A floating one is in the middle and needs no change. */
export const thinSidesCSS = (): string => `
#MainNavMenuContainer [role="menu"] { height: auto !important; align-self: stretch; margin-top: ${THIN}px !important; margin-bottom: ${THIN}px !important; }
`;

/** The list of a game's options, and every other list that Steam opens in the same way. */
export function optionsCSS(classes: MenuClasses, palette: Palette): string {
  if (!known(classes.context, "contextMenuContents") || !known(classes.context, "contextMenuItem")) return "";
  const c = from(classes.context), box = c("contextMenuContents"), item = `${box} ${c("contextMenuItem")}`, on = `:is(${c("Focused")}, .gpfocus)`;
  return `
${box} { box-sizing: border-box !important; margin: 12px 0 40px !important; padding: 8px !important; max-height: calc(100vh - 150px) !important; scroll-padding: 8px 0 !important; border-radius: 19px !important; filter: none !important; ${look(palette)} }
${box} > :first-child { margin-top: 0 !important; } ${box} > :last-child { margin-bottom: 0 !important; }
${c("BasicContextMenuHeader")} { color: rgba(255, 255, 255, .7) !important; font-size: 16px !important; }
${rows(item, on, c("active"), palette)}
${item} { min-width: 264px !important; padding: 11px 14px !important; flex-shrink: 0; }
${item}${c("Destructive")}:not(${on}) { color: #ff9a9a !important; }
${item}${c("Destructive")}${on} { background: #d23b45 !important; color: #fff !important; }
${item}.disabled:not(${on}) { color: rgba(255, 255, 255, .35) !important; }
${box} ${c("ContextMenuSeparator")} { height: 1px !important; min-height: 1px !important; margin: 6px 14px !important; background: ${LINE} !important; }
`;
}

/** What is behind the cards, in the menus' own windows only. In Steam's main window this would hide its background. */
const CLEAR = `html, body, #MainNavMenuContainer, [id="QuickAccess-NA"] { background: transparent !important; }`;

function steamMenu(classes: MenuClasses, palette: Palette): string {
  const c = from(classes.running), old = known(classes.steam, "Menu");
  const root = "#MainNavMenuContainer", list = `${root} :is([role="menu"]${old ? `, ${old}` : ""})`, item = `${list} > div > div`;
  return `
/* As tall as what is in it, in the middle of the space between Steam's bars. While a game runs, Steam makes it as narrow as its icons. */
${list} { box-sizing: border-box !important; max-width: 224px; height: fit-content !important; max-height: calc(100% - var(--basicui-header-height, 40px) - 52px) !important; margin: auto 0 auto 8px !important; padding: 8px 0 !important; justify-content: flex-start !important; border-radius: 19px !important; container-type: inline-size; ${look(palette)} }
${list} > div { flex: none !important; }
${list} > div:not(:empty) { width: auto !important; margin: 1px 8px !important; border-radius: 11px; }
${list} > div:empty { width: auto !important; height: 1px !important; margin: 6px 22px !important; background: ${LINE} !important; }
${list} > div:empty:last-child { display: none !important; }
${/* Only the current page has a third part, a mark at its side. */ rows(item, ".gpfocus", ":has(> :nth-child(3))", palette)}
${item} { width: 100% !important; height: 38px !important; min-height: 38px !important; max-height: 38px !important; padding: 0 14px !important; }
${item} > :first-child:nth-last-child(3) { display: none !important; }
${item} > :last-child { margin-left: 14px !important; font-size: 16px !important; line-height: 20px !important; font-weight: 500 !important; }
@container (max-width: 100px) {
  ${list} > div:not(:empty) { margin: 1px 4px !important; transform: none !important; }
  ${list} > div:empty { margin: 6px 10px !important; transform: none !important; }
  ${item} { padding: 0 !important; justify-content: center !important; }
  ${item} > :last-child { display: none !important; }
}
/* The running game's own panel, beside the menu. */
${list} ~ div { flex-basis: calc(100vw - 52px) !important; overflow: hidden; ${gap(8, 19)} background-clip: padding-box !important; }
${list} ~ ${c("Visible")} { ${look(palette)} }
${rows(`${root} ${c("NavigationMenuItem")}`, ".gpfocus", c("Active"), palette)}
${root} ${c("NavigationMenuItem")}${c("Disabled")} { opacity: .45; }
`;
}

function quickAccess(classes: MenuClasses, palette: Palette): string {
  const c = from(classes.quick), old = known(classes.quick, "Tab"), back = `rgb(${surface(palette)})`;
  const menu = `[id="QuickAccess-Menu"]`, tab = `${menu} :is([id^="quickaccess_tab_"]${old ? `, ${old}` : ""})`;
  return `
/* Steam makes this wider than the part on screen, for chats beside the friends list. */
${menu} { position: relative; width: 348px !important; overflow: hidden !important; ${gap(6, 19)} ${look(palette)} }
.QAMFriendExpanded ${menu} { width: 100% !important; }
${menu} :is(${c("Tabs")}, ${c("PanelOuterNav")}, ${c("TabGroupPanel")}, ${c("TabContentColumn")}) { background: none !important; }
/* While a game runs, Steam puts a top bar and a footer inside this menu too. In a card they would be two black strips. */
${menu} :is([id="header"], [id="Footer"]) { display: none !important; }
${menu} > :has([role="tablist"]) { padding-bottom: 0 !important; }
${menu} > :has([role="tablist"])::before, ${menu} > :has([role="tablist"])::after { display: none !important; }
/* A title stays at the top while its page moves under it, so it is not see-through. */
${menu} :is(${c("Title")}, :has(+ [role="tabpanel"])) { ${known(classes.quick, "PanelSection") ? "padding-inline-start: 12px !important; " : ""}background: ${back} !important; box-shadow: 0 0 7px 12px ${back} !important; }
${rows(tab, ".gpfocus", `[aria-selected="true"], ${c("Selected")}`, palette)}
${tab} { flex: none !important; width: 34px !important; height: 38px !important; min-height: 38px !important; margin: 2px 5px !important; }
${tab} svg { width: 22px !important; height: 22px !important; transform: none !important; animation: none !important; }
${menu} ${c("PanelSection")} { padding-left: 12px !important; padding-right: 12px !important; }
${menu} ${c("PanelSectionRow")} > :first-child { --field-negative-horizontal-margin: 8px !important; }
${menu} ${c("PanelSectionTitle")} { color: rgba(255, 255, 255, .55) !important; font-size: 13px !important; line-height: 18px !important; }
`;
}

/** Settings in Quick Access. Steam draws its switches and sliders; only their colour is ours. */
function quickRows(classes: MenuClasses, palette: Palette): string {
  const c = from(classes.dialog), quick = `[id="QuickAccess-Menu"]`, colour = tint(palette);
  // Rows end before the card's edge. Steam's own spacing does that where its sections can be found (see above).
  const inset = known(classes.quick, "PanelSectionRow") ? "" : `${quick} ${c("Field")} { --field-negative-horizontal-margin: 10px !important; }`;
  return `
${inset}
${quick} ${c("Field")}${c("HighlightOnFocus")} { border-radius: 11px !important; }
${quick} ${c("Field")}${c("HighlightOnFocus")}:is(.gpfocus, .gpfocuswithin) { background: ${SOFT} !important; animation: none !important; transform: none !important; }
${quick} button.DialogButton { border-radius: 11px !important; }
${quick} button.DialogButton.gpfocus:not(.Primary, .Destructive, .Disabled, [disabled]) { background: ${fill(palette)} !important; color: rgb(${palette.onAccent}) !important; animation: none !important; }
${colour ? `${quick} ${c("Toggle")}:not(${c("Disabled")}) ${c("ToggleRail")}::before { background: rgb(${colour}) !important; }
${quick} ${from(classes.slider)("SliderTrack")} { --left-track-color: rgb(${colour}) !important; }` : ""}
`;
}

/** On a side menu's window while it is open. Steam keeps both when they are closed, where nothing should move. */
export const MOVING = "data-slim-home-moving";
/** A gradient on Steam's switches and sliders, a little deeper for their white knobs. On a slider it belongs to the whole track, so more of
 * it shows as the slider goes up. When it moves, it goes there and back, so it has no seam. These parts are small, and are only drawn while a menu is open. */
function gradientRows(classes: MenuClasses, { stops, accent }: Palette, moving: boolean): string {
  if (!stops) return "";
  const quick = `[id="QuickAccess-Menu"]`, c = from(classes.dialog), track = `${quick} ${from(classes.slider)("SliderTrack")}`, rail = `${quick} ${c("Toggle")}:not(${c("Disabled")}) ${c("ToggleRail")}`;
  const paint = (colours: string[]) => `linear-gradient(90deg, ${colours.map((colour) => `rgb(${tint({ accent: colour }) ?? accent})`).join(", ")})`;
  const move = (what: string, to: string) => `html[${MOVING}] ${what} { animation: ${to} 8s ease-in-out infinite alternate !important; }`;
  return `
${track} { container-type: inline-size; }
${track}::before { background: ${paint(stops)} 0 0 / ${moving ? 200 : 100}cqw 100% !important; }
${rail}::before { background: ${paint(stops)} 0 0 / ${moving ? "200%" : "100%"} 100% !important; }
${moving ? `${move(`${track}::before`, "slim-home-track")}
${move(`${rail}::before`, "slim-home-rail")}
@keyframes slim-home-track { to { background-position: -100cqw 0; } }
@keyframes slim-home-rail { to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { :is(${track}, ${rail})::before { animation: none !important; } }` : ""}
`;
}

/** Both side menus. `own` is for a window that holds nothing else. */
export const sidesCSS = (classes: MenuClasses, palette: Palette, own: boolean, moving = false): string =>
  `${own ? CLEAR : ""}${steamMenu(classes, palette)}${quickAccess(classes, palette)}${quickRows(classes, palette)}${gradientRows(classes, palette, moving)}`;

/** The list of pages in Steam's settings and in a game's properties. */
export function settingsCSS(classes: MenuClasses, palette: Palette): string {
  if (!known(classes.paged, "PagedSettingsDialog_PageList") || !known(classes.paged, "PagedSettingsDialog_PageListItem")) return "";
  const c = from(classes.paged), list = c("PagedSettingsDialog_PageList"), item = c("PagedSettingsDialog_PageListItem"), top = "calc(8px + var(--sh-top))";
  return `
/* The same colour as the page beside it, so that the card stands on one surface. */
${c("PagedSettingsDialog")} { background: #1a1c21 !important; } ${c("PagedSettingsDialog_PageListColumn")} { background: none !important; }
/* The list goes under Steam's top bar, unless it has a title above it or is in a dialog. */
${list} { --sh-top: var(--basicui-header-height, 0px); ${gap(8, 19)} border-top-width: ${top} !important; border-radius: 27px / calc(27px + var(--sh-top)) calc(27px + var(--sh-top)) 27px 27px !important; padding: 8px !important; scroll-padding: 8px 0 !important; ${look(palette)} }
${list}:is(${c("PagedSettingsDialog_PageList_ShowTitle")}, ${c("PageSettingsDialog_PageList_NoHeaderPadding")}) { --sh-top: 0px; }
${rows(item, ".gpfocus", c("Active"), palette)}
${item} { flex: none; margin: 1px 0 !important; padding: 8px 14px !important; }
${item}${c("DisabledItem")} { color: rgba(255, 255, 255, .35) !important; }
${list} ${c("Separator")} { margin-left: 14px !important; margin-right: 14px !important; }
`;
}
