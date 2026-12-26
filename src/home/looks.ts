// The styles of each look, for Home and for anything that should match it.
import type { Settings } from "../settings";
import { CINEMA_CSS } from "./cinema";
import { CURTAIN_CSS } from "./curtain";
import { DOCK_CSS } from "./dock";
import { GALLERY_CSS } from "./gallery";
import { MOSAIC_CSS } from "./mosaic";
import { PANORAMA_CSS } from "./panorama";
import { CSS } from "./styles";
import { TOP_CSS, XBOX_CSS } from "./xbox";

const LOOKS: Record<Settings["look"], string> = { ps5: "", xbox: XBOX_CSS, cinema: CINEMA_CSS, dock: DOCK_CSS, mosaic: MOSAIC_CSS, gallery: GALLERY_CSS, curtain: CURTAIN_CSS + PANORAMA_CSS };

/** `xboxBar`: the Cinema and Panorama looks can have the Xbox look's top bar. */
export const lookCSS = (look: Settings["look"], xboxBar = false) => CSS + ((look === "cinema" || look === "curtain") && xboxBar ? TOP_CSS : "") + LOOKS[look];
