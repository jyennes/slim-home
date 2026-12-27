// Colour sets that are a gradient, such as Rainbow. What is filled with the colour, and the ring around the selected game, show all of it.
// Thin outlines, glows and small icons take the set's one accent, as in the other sets.
//
// With "Moving color" the ring turns slowly into the same gradient shifted along: a second ring that fades in and out, so only `opacity` moves.
import type { Palette } from "./palettes.ts";

const light = ([r, g, b]: number[]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** The same colour, dark enough for white text, and to be seen on a light theme. */
export function deep(colour: string): string {
  let rgb = colour.split(",").map(Number);
  while (1.05 / (light(rgb) + 0.05) < 4.6) rgb = rgb.map((v) => Math.floor(v * 0.96));
  return rgb.join(", ");
}

const line = (angle: number, stops: string[]) => `linear-gradient(${angle}deg, ${stops.map((stop) => `rgb(${stop})`).join(", ")})`;
/** Only a little further round: half way through the fade the two mix, and opposite colours would make a muddy grey. */
const shifted = (stops: string[]) => { const by = Math.floor(stops.length / 3) || 1; return [...stops.slice(by), ...stops.slice(0, by)]; };

/** What something filled with the colour set gets as its background. */
export const fill = ({ stops, accent }: Palette) => (stops ? line(90, stops) : `rgb(${accent})`);

export const gradientVars = ({ stops, onAccent }: Palette): Record<string, string> => {
  if (!stops) return {};
  const dark = stops.map(deep);
  return {
    "--sh-fill": line(90, stops), "--sh-on-fill": `rgb(${onAccent})`, "--sh-fill-deep": line(90, dark),
    "--sh-ring": line(135, stops), "--sh-ring-next": line(135, shifted(stops)),
    "--sh-ring-deep": line(135, dark), "--sh-ring-next-deep": line(135, shifted(dark)),
  };
};

/** The second ring has the shape of the first in every look and style: their own rules for it, copied. Each is on one line. */
export const secondRing = (css: string) => css.split("\n").filter((rule) => rule.includes(".sh-tile::before {")).map((rule) => rule.replace(".sh-tile::before", ".sh-tile[data-focus=true]::after")).join("\n");

/** Mosaic's ring is a plate behind the art. It has no border, and neither does the bar under a logo in Cinema's Logos. */
const root = ".sh-root[data-gradient]", outlined = ".sh-root[data-gradient]:not([data-gradient=mosaic], [data-gradient=library])";
const logos = `${outlined} .sh-stage[data-style=logos]`;
const next = ".sh-stage[data-color] .sh-tile[data-focus=true]::after";

/** After every look's own styles. */
export const GRADIENT_CSS = `
${root} .sh-stage { --ms-ring: var(--sh-ring); }
${root} .sh-stage[data-theme=light] { --sh-fill: var(--sh-fill-deep); --sh-on-fill: #fff; --sh-ring: var(--sh-ring-deep); --sh-ring-next: var(--sh-ring-next-deep); }
${root} :is(.dk-icon[data-focus=true], .ms-pages i[data-on=true]) { background: var(--sh-fill) !important; }
${root} .dk-icon[data-focus=true] { color: var(--sh-on-fill) !important; }
/* A border can't be both round and a gradient, so the middle is cut out of a filled box. */
${outlined} .sh-tile::before, ${outlined} ${next}, ${root} :is(.lb-card, .lb-open)::before {
  border-color: transparent; background: var(--sh-ring) border-box; box-shadow: none;
  -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0) border-box; -webkit-mask-composite: xor; mask-composite: exclude; }
${logos} .sh-tile::before, ${logos}[data-color] .sh-tile[data-focus=true]::after { background: var(--sh-ring); -webkit-mask: none; mask: none; }
/* The ring's own glow is cut off with its middle. */
.sh-root[data-gradient=xbox] .sh-tile[data-focus=true] { box-shadow: 0 0 calc(var(--u) * 14) calc(var(--u) * 5) rgba(var(--sh-accent), .5); }

/* The second ring. Tiles rest when nobody has pressed anything for a while (useRest), and it follows them. */
${root} ${next} { background-image: var(--sh-ring-next) !important; opacity: 0; transition: none; animation: sh-tint 4s ease-in-out infinite alternate; animation-play-state: inherit; }
/* Only the ring: covers in Gallery fade in, and must not stop half way. */
${root} .sh-stage[data-color=paused] .sh-tile[data-focus=true]::after { animation-play-state: paused; }
@keyframes sh-tint { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { ${root} ${next} { animation: none; } }
`;
