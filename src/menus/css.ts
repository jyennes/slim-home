// Steam's own menus as floating cards and pills, inspired by the Float theme (which has no licence: copy nothing from it).
// Shapes are cut out with clip-path, and sizes, margins and positions stay as Steam made them (only the button prompts are
// narrower), so its layout, scrolling and own measuring still work. A menu keeps Steam's style if a name it depends on is gone.
import type { Palette } from "../home/palettes.ts";

type Names = Record<string, string> | undefined;
export interface MenuClasses {
  footer: Names;
  context: Names;
  /** The Steam menu's list. */
  steam: Names;
  /** The panels beside it while a game runs. */
  running: Names;
  quick: Names;
  dialog: Names;
  /** Steam's settings and a game's properties: a list of pages at the left. */
  paged: Names;
}

/** Styles for one menu, or none if a name in `needs` is missing. Rules about any other missing name match nothing. */
function part(names: Names, needs: string[], build: (c: (name: string) => string) => string): string {
  const found = (name: string) => (names?.[name] && !/\s/.test(names[name]) ? names[name] : undefined);
  return needs.every(found) ? build((name) => `.${found(name) ?? "slim-home-none"}`) : "";
}

const LINE = "rgba(255, 255, 255, .13)";
const SOFT = "rgba(255, 255, 255, .1)";
/** Cards are a little lighter than the colour set's shade, so that they stand out from what is behind them. */
const surface = ({ shade }: Palette) => shade.split(",").map((n) => Number(n) + 15).join(", ");
/** A rounded shape inside an element, with a thin line at its edge. */
const card = (inset: number, radius: number) =>
  `border-radius: ${radius + inset}px !important; clip-path: inset(${inset}px round ${radius}px); box-shadow: inset 0 0 0 ${inset + 1}px ${LINE} !important;`;

/** Rows in a list, which look the same in every menu: quiet, then a soft fill for the current one, then the colour set's accent. */
function rows(row: string, focus: string, current: string, shape: string, { accent, onAccent }: Palette) {
  return `
${row} { background: none !important; color: rgba(255, 255, 255, .78) !important; transition: none !important; }
${row}${current}:not(${focus}) { background: ${SOFT} !important; color: #fff !important; ${shape} }
${row}${focus} { background: rgb(${accent}) !important; animation: none !important; color: rgb(${onAccent}) !important; ${shape} }
${row} > *, ${row}${focus} * { color: inherit !important; }
`;
}

/** The button prompts at the bottom of every page: a pill in the middle. Quick Access has a bar of its own. */
export const promptsCSS = (classes: MenuClasses, palette: Palette) => part(classes.footer, ["BasicFooter", "FooterLegend", "Spacer"], (c) => {
  const bar = `[id="Footer"]${c("BasicFooter")}:not(${c("QuickAccessFooter")})`;
  return `
/* The bar keeps its height, and is as wide as what is in it. */
${bar} { width: fit-content !important; min-width: 0 !important; left: 0; right: 0; margin-left: auto !important; margin-right: auto !important; padding: 0 18px !important; box-sizing: border-box; background: rgba(${surface(palette)}, .82) !important; ${card(5, 40)} }
${bar} ${c("FooterLegend")} { width: auto !important; flex: none !important; }
${bar} ${c("Spacer")} { flex: none !important; width: 14px !important; }
${bar} > * { opacity: .72; }
`;
});

/** The list of a game's options, and every other list that Steam opens in the same way. */
export const optionsCSS = (classes: MenuClasses, palette: Palette) => part(classes.context, ["contextMenuContents", "contextMenuItem"], (c) => {
  const box = c("contextMenuContents"), item = `${box} ${c("contextMenuItem")}`, on = `:is(${c("Focused")}, .gpfocus)`;
  const shape = "clip-path: inset(1px 6px round 12px);";
  return `
${box} { background: rgb(${surface(palette)}) !important; border: 0 !important; border-radius: 20px !important; box-shadow: inset 0 0 0 1px ${LINE}, 0 12px 36px rgba(0, 0, 0, .55) !important; }
${c("BasicContextMenuHeader")} { background: none !important; color: rgba(255, 255, 255, .55) !important; }
${rows(item, on, c("active"), shape, palette)}
${item}${c("Destructive")}:not(${on}) { color: #ff9a9a !important; }
${item}${c("Destructive")}${on} { background: #d23b45 !important; color: #fff !important; }
${c("ContextMenuSeparator")} { opacity: .4; }
`;
});

/** What is behind the cards, in the menus' own windows only. In Steam's main window this would hide its background. */
const CLEAR = `html, body, #MainNavMenuContainer, [id="QuickAccess-NA"] { background: transparent !important; }`;

const steamMenu = (classes: MenuClasses, palette: Palette) => part(classes.steam, ["Menu"], (c) => `
${c("Menu")} { background: rgb(${surface(palette)}) !important; ${card(6, 20)} }
${rows(`${c("Menu")} > div > div`, ".gpfocus", `:is(${c("Active")}, :has(> ${c("ActiveDot")}))`, "clip-path: inset(2px 13px round 12px);", palette)}
${c("Menu")} ${c("ActiveDot")} { opacity: 0; }
${c("Menu")} > ${c("RunnningAppSeparator")} { opacity: .4; }
`);

/** The running game's actions, and what the chosen one shows. */
const runningGame = (classes: MenuClasses, palette: Palette) => part(classes.running, ["NavigationColumn", "AppColumn", "NavigationMenuItem"], (c) => `
${c("NavigationColumn")}, ${c("AppColumn")} { background: rgb(${surface(palette)}) !important; ${card(6, 20)} }
${rows(c("NavigationMenuItem"), ".gpfocus", c("Active"), "border-radius: 12px !important;", palette)}
${c("NavigationMenuItem")}${c("Disabled")} { opacity: .45; }
`);

/** Steam makes this window wider than the part of it on screen, for chats beside the friends list. */
const QUICK_WIDTH = 348;
const quickAccess = (classes: MenuClasses, palette: Palette) => part(classes.quick, ["QuickAccessMenu", "Tab"], (c) => {
  const menu = `[id="QuickAccess-Menu"]${c("QuickAccessMenu")}`, back = `rgb(${surface(palette)})`, shape = "clip-path: inset(4px 11px round 11px);";
  return `
${menu} { background: ${back} !important; clip-path: inset(6px max(6px, calc(100% - ${QUICK_WIDTH - 6}px)) 6px 6px round 20px); }
.QAMFriendExpanded ${menu} { clip-path: inset(6px round 20px); }
${menu} :is(${c("Tabs")}, ${c("PanelOuterNav")}, ${c("TabGroupPanel")}, ${c("TabContentColumn")}) { background: none !important; }
/* A thin line in place of the darker strip behind the icons. */
${menu} ${c("Tabs")} { box-shadow: inset -1px 0 0 ${SOFT} !important; }
/* A title can stay at the top while its page moves under it, so it is not see-through. */
${menu} ${c("Title")}, [id="Footer"] { background: ${back} !important; }
${rows(c("Tab"), ".gpfocus", c("Selected"), shape, palette)}
`;
});

/** Settings in Quick Access. */
const quickRows = (classes: MenuClasses, palette: Palette) => part(classes.dialog, ["Field"], (c) => {
  const quick = `[id="QuickAccess-Menu"]`;
  return `
${quick} ${c("Field")}${c("HighlightOnFocus")}:is(.gpfocus, .gpfocuswithin) { background: ${SOFT} !important; animation: none !important; border-radius: 12px !important; }
${quick} button.DialogButton { border-radius: 20px !important; }
${quick} ${c("Toggle")}${c("On")} ${c("ToggleRail")} { background: rgb(${palette.accent}) !important; }
${quick} ${c("Toggle")}${c("On")} ${c("ToggleSwitch")} { background: rgb(${palette.onAccent}) !important; }
`;
});

/** Both side menus. `own` is for a window that holds nothing else. */
export function sidesCSS(classes: MenuClasses, palette: Palette, own: boolean): string {
  const steam = steamMenu(classes, palette), quick = quickAccess(classes, palette);
  if (!steam && !quick) return "";
  return `${own ? CLEAR : ""}${steam}${steam && runningGame(classes, palette)}${quick}${quick && quickRows(classes, palette)}`;
}

/** The list of pages in Steam's settings and in a game's properties. */
export const settingsCSS = (classes: MenuClasses, palette: Palette) => part(classes.paged, ["PagedSettingsDialog_PageListColumn", "PagedSettingsDialog_PageListItem"], (c) => `
${c("PagedSettingsDialog_PageListColumn")} { background: rgb(${surface(palette)}) !important; ${card(6, 20)} }
${c("PagedSettingsDialog_PageList")} { background: none !important; }
${rows(c("PagedSettingsDialog_PageListItem"), ".gpfocus", c("Active"), "clip-path: inset(2px 13px round 12px);", palette)}
`);
