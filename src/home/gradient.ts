// Colour sets that are a gradient, such as Sunset. What is filled with the colour, and the ring around the selected game, show all of it.
// Thin outlines, glows and small icons take the set's one accent, as in the other sets.
//
// On Home the colours travel round that ring: a disc of them turns behind a cut-out, so only `transform` moves. It rests like a moving background.
import type { Palette } from "./palettes.ts";

const light = ([r, g, b]: number[]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** The same colour, dark enough for white text, and to be seen on a light theme. */
export function deep(colour: string): string {
  let rgb = colour.split(",").map(Number);
  while (1.05 / (light(rgb) + 0.05) < 4.6) rgb = rgb.map((v) => Math.floor(v * 0.96));
  return rgb.join(", ");
}

const line = (angle: number, stops: string[]) => `linear-gradient(${angle}deg, ${stops.map((stop) => `rgb(${stop})`).join(", ")})`;
/** All the way round and back to the first colour, so that it has no seam as it turns. */
const disc = (stops: string[]) => `conic-gradient(${[...stops, stops[0]].map((stop) => `rgb(${stop})`).join(", ")})`;

/** What something filled with the colour set gets as its background. */
export const fill = ({ stops, accent, ringOnly }: Palette) => (stops && !ringOnly ? line(90, stops) : `rgb(${accent})`);
/** What stands for the set in the settings: all of its colours, even if only rings show them. */
export const sample = (palette: Palette) => (palette.swatch ? `rgb(${palette.swatch})` : fill({ ...palette, ringOnly: false }));

export const gradientVars = ({ stops, lightStops = stops, onAccent, ringOnly }: Palette): Record<string, string> => {
  if (!stops || !lightStops) return {};
  const dark = lightStops.map(deep);
  return {
    ...(!ringOnly && { "--sh-fill": line(90, stops), "--sh-on-fill": `rgb(${onAccent})`, "--sh-fill-deep": line(90, dark), "--sh-on-fill-deep": "#fff" }),
    "--sh-ring": line(135, stops), "--sh-ring-deep": line(135, dark),
    "--sh-disc": disc(stops), "--sh-disc-deep": disc(dark),
  };
};

/** The moving ring (`Ring` in parts.tsx) has the shape of the still one in every look and style: their own rules for it, copied. Each is on one line. */
export const movingRing = (css: string) => css.split("\n").filter((rule) => rule.includes(".sh-tile::before {")).map((rule) => rule.replace(".sh-tile::before", ".sh-tile > .sh-ring")).join("\n");

/** Mosaic's ring is a plate behind the art. It has no border, and neither does the bar under a logo in Cinema's Logos, which stands still. */
const root = ".sh-root[data-gradient]", outlined = ".sh-root[data-gradient]:not([data-gradient=mosaic], [data-gradient=library])";
const logos = `${outlined} .sh-stage[data-style=logos]`, moving = `${root} .sh-stage[data-color]:not([data-style=logos])`;
/** The Switch 2 style has the same ring around the buttons in its dock. */
const ringed = `${root} .sh-stage[data-style=switch2] .dk-icon`;

/** After every look's own styles. */
export const GRADIENT_CSS = `
.sh-ring { display: none; }
${root} .sh-stage { --ms-ring: var(--sh-ring); }
${root} .sh-stage[data-theme=light] { --sh-fill: var(--sh-fill-deep); --sh-on-fill: var(--sh-on-fill-deep); --sh-ring: var(--sh-ring-deep); --sh-disc: var(--sh-disc-deep); }
${root} .sh-stage:not([data-style=switch2]) .dk-icon[data-focus=true], ${root} .ms-pages i[data-on=true] { background: var(--sh-fill, var(--sh-focus)) !important; }
${root} .sh-stage:not([data-style=switch2]) .dk-icon[data-focus=true] { color: var(--sh-on-fill, var(--sh-on-focus)) !important; }
/* A border can't be both round and a gradient, so the middle is cut out of a filled box. */
${outlined} .sh-tile::before, ${outlined} .sh-tile > .sh-ring, ${ringed}::before, ${ringed} > .sh-ring, ${root} :is(.lb-card, .lb-open)::before {
  border-color: transparent; background: var(--sh-ring) border-box; box-shadow: none;
  -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0) border-box; -webkit-mask-composite: xor; mask-composite: exclude; }
${logos} .sh-tile::before { background: var(--sh-ring); -webkit-mask: none; mask: none; }
/* The ring's own glow is cut off with its middle. */
.sh-root[data-gradient=xbox] .sh-tile[data-focus=true] { box-shadow: 0 0 calc(var(--u) * 14) calc(var(--u) * 5) rgba(var(--sh-accent), .5); }

/* The moving ring, in place of the still one. The disc covers it at every angle, whatever the tile's shape. */
${moving} :is(.sh-tile, .dk-icon) > .sh-ring { display: block; opacity: 1; pointer-events: none; animation: sh-in .15s ease-out; }
.sh-root[data-gradient=mosaic] .sh-ring { overflow: hidden; }
${moving} :is(.sh-tile, .dk-icon)[data-focus=true]::before { opacity: 0; transition: none; }
.sh-ring b { position: absolute; left: 50%; top: 50%; width: 300%; aspect-ratio: 1; background: var(--sh-disc); transform: translate(-50%, -50%); animation: sh-turn 6s linear infinite; }
.sh-stage[data-color=paused] .sh-ring b { animation-play-state: paused; }
@keyframes sh-turn { to { transform: translate(-50%, -50%) rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .sh-ring b { animation: none !important; } }
`;
