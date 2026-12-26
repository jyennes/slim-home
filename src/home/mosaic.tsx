// The Mosaic look: pages of framed tiles in different sizes on light paper, the name in a pill at the top, and Steam's
// places in a dock. Inspired by the menus of handheld consoles. Where tiles go is in grid.ts, and Home.tsx does the work;
// this is only layout. Sizes are in u() units.
import type { ReactNode } from "react";
import { achievementsOf, type Game } from "../steam/library";
import type { Profile } from "../steam/profile";
import * as format from "./format";
import { PAGE_COLUMNS, PAGE_ROWS, pageCount, pageOf, pageStart, slotOf } from "./grid";
import { Icon } from "./icons";
import { PLAIN_COLOURS } from "./palettes";
import type { TileSpot } from "./parts";
import { u } from "./styles";

const CELL = 144, GAP = 14, PITCH = CELL + GAP;
const HEIGHT = PAGE_ROWS * PITCH - GAP;
const LEFT = (1280 - PAGE_COLUMNS * PITCH + GAP) / 2;
const DOCK = 60;
/** How far a finger goes to turn a page. */
export const MOSAIC_PITCH = 460;

/** The selected tile's page is in the middle, and the edges of the pages beside it show. */
export function mosaicSpot(index: number, selected: number, focused = false): TileSpot {
  const { x, y, w, h } = slotOf(index);
  const width = w * PITCH - GAP;
  return {
    x: LEFT + (x - pageOf(selected) * PAGE_COLUMNS) * PITCH,
    y: y * PITCH,
    w: width,
    h: h * PITCH - GAP,
    // Every size grows by the same amount.
    scale: focused ? 1 + 10 / width : 1,
    art: w > 2 ? "hero" : w > h ? "wide" : "cover",
  };
}

/** This page and the ones beside it. */
export const mosaicRange = (selected: number): [number, number] => [pageStart(pageOf(selected) - 1), pageStart(pageOf(selected) + 2) - 1];

/** The empty places on a last page that is not full. */
export function Wells({ selected, count }: { selected: number; count: number }) {
  const pages = pageCount(count);
  if (pages - 1 > pageOf(selected) + 1) return null;
  return Array.from({ length: pageStart(pages) - count }, (_, i) => {
    const { x, y, w, h } = mosaicSpot(count + i, selected);
    return <div key={count + i} className="ms-well" style={{ width: u(w!), height: u(h!), transform: `translate3d(${u(x)}, ${u(y!)}, 0)` }} />;
  });
}

export function MosaicTop({ profile, title, note, children }: { profile?: Profile; title: string; note: string; children: ReactNode }) {
  return (
    <div className="sh-top">
      <div className="ms-side">
        {profile && <div className="ms-chip ms-profile">{profile.avatar && <img src={profile.avatar} alt="" />}<span>{profile.name}</span></div>}
      </div>
      <div className="ms-title" data-note={!!note}><span key={note || title}>{note || title}</span></div>
      <div className="ms-side" data-end="true"><div className="ms-chip">{children}</div></div>
    </div>
  );
}

/** Beside the dock: the selected game's facts, and which page this is. */
export function MosaicFoot({ game, selected, count, onPage }: { game?: Game; selected: number; count: number; onPage: (by: 1 | -1) => void }) {
  const earned = game && achievementsOf(game);
  const page = pageOf(selected), pages = pageCount(count);
  return (
    <div className="ms-foot">
      <div className="ms-side">
        {game && (game.playtime > 0 || earned) && <div className="ms-chip ms-facts">
          {game.playtime > 0 && <span>{format.playtime(game.playtime)}</span>}
          {earned && <span><Icon name="trophy" />{Math.floor((earned.unlocked / earned.total) * 100)}%</span>}
        </div>}
      </div>
      <div className="ms-side" data-end="true">
        {pages > 1 && <div className="ms-chip ms-pages">
          <b role="button" aria-label="Previous page" onClick={() => onPage(-1)}>L1</b>
          {pages <= 6 ? Array.from({ length: pages }, (_, i) => <i key={i} data-on={i === page} />) : <span>{page + 1} / {pages}</span>}
          <b role="button" aria-label="Next page" onClick={() => onPage(1)}>R1</b>
        </div>}
      </div>
    </div>
  );
}

const light = ".sh-stage[data-background=light]";
/** Everything but the launch screen, which is always white on art. */
const parts = ":is(.sh-top, .sh-row, .dk-dock, .ms-foot)";
/** A colour for each place in the dock, for light and then dark backgrounds. */
const DOCK_COLOURS = [["#1779ba", "#7cc8ff"], ["#c2410c", "#ffab7a"], ["#0f7f6e", "#6fe0cd"], ["#7c3fc4", "#cba6ff"], ["#2f7d32", "#8fdc92"], ["#a66300", "#ffd166"], ["#5b6478", "#c3cbdc"], ["#c62850", "#ff9db4"]];

export const MOSAIC_CSS = `
.sh-stage { --ms-base: ${u(74)}; --ms-plate: rgb(58, 60, 68); --ms-frame: rgb(74, 76, 86); --ms-ring: rgb(var(--sh-accent)); --ms-ink: 255, 255, 255; }
.sh-stage[data-footer=false] { --ms-base: ${u(28)}; }
${light} { --ms-plate: #fff; --ms-frame: #fff; --ms-ink: ${PLAIN_COLOURS.light.text}; --ms-ring: linear-gradient(135deg, rgba(var(--sh-glow), .62), rgb(var(--sh-glow))) rgb(var(--sh-accent)); }
${parts} { color: rgb(var(--ms-ink)); --sh-dim: rgb(${PLAIN_COLOURS.dark.dim}); }
${light} ${parts} { --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); }
.sh-shade { background: rgba(var(--sh-shade), .5); }

/* Dotted paper, tinted by the colour set. It fades to show the art when a game starts. */
.dk-plain { position: absolute; inset: 0; transition: opacity .3s; background:
  radial-gradient(circle, rgba(var(--ms-ink), .09) ${u(1.2)}, transparent ${u(1.6)}) 0 0 / ${u(10)} ${u(10)},
  radial-gradient(ellipse at 8% 0, rgba(var(--sh-accent), .1), transparent 55%),
  radial-gradient(ellipse at 96% 100%, rgba(var(--sh-glow), .4), transparent 60%), rgb(${PLAIN_COLOURS.dark.back}); }
${light} .dk-plain { background:
  radial-gradient(circle, rgba(var(--ms-ink), .1) ${u(1.2)}, transparent ${u(1.6)}) 0 0 / ${u(10)} ${u(10)},
  radial-gradient(ellipse at 8% 0, rgba(var(--sh-accent), .34), transparent 55%),
  radial-gradient(ellipse at 96% 100%, rgba(var(--sh-accent), .42), transparent 60%), rgb(244, 245, 248); }
.sh-stage[data-launching=true] .dk-plain { opacity: 0; }

.sh-top { top: ${u(24)}; left: ${u(LEFT)}; right: ${u(LEFT)}; height: ${u(52)}; gap: ${u(16)}; }
.ms-side { flex: 1 1 0; min-width: 0; display: flex; }
.ms-side[data-end=true] { justify-content: flex-end; }
.ms-chip { min-width: 0; height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; padding: 0 ${u(18)}; border-radius: ${u(23)}; background: var(--ms-plate); box-shadow: 0 ${u(2)} ${u(8)} rgba(0,0,0,.12); font-size: ${u(20)}; font-weight: 600; white-space: nowrap; }
.ms-profile { padding-left: ${u(5)}; }
.ms-profile img { flex: none; width: ${u(36)}; height: ${u(36)}; border-radius: 50%; object-fit: cover; }
.ms-profile span { overflow: hidden; text-overflow: ellipsis; }
.ms-chip .sh-status { margin: 0; gap: ${u(14)}; }
.ms-title { flex: none; min-width: ${u(380)}; max-width: ${u(580)}; height: ${u(52)}; padding: 0 ${u(32)}; border-radius: ${u(26)}; display: grid; place-items: center; background: linear-gradient(rgba(var(--sh-accent), .08), rgba(var(--sh-accent), .3)) var(--ms-plate); box-shadow: 0 ${u(2)} ${u(8)} rgba(0,0,0,.14); font-size: ${u(25)}; font-weight: 700; }
.ms-title span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: ${u(34)}; animation: sh-in .15s ease-out both; }
.ms-title[data-note=true] { padding: 0 ${u(24)}; font-size: ${u(17)}; }
.ms-title[data-note=true] span { white-space: normal; text-align: center; line-height: ${u(21)}; }

/* In the middle of the space between the top bar and the dock. */
.sh-row { position: absolute; left: 0; top: calc(50cqh - var(--ms-base) / 2 + ${u((84 - DOCK - HEIGHT) / 2)}); }
.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: 0; border-radius: ${u(20)}; transform-origin: 50% 50%; transition-duration: .28s; }
.sh-tile[data-focus=true] { z-index: 1; }
/* The ring is behind the art, so only its edge shows. */
.sh-tile::before { inset: ${u(-5)}; z-index: -1; border: 0; border-radius: ${u(25)}; background: var(--ms-ring); }
.sh-art { position: relative; border: ${u(4)} solid var(--ms-frame); background: var(--ms-frame); box-shadow: 0 ${u(3)} ${u(9)} rgba(0,0,0,.2); }
.sh-art img { border-radius: ${u(15)}; }
.sh-art svg { width: ${u(68)}; height: ${u(68)}; color: ${DOCK_COLOURS[0][1]}; }
${light} .sh-art svg { color: ${DOCK_COLOURS[0][0]}; }
.sh-art > span { font-weight: 600; }
/* Hero art has no name on it, so the logo goes over it. */
.ms-logo { position: absolute; left: ${u(18)}; right: 30%; bottom: ${u(16)}; height: ${u(92)}; display: flex; align-items: flex-end; color: #fff; }
.sh-art .ms-logo img { width: auto; height: auto; max-width: 100%; max-height: 100%; border-radius: 0; object-fit: contain; object-position: 0 100%; filter: drop-shadow(0 ${u(2)} ${u(6)} rgba(0,0,0,.7)); }
.ms-logo .sh-title { font-size: ${u(30)}; }
.ms-well { position: absolute; left: 0; top: 0; border-radius: ${u(20)}; border: ${u(2)} solid rgba(var(--ms-ink), .09); background: rgba(var(--ms-ink), .035); transition: transform .28s cubic-bezier(.2,.7,.3,1); }

.dk-dock { position: absolute; bottom: var(--ms-base); left: 50%; transform: translateX(-50%); height: ${u(DOCK)}; display: flex; align-items: center; gap: ${u(12)}; }
.dk-icon { width: ${u(54)}; height: ${u(54)}; border-radius: ${u(17)}; display: grid; place-items: center; background: var(--ms-plate); box-shadow: 0 ${u(2)} ${u(7)} rgba(0,0,0,.13); transition: transform .15s; }
.dk-icon svg { width: ${u(30)}; height: ${u(30)}; }
/* The pill at the top says it instead. */
.dk-icon span { display: none; }
${DOCK_COLOURS.map(([onLight, onDark], i) => `.dk-icon:nth-child(${i + 1}) { color: ${onDark}; } ${light} .dk-icon:nth-child(${i + 1}) { color: ${onLight}; }`).join("\n")}
.sh-stage .dk-dock .dk-icon[data-focus=true] { background: var(--sh-focus); color: var(--sh-on-focus); transform: scale(1.12); }

.ms-foot { position: absolute; left: ${u(LEFT)}; right: ${u(LEFT)}; bottom: calc(var(--ms-base) + ${u(7)}); display: flex; gap: ${u(540)}; transition: opacity .2s; }
.sh-stage[data-launching=true] .ms-foot { opacity: 0; pointer-events: none; }
.ms-facts span { display: flex; align-items: center; gap: ${u(5)}; }
.ms-facts svg { width: ${u(22)}; height: ${u(22)}; color: var(--sh-focus); }
.ms-pages { padding: 0 ${u(8)}; gap: ${u(9)}; font-variant-numeric: tabular-nums; }
.ms-pages b { padding: 0 ${u(9)}; border-radius: ${u(8)}; font-size: ${u(16)}; line-height: ${u(28)}; color: var(--sh-dim); background: rgba(var(--ms-ink), .09); }
.ms-pages i { width: ${u(9)}; height: ${u(9)}; border-radius: 50%; background: rgba(var(--ms-ink), .25); }
.ms-pages i[data-on=true] { background: var(--sh-focus); }

.xb-launch { position: absolute; left: ${u(80)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
