// Restyles Steam's own game page: art fills the first screen with the play bar over it, and the
// details start one screen down. Steam still builds the page, so everything on it keeps working.
import { fill } from "../home/gradient.ts";
import { type Palette } from "../home/palettes.ts";
import { BAR, GAP, LOGO, MENU_LOGO } from "./logo.ts";
import type { Settings } from "../settings.ts";

type Names = Record<string, string>;
export interface SteamClasses {
  page: Names;
  header: Names;
  play: Names;
  basic: Names;
  action: Names;
}

/** Steam's own words for its two icon buttons, in the user's language. */
export interface MenuWords {
  controller: string;
  manage: string;
}

/** Home's art is dark at the side in the PS5 look, and only at the bottom in Xbox, Panorama and Cinema's Shelf, Banner and Deck. */
export const lowShade = ({ look, cinemaStyle }: Pick<Settings, "look" | "cinemaStyle">) => look === "xbox" || look === "curtain" || (look === "cinema" && ["shelf", "banner", "deck"].includes(cinemaStyle));

/** What darkens the art. The way here from Home fades to the same (src/home/opening.ts). */
export function pageShade({ shade }: Pick<Palette, "shade">, low: boolean, menu: boolean): string {
  if (menu) return `linear-gradient(270deg, rgba(${shade}, .9), rgba(${shade}, .7) 20%, rgba(${shade}, .3) 40%, transparent 60%), linear-gradient(180deg, transparent 72%, rgb(${shade}))`;
  return `${low ? "" : `linear-gradient(90deg, rgba(${shade}, .7), rgba(${shade}, .1) 60%), `}linear-gradient(180deg, transparent 45%, rgba(${shade}, .9) 88%, rgb(${shade}))`;
}

/** The names used here that this Steam does not have, for the settings to tell. */
export function missingNames(classes: SteamClasses, menu: boolean): string[] {
  const missing = new Set<string>();
  const told = Object.fromEntries((["page", "header", "play", "basic", "action"] as const).map((group) => [group, new Proxy({}, {
    get: (_, name) => {
      const value = classes[group]?.[name as string];
      if (!value || /\s/.test(value)) missing.add(name as string);
      return "x";
    },
  })])) as unknown as SteamClasses;
  const palette = { shade: "", accent: "", onAccent: "" } as Palette;
  gamePageCSS(told, palette, "ps5", menu ? { controller: "", manage: "" } : undefined);
  return [...missing];
}

/** Returns no styles at all if Steam renamed anything used here: its normal page beats half a layout. */
export function gamePageCSS(classes: SteamClasses, palette: Palette, look: Settings["look"], menu?: MenuWords, low = look === "xbox" || look === "curtain"): string {
  let missing = false;
  const c = (group: keyof SteamClasses, name: string) => {
    const value = classes[group]?.[name];
    if (!value || /\s/.test(value)) missing = true;
    return `.${value}`;
  };
  const page = c("page", "InnerContainer");
  const play = `${page} ${c("action", "Green")} ${c("action", "PlayButton")}`;
  const round = `${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")}`;
  const child = `${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}`;
  // Play and the round buttons rest as the same glass, and only the selected one takes the colour set.
  // Install and Update keep Steam's own colours.
  const buttons = (ring: string) => `
${page} ${c("action", "Green")} { background: none !important; }
:is(${play}, ${round}):not(.gpfocus) { background: rgba(255, 255, 255, .2) !important; }
${play}:not(.gpfocus), ${play}:not(.gpfocus) *, ${round}:not(.gpfocus) { color: #fff !important; }
:is(${play}, ${round}).gpfocus { background: ${fill(palette)} !important; }
${play}.gpfocus, ${play}.gpfocus *, ${round}.gpfocus { color: rgb(${palette.onAccent}) !important; }
:is(${child}, ${round}).gpfocus { box-shadow: ${ring} !important; }
`;
  const ps5 = () => `/* Buttons like the ones on Home. */
${page} ${c("basic", "AppActionButton")}, ${child} { border-radius: 24px !important; }
${round} { border-radius: 50% !important; }
${buttons(`0 0 0 3px rgba(${palette.accent}, .5)`)}`;
  const xbox = () => `/* Buttons shaped like Home's tiles, with the same ring and glow. */
${page} ${c("basic", "AppActionButton")}, ${child}, ${round} { border-radius: 5px !important; }
${buttons(`0 0 0 2px rgb(${palette.shade}), 0 0 0 5px rgb(${palette.accent}), 0 0 14px 4px rgba(${palette.accent}, .6)`)}`;
  const art = () => `
/* One colour from the end of the art to the bottom of the details, so there is no edge between them. */
${page} { background: rgb(${palette.shade}); }
${page} ${c("page", "Header")} { height: 100vh !important; overflow: hidden; }
${page} :is(${c("header", "TopCapsule")}, ${c("header", "HeaderBackgroundImage")}, ${c("header", "ImgContainer")}) { height: 100% !important; }
${page} ${c("header", "ImgContainer")} ${c("header", "ImgSrc")} { width: 100% !important; height: 100% !important; max-height: none !important; object-fit: cover; object-position: 50% 20%; }
${page} ${c("header", "ImgBlur")} { display: none !important; }
${page} ${c("header", "HeaderBackgroundImage")}::after { content: ""; position: absolute; inset: 0; background:
  ${pageShade(palette, low, !!menu)}; }
${page} ${c("header", "BoxSizerValidRegion")}, ${page} ${c("header", "BoxSizer")}, ${page} ${c("header", "TitleImageContainer")} { position: static !important; width: 100% !important; height: 100% !important; margin: 0 !important; transform: none !important; }
${page} ${c("basic", "AppDetailsRoot")} { position: relative; }
${page} :is(${c("page", "AppDetailsOverviewPanel")}, ${c("page", "AppDetailsOverviewPanel")} > div, ${c("basic", "AppDetailsRoot")}) { background: none !important; }
/* Steam's blurred backdrop would cover the art. */
${page} :has(+ ${c("basic", "AppDetailsRoot")}) { display: none !important; }
/* Steam marks where the controller is with gpfocus classes. After the jump to the details, hide this. */
${page} ${c("basic", "PlaySection")}:not(.gpfocuswithin) ~ ${c("play", "CloudStatusRow")} { opacity: 0; }
${page} ${c("play", "CloudStatusRow")}::before, ${page} ${c("play", "CloudStatusRow")}::after { display: none !important; }
`;
  const bar = () => `
/* The logo sits above the play bar, wherever it was placed on the short header. */
${page} ${c("header", "BoxSizerContainer")} { inset: auto auto ${LOGO.bottom}px ${LOGO.left}px !important; width: 40vw !important; height: 26vh !important; margin: 0 !important; padding: 0 !important; }
${page} ${c("header", "TitleLogo")} { position: absolute !important; inset: auto auto 0 0 !important; width: auto !important; height: auto !important; max-width: 100% !important; max-height: 100% !important; margin: 0 !important; transform: none !important; filter: drop-shadow(0 2px 7px rgba(0, 0, 0, .65)); }

${page} ${c("page", "AppDetailsOverviewPanel")} { position: relative; margin-top: -${GAP + BAR + 26}px; }
${page} ${c("basic", "PlaySection")} { height: ${BAR}px; margin-bottom: ${GAP + 26 + 16}px; background: none !important; box-shadow: none !important; }
${page} ${c("play", "CloudStatusRow")} { position: absolute !important; top: ${BAR - 4}px; left: 24px; right: 24px; justify-content: flex-start !important; opacity: .75; }

/* Steam pulses a square behind the focused button. Play has its own ring, so it needs none. */
${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}::after { display: none !important; }
${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")}::after { border-radius: ${look === "xbox" ? "5px" : "50%"} !important; }

${look === "xbox" ? xbox() : ps5()}`;
  const css = art() + (menu ? gameMenuCSS(c, page, palette, menu) : bar());
  return missing ? "" : css;
}

/**
 * The list at the right. The play bar covers the whole art and its buttons go one under another. Steam reads
 * which way the controller moves from `flex-direction`, so up and down follow by themselves.
 */
function gameMenuCSS(c: (group: keyof SteamClasses, name: string) => string, page: string, palette: Palette, words: MenuWords): string {
  const bar = `${page} ${c("basic", "PlaySection")}`;
  const row = `${bar} ${c("basic", "ActionRow")}`;
  const action = `${row} ${c("basic", "AppActionButton")}`;
  const buttons = `${row} ${c("basic", "AppButtons")}`;
  const main = `${action} > ${c("action", "ButtonChild")}:first-child`;
  const other = `${action} > ${c("action", "ButtonChild")}:not(:first-child)`;
  const small = `${buttons} ${c("play", "MenuButton")}`;
  const stats = `${row} > :not(${c("basic", "ActionButtonAndStatusPanel")}, ${c("basic", "AppButtons")})`;
  const shadow = "text-shadow: 0 1px 2px rgba(0, 0, 0, .8), 0 0 12px rgba(0, 0, 0, .5)";
  // In a list, the buttons are only words. Their state is told by brightness, colour and the arrow.
  return `
${page} ${c("header", "BoxSizerContainer")} { inset: ${MENU_LOGO.top * 100}vh ${MENU_LOGO.right * 100}vw auto auto !important; width: ${MENU_LOGO.width * 100}vw !important; height: ${MENU_LOGO.height * 100}vh !important; margin: 0 !important; padding: 0 !important; }
${page} ${c("header", "TitleLogo")} { position: absolute !important; inset: 0 0 auto auto !important; width: auto !important; height: auto !important; max-width: 100% !important; max-height: 100% !important; margin: 0 !important; transform: none !important; filter: drop-shadow(0 2px 7px rgba(0, 0, 0, .65)); }

${page} ${c("page", "AppDetailsOverviewPanel")} { position: relative; margin-top: -100vh; }
${bar} { position: relative; box-sizing: border-box; height: 100vh !important; padding: 40vh 4.5vw 0 !important; background: none !important; box-shadow: none !important; }
${row}, ${buttons}, ${row} ${c("basic", "ActionButtonAndStatusPanel")} { display: flex !important; flex-direction: column !important; align-items: flex-end !important; justify-content: flex-start !important; gap: 0 !important; margin: 0 !important; }
/* The menu for playing from another device is before Play here, so that the words stay in line. */
${action} { display: flex !important; flex-direction: row-reverse !important; align-items: center !important; justify-content: flex-start !important; gap: 34px; width: auto !important; min-width: 0 !important; height: auto !important; background: none !important; box-shadow: none !important; }
${buttons} * { margin-inline: 0 !important; }

:is(${main}, ${small}) { position: relative !important; display: flex !important; align-items: center !important; justify-content: flex-end !important; width: auto !important; min-width: 0 !important; height: 7.4vh !important; padding: 0 !important; background: none !important; box-shadow: none !important; border: 0 !important; outline: none !important; overflow: visible !important; }
${main} ${c("action", "ButtonText")}, ${small}::before { width: auto !important; margin: 0 !important; padding: 0 !important; color: #fff !important; opacity: .72; font-size: 4.3vh !important; font-style: italic !important; font-weight: 500 !important; line-height: 1.2 !important; letter-spacing: 0 !important; text-transform: none !important; text-align: right !important; white-space: nowrap; ${shadow}; }
${small}::before { content: ${JSON.stringify(words.controller)}; }
${buttons} > :last-child ${c("play", "MenuButton")}::before, ${buttons} > ${c("play", "MenuButton")}:last-child::before { content: ${JSON.stringify(words.manage)}; }
:is(${main}, ${small}) > svg { display: none !important; }
${main}.gpfocus ${c("action", "ButtonText")}, ${small}.gpfocus::before { color: rgb(${palette.accent}) !important; opacity: 1; font-weight: 700 !important; }
${other} { display: grid !important; place-items: center; flex: none !important; box-sizing: border-box; width: 6vh !important; min-width: 0 !important; height: 6vh !important; margin: 0 !important; padding: 1.4vh !important; border: 0 !important; border-radius: 50% !important; outline: none !important; background: rgba(255, 255, 255, .2) !important; color: #fff !important; }
${other}.gpfocus { background: ${fill(palette)} !important; color: rgb(${palette.onAccent}) !important; }
${other}::after { display: none !important; }
/* The arrow takes the place of the square that Steam pulses behind the selected button. */
:is(${main}, ${small})::after { content: "" !important; position: absolute !important; inset: calc(50% - 1vh) calc(100% + 12px) auto auto !important; width: 1.7vh !important; height: 2vh !important; border: 0 !important; border-radius: 0 !important; background: rgb(${palette.accent}) !important; box-shadow: none !important; clip-path: polygon(0 0, 100% 50%, 0 100%); transform: none !important; animation: none !important; opacity: 0 !important; }
:is(${main}, ${small}).gpfocus::after { opacity: 1 !important; }

/* Last played and the rest: small lines in the corner. */
${stats} { position: absolute !important; right: 4.5vw; bottom: 11.5vh; display: flex !important; flex-direction: column !important; align-items: flex-end !important; flex: none !important; width: auto !important; max-width: 40vw; height: auto !important; max-height: none !important; overflow: visible !important; }
${stats} ${c("play", "GameStatsSection")} { display: flex !important; flex-direction: column !important; align-items: flex-end !important; gap: 0 !important; width: auto !important; }
${stats} ${c("play", "GameStatRight")} { display: flex !important; flex-direction: row !important; align-items: baseline !important; gap: 6px; padding: 0 !important; }
${stats} ${c("play", "GameStatRight")} > * { margin: 0 !important; color: rgba(255, 255, 255, .82) !important; font-size: 2.9vh !important; font-weight: 400 !important; line-height: 1.5 !important; letter-spacing: 0 !important; text-transform: none !important; ${shadow}; }
${page} ${c("play", "CloudStatusRow")} { position: absolute !important; top: calc(100vh - 11.5vh); right: 4.5vw; left: auto; width: auto !important; margin: 0 !important; padding: 0 !important; justify-content: flex-end !important; background: none !important; font-size: 2.9vh !important; opacity: .82; ${shadow}; }
`;
}

/** Hides Steam's footer over the art. It comes back once the controller is in the details below. */
export function footerCSS(classes: SteamClasses): string {
  const page = classes.page.InnerContainer, root = classes.basic.AppDetailsRoot, bar = classes.basic.PlaySection;
  if (!page || !root || !bar) return "";
  const details = `.${root} > :not(.${bar})`;
  return `body:has(.${page}):not(:has(${details}.gpfocuswithin, ${details} .gpfocuswithin)) [id="Footer"] { visibility: hidden !important; }`;
}
