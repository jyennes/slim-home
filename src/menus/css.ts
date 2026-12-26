// Steam's own menus as floating cards and pills, inspired by the Float theme (which has no licence: copy nothing from it).
// Shapes are cut out with clip-path, and nothing here changes a size, a margin or a position, so Steam's layout, scrolling and
// its own measuring stay as they were. Each part does nothing if Steam renamed anything it needs.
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
}

/** Gives a part's selectors, and its styles only if every name was there. */
function part(names: Names, build: (c: (name: string) => string) => string): string {
  let missing = false;
  const css = build((name) => {
    const value = names?.[name];
    if (!value || /\s/.test(value)) missing = true;
    return `.${value}`;
  });
  return missing ? "" : css;
}

const LINE = "rgba(255, 255, 255, .14)";
/** Cards are a little lighter than the colour set's shade, so that they stand out from what is behind them. */
const surface = ({ shade }: Palette) => shade.split(",").map((n) => Number(n) + 17).join(", ");
/** A rounded shape inside an element, with a thin line at its edge. */
const card = (inset: number, radius: number) =>
  `border-radius: ${radius + inset}px !important; clip-path: inset(${inset}px round ${radius}px); box-shadow: inset 0 0 0 ${inset + 1}px ${LINE} !important;`;
const white = "background: #fff !important; animation: none !important; color: #101216 !important; opacity: 1;";

/** The button prompts at the bottom of every page: a pill in the middle. Quick Access has a bar of its own. */
export const promptsCSS = (classes: MenuClasses, palette: Palette) => part(classes.footer, (c) => {
  const bar = `[id="Footer"]${c("BasicFooter")}:not(${c("QuickAccessFooter")})`;
  return `
/* The bar keeps its height and place, and is as wide as what is in it. */
${bar} { width: fit-content !important; min-width: 0 !important; margin-left: auto !important; margin-right: auto !important; padding: 0 20px !important; box-sizing: border-box; background: rgba(${surface(palette)}, .8) !important; ${card(3, 40)} }
${bar} ${c("FooterLegend")} { width: auto !important; flex: none !important; }
${bar} ${c("Spacer")} { flex: none !important; width: 18px !important; }
${bar} > * { opacity: .8; }
`;
});

/** The list of a game's options, and every other list that Steam opens in the same way. */
export const optionsCSS = (classes: MenuClasses, palette: Palette) => part(classes.context, (c) => {
  const box = c("contextMenuContents"), item = `${box} ${c("contextMenuItem")}`, on = `:is(${c("Focused")}, .gpfocus)`;
  return `
${box} { background: rgb(${surface(palette)}) !important; border: 0 !important; border-radius: 20px !important; box-shadow: inset 0 0 0 1px ${LINE}, 0 10px 34px rgba(0, 0, 0, .5) !important; }
${c("BasicContextMenuHeader")} { background: none !important; }
${item} { background: none !important; }
${item}${on} { ${white} clip-path: inset(1px 5px round 13px); }
${item}${on} * { color: inherit !important; }
/* The item whose own list is open. */
${item}${c("active")}:not(${on}) { background: ${LINE} !important; clip-path: inset(1px 5px round 13px); }
${item}${c("Destructive")}${on} { background: #c8323c !important; color: #fff !important; }
`;
});

/** What is behind the cards, in the menus' own windows only. In Steam's main window this would hide its background. */
const CLEAR = `html, body, #MainNavMenuContainer, [id="QuickAccess-NA"] { background: transparent !important; }`;

const steamMenu = (classes: MenuClasses, palette: Palette) => part(classes.steam, (c) => {
  const item = `${c("Menu")} > div > div`;
  return `
${c("Menu")} { background: rgb(${surface(palette)}) !important; ${card(6, 20)} }
${item} { background: none !important; }
${item}${c("Active")}, ${item}:has(> ${c("ActiveDot")}) { background: ${LINE} !important; clip-path: inset(2px 13px round 12px); }
${item} ${c("ActiveDot")} { opacity: 0; }
${item}.gpfocus { ${white} clip-path: inset(2px 13px round 12px); }
${item}.gpfocus * { color: inherit !important; }
`;
});

/** The running game's actions, and what the chosen one shows. */
const runningGame = (classes: MenuClasses, palette: Palette) => part(classes.running, (c) => `
${c("NavigationColumn")}, ${c("AppColumn")} { background: rgb(${surface(palette)}) !important; ${card(6, 20)} }
${c("NavigationMenuItem")}${c("Active")} { background: ${LINE} !important; border-radius: 12px !important; }
${c("NavigationMenuItem")}.gpfocus { ${white} border-radius: 12px !important; }
${c("NavigationMenuItem")}.gpfocus * { color: inherit !important; }
`);

/** Steam makes this window wider than the part of it on screen, for chats beside the friends list. */
const QUICK_WIDTH = 348;
const quickAccess = (classes: MenuClasses, palette: Palette) => part(classes.quick, (c) => {
  const menu = `[id="QuickAccess-Menu"]${c("QuickAccessMenu")}`, back = `rgb(${surface(palette)})`;
  return `
${menu} { background: ${back} !important; clip-path: inset(6px max(6px, calc(100% - ${QUICK_WIDTH - 6}px)) 6px 6px round 20px); }
.QAMFriendExpanded ${menu} { clip-path: inset(6px round 20px); }
${menu} :is(${c("Tabs")}, ${c("PanelOuterNav")}, ${c("TabGroupPanel")}, ${c("TabContentColumn")}) { background: none !important; }
/* A title can stay at the top while its page moves under it, so it is not see-through. */
${menu} ${c("Title")}, [id="Footer"] { background: ${back} !important; }
${c("Tab")} { background: none !important; }
${c("Tab")}${c("Selected")} { background: ${LINE} !important; clip-path: inset(3px 6px round 14px); }
${c("Tab")}.gpfocus { background: rgba(255, 255, 255, .26) !important; animation: none !important; clip-path: inset(3px 6px round 14px); }
`;
});

const quickRows = (classes: MenuClasses) => part(classes.dialog, (c) => `
[id="QuickAccess-Menu"] ${c("Field")}${c("HighlightOnFocus")}:is(.gpfocus, .gpfocuswithin) { background: ${LINE} !important; animation: none !important; border-radius: 12px !important; }
[id="QuickAccess-Menu"] button.DialogButton { border-radius: 20px !important; }
`);

/** Both side menus. `own` is for a window that holds nothing else. */
export function sidesCSS(classes: MenuClasses, palette: Palette, own: boolean): string {
  const steam = steamMenu(classes, palette), quick = quickAccess(classes, palette);
  if (!steam && !quick) return "";
  return `${own ? CLEAR : ""}${steam}${steam && runningGame(classes, palette)}${quick}${quick && quickRows(classes)}`;
}
