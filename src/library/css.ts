// The Library's own styles, after the home's. Sizes are in u() units. Only transform and opacity move.
import { PLAIN_COLOURS } from "../home/palettes";
import { u } from "../home/styles";
import { COVER, GROUPS, OPEN } from "./wall";

const light = ".sh-stage[data-theme=light]";
const dark = ".sh-stage[data-theme=dark]";
const oled = ".sh-stage[data-theme=oled]";
/** From the edge of a closed cover to the edge of an open one. */
const REST = OPEN - COVER.w;
const EASE = ".24s cubic-bezier(.25,.8,.3,1)";

export const LIBRARY_CSS = `
.sh-stage { --lb-ink: 255, 255, 255; --lb-veil: var(--sh-shade); }
${dark} { --lb-veil: ${PLAIN_COLOURS.dark.back}; }
${oled} { --lb-veil: ${PLAIN_COLOURS.oled.back}; }
${light} { --lb-ink: ${PLAIN_COLOURS.light.text}; --lb-veil: ${PLAIN_COLOURS.light.back}; }
${light} :is(.lb-bar, .lb-wall, .lb-foot, .lb-note) { --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; }
/* Only for the launch screen. */
.sh-shade { opacity: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .sh-shade { opacity: 1; }

/* Soft art behind the wall, or a plain colour in a theme. It fades to show the sharp art when a game starts. */
.lb-back { position: absolute; inset: 0; background: rgb(var(--lb-veil)); transition: opacity .3s; }
.lb-back .sh-back { background: none; }
.lb-back canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .15s ease-out both; }
.lb-back::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(var(--sh-shade), .86), rgba(var(--sh-shade), .62) 40%, rgba(var(--sh-shade), .9)); }
.sh-stage[data-theme] .lb-back::after { display: none; }

.lb-bar { position: absolute; top: ${u(22)}; left: ${u(48)}; right: ${u(48)}; height: ${u(44)}; display: flex; align-items: center; gap: ${u(4)}; color: rgb(var(--lb-ink)); font-size: ${u(19)}; transition: opacity .2s; }
.lb-key { padding: 0 ${u(9)}; border-radius: ${u(8)}; font-size: ${u(16)}; line-height: ${u(28)}; font-weight: 600; color: var(--sh-dim); background: rgba(var(--lb-ink), .1); }
.lb-tab { padding: 0 ${u(15)}; border-radius: ${u(20)}; line-height: ${u(40)}; white-space: nowrap; font-weight: 600; color: var(--sh-dim); }
.lb-tab[data-current=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }

.lb-cover { position: absolute; left: 0; top: 0; width: ${u(COVER.w)}; height: ${u(COVER.h)}; border-radius: ${u(12)}; transition: transform ${EASE}, opacity .15s; will-change: transform; }
/* Rows that have gone up, behind the top bar. */
.lb-cover[data-gone=true] { opacity: 0; pointer-events: none; }
.lb-cover .sh-art { box-shadow: 0 ${u(3)} ${u(10)} rgba(0,0,0,.28); color: #fff; }
.lb-cover .sh-art img { object-position: 50% 50%; }
.lb-cover[data-installed=false] .sh-art { opacity: .55; }
.lb-cover[data-selected=true] { z-index: 1; }
/* The selected cover comes forward a little, with a ring around it. */
.lb-card { position: relative; width: 100%; height: 100%; border-radius: inherit; transition: transform ${EASE}; }
.lb-card::before { content: ""; position: absolute; inset: ${u(-5)}; border: ${u(3)} solid var(--sh-focus); border-radius: ${u(16)}; opacity: 0; transition: opacity .12s; }
.lb-cover[data-selected=true] .lb-card { transform: scale(1.05); }
.lb-cover[data-selected=true] .lb-card::before { opacity: 1; }
.lb-cover[data-wide=open] .lb-card { transform: none; }
.lb-cover[data-wide=open] .lb-card::before { opacity: 0; }

/* Wide art, when it is on: a window slides out to the right over the cover while the art in it stays still, so nothing is
   stretched. The art fades in over the first part of the way. Closing is the same backwards. */
.lb-open { position: absolute; left: 0; top: 0; width: ${u(OPEN)}; height: ${u(COVER.h)}; border-radius: inherit; pointer-events: none; }
.lb-open::before { content: ""; position: absolute; inset: ${u(-6)}; border: ${u(3)} solid var(--sh-focus); border-radius: ${u(18)}; animation: sh-in .16s .1s ease-out both; }
.lb-clip, .lb-slide, .lb-still { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
.lb-clip { animation: sh-in .14s ease-out both; }
.lb-slide { animation: lb-out ${EASE} both; }
.lb-still { animation: lb-back ${EASE} both; background: linear-gradient(145deg, rgb(var(--sh-glow)), rgb(var(--sh-shade))); }
.lb-still::after { content: ""; position: absolute; inset: 0; background: linear-gradient(20deg, rgba(0,0,0,.6), transparent 55%); }
.lb-still > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 60% 25%; }
.lb-still .ms-logo { position: absolute; z-index: 1; left: ${u(20)}; right: 40%; bottom: ${u(18)}; height: ${u(80)}; display: flex; align-items: flex-end; color: #fff; }
.lb-still .ms-logo img { max-width: 100%; max-height: 100%; object-fit: contain; object-position: 0 100%; }
.lb-still .ms-logo .sh-title { font-size: ${u(26)}; }
@keyframes lb-out { from { transform: translateX(${u(-REST)}); } }
@keyframes lb-back { from { transform: translateX(${u(REST)}); } }
[data-wide=closing] .lb-open::before { animation: none; opacity: 0; }
[data-wide=closing] .lb-clip { animation: lb-gone .12s .12s ease-in both; }
[data-wide=closing] .lb-slide { animation: lb-shut ${EASE} both; }
[data-wide=closing] .lb-still { animation: lb-shut-back ${EASE} both; }
@keyframes lb-gone { to { opacity: 0; } }
@keyframes lb-shut { to { transform: translateX(${u(-REST)}); } }
@keyframes lb-shut-back { to { transform: translateX(${u(REST)}); } }

/* A collection: three of its covers, with its name under them. */
.lb-group { width: ${u(GROUPS.w)}; }
.lb-group[data-selected=true] .lb-card { transform: scale(1.015); }
.lb-group .lb-card { overflow: visible; background: rgba(var(--lb-ink), .1); color: rgb(var(--lb-ink)); }
.lb-three { display: flex; gap: ${u(4)}; height: ${u(164)}; padding: ${u(8)} ${u(8)} 0; box-sizing: border-box; }
.lb-three .sh-art { flex: 0 0 calc((100% - ${u(8)}) / 3); border-radius: ${u(6)}; box-shadow: none; }
.lb-group :is(b, small) { display: block; padding: 0 ${u(14)}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lb-group b { margin-top: ${u(9)}; font-size: ${u(19)}; line-height: ${u(27)}; }
.lb-group small { font-size: ${u(16)}; line-height: ${u(22)}; color: var(--sh-dim); }

/* What is selected, above Steam's buttons. It covers only the row that shows in part. */
.lb-foot { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(26)} ${u(48)} ${u(74)}; display: flex; align-items: baseline; gap: ${u(24)}; line-height: ${u(30)}; color: rgb(var(--lb-ink)); background: linear-gradient(180deg, rgba(var(--lb-veil), 0), rgba(var(--lb-veil), .94) ${u(26)}); transition: opacity .2s; pointer-events: none; }
.sh-stage[data-footer=false] .lb-foot { padding-bottom: ${u(18)}; }
.lb-name { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: ${u(16)}; white-space: nowrap; animation: sh-in .15s ease-out both; }
.lb-name b { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: ${u(23)}; font-weight: 700; }
.lb-name span, .lb-order { flex: none; font-size: ${u(17)}; color: var(--sh-dim); }
.lb-order { max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: auto; }

.lb-note { position: absolute; top: 42%; left: ${u(200)}; right: ${u(200)}; text-align: center; font-size: ${u(24)}; line-height: ${u(34)}; color: rgb(var(--lb-ink)); }
.sh-stage[data-launching=true] :is(.lb-back, .lb-bar, .lb-wall, .lb-foot) { opacity: 0; pointer-events: none; }
.lb-wall { transition: opacity .2s; }
.xb-launch { position: absolute; left: ${u(48)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
