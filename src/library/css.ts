// The Library's own styles, after the home's. Sizes are in u() units. Only transform and opacity move.
import { PLAIN_COLOURS } from "../home/palettes";
import { u } from "../home/styles";
import { COVER, OPEN } from "./wall";

const light = ".sh-stage[data-theme=light]";
const dark = ".sh-stage[data-theme=dark]";
const oled = ".sh-stage[data-theme=oled]";
/** From the edge of a closed cover to the edge of an open one. */
const REST = OPEN - COVER.w;
const EASE = ".2s cubic-bezier(.2,.7,.3,1)";

export const LIBRARY_CSS = `
.sh-stage { --lb-ink: 255, 255, 255; --lb-veil: var(--sh-shade); }
${dark} { --lb-veil: ${PLAIN_COLOURS.dark.back}; }
${oled} { --lb-veil: ${PLAIN_COLOURS.oled.back}; }
${light} { --lb-ink: ${PLAIN_COLOURS.light.text}; --lb-veil: ${PLAIN_COLOURS.light.back}; }
${light} :is(.lb-bar, .lb-wall, .lb-note) { --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; }
/* Only for the launch screen. */
.sh-shade { opacity: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .sh-shade { opacity: 1; }

/* Soft art behind the wall, or a plain colour in a theme. It fades to show the sharp art when a game starts. */
.lb-back { position: absolute; inset: 0; background: rgb(var(--lb-veil)); transition: opacity .3s; }
.lb-back .sh-back { background: none; }
.lb-back canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.lb-back::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(var(--sh-shade), .86), rgba(var(--sh-shade), .62) 40%, rgba(var(--sh-shade), .9)); }
.sh-stage[data-theme] .lb-back::after { display: none; }

.lb-bar { position: absolute; top: ${u(22)}; left: ${u(48)}; right: ${u(48)}; height: ${u(44)}; display: flex; align-items: center; gap: ${u(6)}; color: rgb(var(--lb-ink)); font-size: ${u(20)}; transition: opacity .2s; }
.lb-key { padding: 0 ${u(9)}; border-radius: ${u(8)}; font-size: ${u(16)}; line-height: ${u(28)}; font-weight: 600; color: var(--sh-dim); background: rgba(var(--lb-ink), .1); }
.lb-tab { padding: 0 ${u(18)}; border-radius: ${u(20)}; line-height: ${u(40)}; font-weight: 600; color: var(--sh-dim); }
.lb-tab[data-current=true] { background: var(--sh-focus); color: var(--sh-on-focus); }
.lb-count { margin-left: ${u(12)}; color: var(--sh-dim); font-size: ${u(18)}; }

.lb-cover { position: absolute; left: 0; top: 0; width: ${u(COVER.w)}; height: ${u(COVER.h)}; border-radius: ${u(12)}; transition: transform ${EASE}, opacity .15s; will-change: transform; }
/* Rows that have gone up, behind the top bar. */
.lb-cover[data-gone=true] { opacity: 0; pointer-events: none; }
.lb-cover .sh-art { box-shadow: 0 ${u(3)} ${u(10)} rgba(0,0,0,.28); color: #fff; }
.lb-cover .sh-art img { object-position: 50% 50%; }
.lb-cover[data-installed=false] .sh-art { opacity: .55; }
.lb-cover[data-selected=true] { z-index: 1; }

/* The selected cover opens to the right: a window slides out while what is in it stays still, so nothing is stretched. */
.lb-open { position: absolute; left: 0; top: 0; width: ${u(OPEN)}; height: ${u(COVER.h)}; border-radius: inherit; }
.lb-open::before { content: ""; position: absolute; inset: ${u(-6)}; border: ${u(3)} solid var(--sh-focus); border-radius: ${u(18)}; animation: sh-in .2s ease-out both; }
.lb-clip, .lb-slide, .lb-still { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
.lb-slide { animation: lb-out ${EASE} both; }
.lb-still { animation: lb-back ${EASE} both; background: linear-gradient(145deg, rgb(var(--sh-glow)), rgb(var(--sh-shade))); }
.lb-still img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 25%; }
@keyframes lb-out { from { transform: translateX(${u(-REST)}); } }
@keyframes lb-back { from { transform: translateX(${u(REST)}); } }
.lb-info { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(56)} ${u(18)} ${u(14)}; color: #fff; background: linear-gradient(180deg, transparent, rgba(0,0,0,.6) 45%, rgba(0,0,0,.86)); }
.lb-info b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: ${u(26)}; line-height: ${u(31)}; font-weight: 700; }
.lb-info div { margin-top: ${u(3)}; font-size: ${u(17)}; line-height: ${u(23)}; color: #dde2ea; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.lb-note { position: absolute; top: 42%; left: ${u(200)}; right: ${u(200)}; text-align: center; font-size: ${u(24)}; line-height: ${u(34)}; color: rgb(var(--lb-ink)); }
.sh-stage[data-launching=true] :is(.lb-back, .lb-bar, .lb-wall) { opacity: 0; pointer-events: none; }
.lb-wall { transition: opacity .2s; }
.xb-launch { position: absolute; left: ${u(48)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
