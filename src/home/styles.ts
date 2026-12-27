// One stylesheet for the home. Sizes are in units of 1/1280 of the screen width (--u), so the same
// layout fits the Deck and a docked TV. Colours come from palettes.ts. Movement uses transform and opacity only, which the GPU can animate cheaply.

import { MOVING_CSS } from "./moving";

export const TILE = { big: 128, small: 92, gap: 14, left: 72 };
export const u = (n: number) => `calc(var(--u) * ${n})`;

export const CSS = `
.sh-root {
  --sh-text: #fff;
  --sh-dim: #cdd4e0;
  --sh-focus: rgb(var(--sh-accent));
  --sh-on-focus: rgb(var(--sh-on-accent));
  --sh-font: "Motiva Sans", "Segoe UI", Arial, sans-serif;

  position: fixed; inset: 0; z-index: 1; overflow: hidden;
  container-type: size; background: rgb(var(--sh-shade)); user-select: none; touch-action: none;
}
.sh-root img { -webkit-user-drag: none; }
.sh-root *, .sh-root *::before { box-sizing: border-box; }
.sh-stage { --u: calc(100cqw / 1280); position: absolute; inset: 0; color: var(--sh-text); font-family: var(--sh-font); font-size: ${u(16)}; }

.sh-back, .sh-back img, .sh-blank, .sh-shade { position: absolute; inset: 0; width: 100%; height: 100%; }
.sh-back, .sh-blank { background: radial-gradient(ellipse at 72% 24%, rgb(var(--sh-glow)), rgb(var(--sh-shade)) 68%); }
.sh-back img { object-fit: cover; object-position: 50% 20%; }
/* Sharp art under blurred art is ready for when a game starts, and costs nothing until then. */
.sh-stage[data-covered=true][data-launching=false] > .sh-back { visibility: hidden; }
.sh-back img, .sh-blank { animation: sh-in .25s ease-out both; }
.sh-shade { background:
  linear-gradient(90deg, rgba(var(--sh-shade), .8), rgba(var(--sh-shade), .28) 56%, rgba(var(--sh-shade), .08)),
  linear-gradient(180deg, rgba(var(--sh-shade), .62), transparent 34%, transparent 55%, rgba(var(--sh-shade), .85)); }
@keyframes sh-in { from { opacity: 0; } }

.sh-top { position: absolute; top: ${u(24)}; left: ${u(60)}; right: ${u(40)}; height: ${u(44)}; display: flex; align-items: center; gap: ${u(12)}; }
.sh-tab { padding: ${u(5)} ${u(14)}; border-radius: ${u(20)}; font-size: ${u(22)}; opacity: .62; }
.sh-tab[data-current=true] { opacity: 1; font-weight: 600; }
.sh-tab[data-focus=true] { opacity: 1; box-shadow: 0 0 0 ${u(2)} var(--sh-focus); }
.sh-tab svg { width: ${u(24)}; height: ${u(24)}; }
.sh-shortcut { display: flex; align-items: center; gap: ${u(8)}; }
.sh-space { flex: 1; }
.sh-icon { width: ${u(42)}; height: ${u(42)}; border-radius: 50%; display: grid; place-items: center; }
.sh-icon svg { width: ${u(24)}; height: ${u(24)}; }
.sh-icon[data-focus=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
/* Only the buttons that change the look have one, to say what it is now. */
.sh-icon { position: relative; }
.sh-icon span { position: absolute; top: ${u(48)}; left: 50%; transform: translateX(-50%); font-size: ${u(17)}; line-height: ${u(22)}; white-space: nowrap; color: var(--sh-text); text-shadow: 0 ${u(1)} ${u(4)} #000; opacity: 0; }
.sh-icon[data-focus=true] span { opacity: 1; }
.sh-status { display: flex; align-items: center; gap: ${u(18)}; margin-left: ${u(10)}; font-size: ${u(20)}; font-variant-numeric: tabular-nums; }
.sh-battery { font-size: ${u(18)}; color: var(--sh-dim); }

.sh-row { transition: opacity .2s; }
.sh-row[data-away=true] { opacity: .5; }
/* A row that moves as one: each thing that animates costs time on every frame, so tiles that only move along with the row do not animate themselves. In step with the tiles, which take the same time. Neither will-change nor translate3d on the row: at rest it would then keep a layer of its own, which puts what is drawn over it between pixels, and softens it. */
.sh-slide { position: absolute; inset: 0; pointer-events: none; transition: transform .2s cubic-bezier(.2,.7,.3,1), opacity .2s; }
.sh-slide > * { pointer-events: auto; }
.sh-tile { position: absolute; top: ${u(92)}; left: 0; width: ${u(TILE.big)}; height: ${u(TILE.big)}; border-radius: ${u(22)};
  transform-origin: 0 0; transition: transform .2s cubic-bezier(.2,.7,.3,1); will-change: transform; }
.sh-tile::before { content: ""; position: absolute; inset: ${u(-6)}; border: ${u(3)} solid var(--sh-focus); border-radius: ${u(28)}; opacity: 0; transition: opacity .15s; }
.sh-tile[data-focus=true]::before { opacity: 1; }
.sh-art { width: 100%; height: 100%; border-radius: inherit; overflow: hidden; background: linear-gradient(145deg, rgb(var(--sh-glow)), rgb(var(--sh-shade))); display: grid; place-items: center; }
.sh-art img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; }
.sh-art svg { width: 42%; height: 42%; }
.sh-art span { padding: ${u(10)}; font-size: ${u(16)}; line-height: 1.15; text-align: center; overflow: hidden; overflow-wrap: anywhere; }
/* Dark in every look and theme, because it is over art. */
.sh-badge { position: absolute; top: 0; left: 0; z-index: 1; padding: 0 ${u(9)}; border-radius: ${u(13)}; background: rgba(0,0,0,.8); color: #fff; font-size: ${u(15)}; line-height: ${u(26)}; font-weight: 600;
  white-space: nowrap; font-variant-numeric: tabular-nums; transform-origin: 0 0; transition: transform .2s cubic-bezier(.2,.7,.3,1); }
.sh-label { position: absolute; top: ${u(92 + TILE.small + 7)}; left: ${u(TILE.left + TILE.big + 18)}; max-width: ${u(620)}; font-size: ${u(21)}; line-height: ${u(28)};
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8); }

.sh-hub { position: absolute; left: ${u(TILE.left)}; right: ${u(60)}; bottom: ${u(80)}; }
.sh-stage[data-footer=false] .sh-hub { bottom: ${u(48)}; }
.sh-logo { height: ${u(150)}; width: ${u(470)}; display: flex; align-items: flex-end; }
/* No fade of its own: that would draw the shadow again on every frame. */
.sh-logo img { max-width: 100%; max-height: 100%; object-fit: contain; object-position: 0 100%; filter: drop-shadow(0 ${u(3)} ${u(10)} rgba(0,0,0,.65)); }
.sh-title { font-size: ${u(42)}; line-height: 1.12; font-weight: 600; text-shadow: 0 ${u(2)} ${u(10)} rgba(0,0,0,.8); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sh-meta { margin-top: ${u(14)}; height: ${u(24)}; line-height: ${u(24)}; font-size: ${u(18)}; color: var(--sh-dim); text-shadow: 0 ${u(1)} ${u(4)} #000; }
.sh-actions { display: flex; gap: ${u(14)}; margin-top: ${u(12)}; }
.sh-button { min-width: ${u(188)}; height: ${u(52)}; padding: 0 ${u(30)}; border-radius: ${u(26)}; display: grid; place-items: center; font-size: ${u(20)}; font-weight: 600;
  background: rgba(255,255,255,.2); transition: transform .15s; }
.sh-button svg { width: ${u(26)}; height: ${u(26)}; }
.sh-button[data-round=true] { min-width: 0; width: ${u(52)}; padding: 0; }
.sh-button[data-focus=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); transform: scale(1.05); box-shadow: 0 0 0 ${u(4)} rgba(var(--sh-accent), .38); }
.sh-cards { display: flex; gap: ${u(16)}; height: ${u(132)}; margin-top: ${u(22)}; }
.sh-card { width: ${u(290)}; padding: ${u(16)} ${u(18)}; border-radius: ${u(14)}; background: rgba(var(--sh-panel), .88); color: rgb(var(--sh-panel-text)); transition: transform .15s; }
.sh-card[data-focus=true] { box-shadow: 0 0 0 ${u(3)} rgb(var(--sh-shade)), 0 0 0 ${u(6)} var(--sh-focus); transform: scale(1.03); }
.sh-card small { display: block; font-size: ${u(17)}; line-height: ${u(21)}; color: rgb(var(--sh-panel-dim)); }
.sh-card strong { display: block; margin: ${u(5)} 0 ${u(4)}; font-size: ${u(25)}; line-height: ${u(30)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sh-bar { height: ${u(4)}; margin-top: ${u(9)}; border-radius: ${u(2)}; background: rgba(var(--sh-panel-text), .2); overflow: hidden; }
.sh-bar i { display: block; height: 100%; background: rgb(var(--sh-panel-text)); transform-origin: 0 0; }

.sh-facts { display: flex; gap: ${u(44)}; font-size: ${u(22)}; line-height: ${u(28)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.sh-facts small { display: block; font-size: ${u(17)}; line-height: ${u(22)}; color: var(--sh-dim); }
.sh-facts svg { width: ${u(22)}; height: ${u(22)}; margin-right: ${u(7)}; vertical-align: ${u(-4)}; color: var(--sh-focus); }

/* Starting a game: everything fades but the art, which zooms slowly, and the name, with "Starting…" under it. */
.sh-back { transition: transform .3s ease-out; }
.sh-stage[data-launching=true] .sh-back { transform: scale(1.08); transition: transform 5s cubic-bezier(.2,.6,.3,1); }
.sh-top, .sh-actions, .sh-cards, .sh-facts, .xb-details, .cn-kicker, .cn-play, .cn-progress, .dk-dock { transition: opacity .2s; }
.sh-stage[data-launching=true] :is(.sh-top, .sh-row, .sh-actions, .sh-cards, .sh-facts, .xb-details, .cn-kicker, .cn-play, .cn-progress, .dk-dock) { opacity: 0; pointer-events: none; }
.sh-stage[data-launching=true] .sh-row .sh-tile { pointer-events: none; }
/* Three dots that swell in turn. Without motion they are plain dots. */
.sh-dots { display: inline-flex; gap: ${u(5)}; margin-left: ${u(8)}; }
.sh-dots i { width: ${u(6)}; height: ${u(6)}; border-radius: 50%; background: currentColor; animation: sh-dot 1.4s ease-in-out infinite; }
.sh-dots i:nth-child(2) { animation-delay: .2s; }
.sh-dots i:nth-child(3) { animation-delay: .4s; }
@keyframes sh-dot { 0%, 70%, 100% { opacity: .4; transform: none; } 35% { opacity: 1; transform: translateY(-60%); } }

${MOVING_CSS}
@media (prefers-reduced-motion: reduce) {
  .sh-root *, .sh-root *::before { transition: none !important; animation: none !important; }
  .sh-stage[data-launching=true] .sh-back { transform: none; }
}
`;
