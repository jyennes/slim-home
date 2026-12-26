// The styles of each look, for Home and for anything that should match it.
import type { Settings } from "../settings";
import { CINEMA_CSS } from "./cinema";
import { DOCK_CSS } from "./dock";
import { GALLERY_CSS } from "./gallery";
import { MOSAIC_CSS } from "./mosaic";
import { CSS } from "./styles";
import { TOP_CSS, XBOX_CSS } from "./xbox";

const LOOKS: Record<Settings["look"], string> = { ps5: "", xbox: XBOX_CSS, cinema: CINEMA_CSS, dock: DOCK_CSS, mosaic: MOSAIC_CSS, gallery: GALLERY_CSS };

/** `xboxBar`: the Cinema look can have the Xbox look's top bar. */
export const lookCSS = (look: Settings["look"], xboxBar = false) => CSS + (look === "cinema" && xboxBar ? TOP_CSS : "") + LOOKS[look];
