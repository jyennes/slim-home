// Restyles Steam's own game page: art fills the first screen with the play bar over it, and the
// details start one screen down. Steam still builds the page, so everything on it keeps working.
import { type Palette } from "../home/palettes.ts";
import type { Settings } from "../settings.ts";

type Names = Record<string, string>;
export interface SteamClasses {
  page: Names;
  header: Names;
  play: Names;
  basic: Names;
  action: Names;
}

/** Space under the play bar, and the bar's height, in CSS pixels. Steam's footer is hidden here. */
const GAP = 14;
const BAR = 80;

/** Returns no styles at all if Steam renamed anything used here: its normal page beats half a layout. */
export function gamePageCSS(classes: SteamClasses, palette: Palette, look: Settings["look"]): string {
  let missing = false;
  const c = (group: keyof SteamClasses, name: string) => {
    const value = classes[group]?.[name];
    if (!value || /\s/.test(value)) missing = true;
    return `.${value}`;
  };
  const page = c("page", "InnerContainer");
  // Home's art is dark at the side in the PS5 look, and only at the bottom in the Xbox and Gallery looks.
  const side = look === "xbox" || look === "gallery" ? "" : `linear-gradient(90deg, rgba(${palette.shade}, .7), rgba(${palette.shade}, .1) 60%),`;
  const ps5 = () => `/* Buttons like the ones on Home. Only the plain Play button takes the colour set. */
${page} ${c("basic", "AppActionButton")}, ${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")} { border-radius: 24px !important; }
${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}.gpfocus { box-shadow: 0 0 0 3px rgba(255, 255, 255, .5) !important; }
${page} ${c("action", "Green")} ${c("action", "PlayButton")} { background: rgba(${palette.accent}, .86) !important; }
${page} ${c("action", "Green")} ${c("action", "PlayButton")}, ${page} ${c("action", "Green")} ${c("action", "PlayButton")} * { color: rgb(${palette.onAccent}) !important; }
${page} ${c("action", "Green")} ${c("action", "PlayButton")}.gpfocus { background: rgb(${palette.accent}) !important; box-shadow: 0 0 0 3px rgba(${palette.accent}, .38) !important; }
${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")} { border-radius: 50% !important; }
`;
  const xbox = () => `/* Buttons shaped like Home's tiles, with the same ring and glow. Only the plain Play button takes the colour set. */
${page} ${c("basic", "AppActionButton")}, ${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}, ${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")} { border-radius: 5px !important; }
${page} ${c("action", "Green")} ${c("action", "PlayButton")} { background: rgb(${palette.accent}) !important; }
${page} ${c("action", "Green")} ${c("action", "PlayButton")}, ${page} ${c("action", "Green")} ${c("action", "PlayButton")} * { color: rgb(${palette.onAccent}) !important; }
${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")}:not(.gpfocus) { background: rgba(${palette.shade}, .6) !important; color: #fff !important; }
${page} :is(${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}, ${c("basic", "AppButtons")} ${c("play", "MenuButton")}).gpfocus { box-shadow: 0 0 0 2px rgb(${palette.shade}), 0 0 0 5px rgb(${palette.accent}), 0 0 14px 4px rgba(${palette.accent}, .6) !important; }
`;
  const css = `
/* One colour from the end of the art to the bottom of the details, so there is no edge between them. */
${page} { background: rgb(${palette.shade}); }
${page} ${c("page", "Header")} { height: 100vh !important; overflow: hidden; }
${page} :is(${c("header", "TopCapsule")}, ${c("header", "HeaderBackgroundImage")}, ${c("header", "ImgContainer")}) { height: 100% !important; }
${page} ${c("header", "ImgContainer")} ${c("header", "ImgSrc")} { width: 100% !important; height: 100% !important; max-height: none !important; object-fit: cover; object-position: 50% 20%; }
${page} ${c("header", "ImgBlur")} { display: none !important; }
${page} ${c("header", "HeaderBackgroundImage")}::after { content: ""; position: absolute; inset: 0; background:
  ${side}
  linear-gradient(180deg, transparent 45%, rgba(${palette.shade}, .9) 88%, rgb(${palette.shade})); }

/* The logo sits above the play bar, wherever it was placed on the short header. */
${page} ${c("header", "BoxSizerContainer")} { inset: auto auto ${GAP + BAR + 34}px 24px !important; width: 40vw !important; height: 26vh !important; margin: 0 !important; padding: 0 !important; }
${page} ${c("header", "BoxSizerValidRegion")}, ${page} ${c("header", "BoxSizer")}, ${page} ${c("header", "TitleImageContainer")} { position: static !important; width: 100% !important; height: 100% !important; margin: 0 !important; transform: none !important; }
${page} ${c("header", "TitleLogo")} { position: absolute !important; inset: auto auto 0 0 !important; width: auto !important; height: auto !important; max-width: 100% !important; max-height: 100% !important; margin: 0 !important; transform: none !important; filter: drop-shadow(0 2px 7px rgba(0, 0, 0, .65)); }

${page} ${c("page", "AppDetailsOverviewPanel")} { position: relative; margin-top: -${GAP + BAR + 26}px; }
${page} ${c("basic", "AppDetailsRoot")} { position: relative; }
${page} :is(${c("page", "AppDetailsOverviewPanel")}, ${c("page", "AppDetailsOverviewPanel")} > div, ${c("basic", "AppDetailsRoot")}) { background: none !important; }
/* Steam's blurred backdrop would cover the art. */
${page} :has(+ ${c("basic", "AppDetailsRoot")}) { display: none !important; }
${page} ${c("basic", "PlaySection")} { height: ${BAR}px; margin-bottom: ${GAP + 26 + 16}px; background: none !important; box-shadow: none !important; }
${page} ${c("play", "CloudStatusRow")} { position: absolute !important; top: ${BAR - 4}px; left: 24px; right: 24px; justify-content: flex-start !important; opacity: .75; }
/* Steam marks where the controller is with gpfocus classes. After the jump to the details, hide this. */
${page} ${c("basic", "PlaySection")}:not(.gpfocuswithin) ~ ${c("play", "CloudStatusRow")} { opacity: 0; }
${page} ${c("play", "CloudStatusRow")}::before, ${page} ${c("play", "CloudStatusRow")}::after { display: none !important; }

/* Steam pulses a square behind the focused button. Play has its own ring, so it needs none. */
${page} ${c("basic", "AppActionButton")} ${c("action", "ButtonChild")}::after { display: none !important; }
${page} ${c("basic", "AppButtons")} ${c("play", "MenuButton")}::after { border-radius: ${look === "xbox" ? "5px" : "50%"} !important; }

${look === "xbox" ? xbox() : ps5()}`;
  return missing ? "" : css;
}

/** Hides Steam's footer over the art. It comes back once the controller is in the details below. */
export function footerCSS(classes: SteamClasses): string {
  const page = classes.page.InnerContainer, root = classes.basic.AppDetailsRoot, bar = classes.basic.PlaySection;
  if (!page || !root || !bar) return "";
  const details = `.${root} > :not(.${bar})`;
  return `body:has(.${page}):not(:has(${details}.gpfocuswithin, ${details} .gpfocuswithin)) [id="Footer"] { visibility: hidden !important; }`;
}
