// The styles of each look, for Home and for anything that should match it.
import type { Settings } from "../settings";
import { CINEMA_CSS } from "./cinema";
import { CURTAIN_CSS } from "./curtain";
import { DOCK_CSS } from "./dock";
import { FRAME_CSS } from "./frame";
import { GALLERY_CSS } from "./gallery";
import { GRADIENT_CSS, movingRing } from "./gradient";
import { MOSAIC_CSS } from "./mosaic";
import { PANORAMA_CSS } from "./panorama";
import { CSS } from "./styles";
import { TOP_CSS, XBOX_CSS } from "./xbox";

const LOOKS: Record<Settings["look"], string> = { ps5: "", xbox: XBOX_CSS, cinema: CINEMA_CSS, dock: DOCK_CSS, mosaic: MOSAIC_CSS, gallery: GALLERY_CSS, curtain: CURTAIN_CSS + PANORAMA_CSS, frame: FRAME_CSS };

/** Which of its styles a look is in. "" in looks that have none. */
export const styleOf = (settings: Settings) => (settings.look === "curtain" ? settings.curtainStyle : settings.look === "cinema" ? settings.cinemaStyle : settings.look === "mosaic" ? settings.mosaicStyle : "");

/** `xboxBar`: the Cinema and Panorama looks can have the Xbox look's top bar. `turning`: colours travel round the ring. */
export const lookCSS = (look: Settings["look"], xboxBar = false, turning = false) => {
  const css = CSS + ((look === "cinema" || look === "curtain") && xboxBar ? TOP_CSS : "") + LOOKS[look];
  return css + (turning ? movingRing(css) : "") + GRADIENT_CSS;
};
