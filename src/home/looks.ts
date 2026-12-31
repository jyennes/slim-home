// The styles of each look, for Home and for anything that should match it.
import type { Settings } from "../settings";
import { CINEMA_BASE_CSS, CINEMA_CSS } from "./cinema";
import { CURTAIN_CSS } from "./curtain";
import { DOCK_CSS } from "./dock";
import { FRAME_CSS } from "./frame";
import { GALLERY_CSS, SIMPLE_CSS } from "./gallery";
import { GRADIENT_CSS, movingRing } from "./gradient";
import { MOSAIC_CSS } from "./mosaic";
import { PANORAMA_CSS } from "./panorama";
import { CSS } from "./styles";
import { TOP_CSS, XBOX_CSS } from "./xbox";

const LOOKS: Record<Settings["look"], string> = { ps5: "", xbox: XBOX_CSS, cinema: CINEMA_BASE_CSS + CINEMA_CSS, dock: DOCK_CSS, mosaic: MOSAIC_CSS, curtain: CURTAIN_CSS + PANORAMA_CSS, list: FRAME_CSS };
/** Styles that are not made of the same parts as the first of their look. Chapter is made as the Cinema look is. */
const STYLES: Record<string, string> = { shelf: CINEMA_BASE_CSS + GALLERY_CSS, banner: CINEMA_BASE_CSS + GALLERY_CSS, deck: CINEMA_BASE_CSS + GALLERY_CSS, chapter: LOOKS.cinema };
/** For looks that can have another's top bar. The PS5 look's is in `CSS`. */
const BARS: Record<string, string> = { xbox: TOP_CSS, text: TOP_CSS, simple: SIMPLE_CSS };

/** Which of its styles a look is in. "" in looks that have none. */
export const styleOf = (settings: Settings) => ({ ps5: "", xbox: "", dock: settings.dockStyle, cinema: settings.cinemaStyle, mosaic: settings.mosaicStyle, curtain: settings.curtainStyle, list: settings.listStyle })[settings.look] ?? "";

/** `bar`: the top bar that is on screen, if any. `turning`: colours travel round the ring. */
export const lookCSS = (settings: Settings, bar = "none", turning = false) => {
  const { look } = settings;
  const css = CSS + (["cinema", "curtain", "list"].includes(look) ? BARS[bar] ?? "" : "") + (STYLES[styleOf(settings)] ?? LOOKS[look]);
  return css + (turning ? movingRing(css) : "") + GRADIENT_CSS;
};
