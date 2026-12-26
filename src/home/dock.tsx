// The Dock look: one row of games, and Steam's places in a dock under it. The background is the selected game's art, or
// plain dark or light. Plain has nothing to look at behind the games, so they are larger and in the middle.
// Home.tsx does the work; this is only layout. Sizes are in u() units.
import type { Settings } from "../settings";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import { PLAIN_COLOURS } from "./palettes";
import type { TileSpot, TopItem } from "./parts";
import { u } from "./styles";
import { TOP_CSS } from "./xbox";

const ART = { big: 212, small: 170, gap: 36, left: 113, shown: 5 };
const PLAIN = { big: 284, small: 236, gap: 24, left: 80, shown: 4 };

export type DockRow = typeof ART;
export const dockRow = (background: Settings["dockBackground"]): DockRow => (background === "art" ? ART : PLAIN);
/** Units from one tile to the next. */
export const dockPitch = (row: DockRow) => row.small + row.gap;

/** The row stands still while the selection moves along it, as in the Xbox look. */
export const dockSpot = (index: number, selected: number, first: number, row: DockRow): TileSpot => ({
  x: row.left + (index - first) * dockPitch(row) + (index > selected ? row.big - row.small : 0),
  scale: index === selected ? 1 : row.small / row.big,
});

/** Over the bottom of the selected tile. */
export function DockCaption({ game, verb }: { game: Game; verb: string }) {
  const earned = achievementsOf(game);
  const progress = earned && earned.unlocked / earned.total;
  return (
    <>
      {progress !== undefined
        ? <><div><strong>{Math.floor(progress * 100)}%</strong> achievements</div><div className="sh-bar"><i style={{ transform: `scaleX(${progress})` }} /></div></>
        : game.playtime > 0 && <div>{format.playtime(game.playtime)} played</div>}
      <div className="dk-verb"><Icon name="play" />{verb}</div>
    </>
  );
}

/** Above the selected tile, and never past the edge of the screen. */
export const DockName = ({ name, x }: { name: string; x: number }) => (
  <div className="dk-name" style={{ left: u(x), maxWidth: u(1280 - x - 50) }}>{name}</div>
);

export function Dock({ items, focused }: { items: TopItem[]; focused: number }) {
  return (
    <div className="dk-dock">
      {items.map(({ icon, label, open }, i) => (
        <div key={icon} className="dk-icon" role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          <Icon name={icon} />
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

const themed = ":is(.sh-top, .sh-row, .dk-dock, .dk-note)";
const plain = ".sh-stage:is([data-background=dark], [data-background=light])";
const light = ".sh-stage[data-background=light]";

export const DOCK_CSS = `
${TOP_CSS}
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .6), transparent 22%, transparent 42%, rgba(var(--sh-shade), .85)); }

/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --dk-base: ${u(74)}; --dk-tiles: calc(var(--dk-base) + ${u(100)}); --dk-big: ${u(ART.big)}; }
.sh-stage[data-footer=false] { --dk-base: ${u(28)}; }
/* In the middle of the space between the clock and the dock. */
${plain} { --dk-tiles: calc(50cqh - ${u(182)} + var(--dk-base) / 2); --dk-big: ${u(PLAIN.big)}; }

/* The plain colour is over the art, and fades to show it when a game starts. That screen keeps the usual colours. */
.dk-plain { position: absolute; inset: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .dk-plain { opacity: 0; }
.sh-stage[data-background=dark] .dk-plain { background: rgb(${PLAIN_COLOURS.dark.back}); }
.sh-stage[data-background=dark] ${themed} { --sh-dim: rgb(${PLAIN_COLOURS.dark.dim}); }
${light} .dk-plain { background: rgb(${PLAIN_COLOURS.light.back}); }
/* Accents are pale, to stand out on art. The same set's glow is its dark colour. */
${light} ${themed} { --sh-text: rgb(${PLAIN_COLOURS.light.text}); --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; color: var(--sh-text); }
${plain} ${themed}, ${plain} ${themed} * { text-shadow: none; }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--dk-tiles); width: var(--dk-big); height: var(--dk-big); border-radius: ${u(24)}; transform-origin: 0 100%; }
.sh-tile::before { inset: ${u(-8)}; border-width: ${u(4)}; border-radius: ${u(32)}; }
.sh-art { position: relative; box-shadow: 0 ${u(6)} ${u(18)} rgba(0,0,0,.35); }
${light} .sh-art { background: #fff; box-shadow: 0 ${u(4)} ${u(14)} rgba(0,0,0,.18); }
.sh-art > span { font-size: ${u(24)}; }
.sh-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(44)} ${u(18)} ${u(15)}; background: linear-gradient(transparent, rgba(0,0,0,.72) 42%, rgba(0,0,0,.88)); color: #fff; font-size: ${u(17)}; line-height: ${u(24)}; animation: sh-in .2s ease-out both; }
.sh-caption strong { font-size: ${u(26)}; }
.sh-caption .sh-bar { margin: ${u(6)} 0 ${u(8)}; background: rgba(255,255,255,.28); }
.sh-caption .sh-bar i { background: #fff; }
.dk-verb { display: flex; align-items: center; gap: ${u(6)}; }
.dk-verb svg { flex: none; width: ${u(20)}; height: ${u(20)}; }
.dk-name { position: absolute; bottom: calc(var(--dk-tiles) + var(--dk-big) + ${u(18)}); font-size: ${u(24)}; line-height: ${u(32)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(6)} #000; animation: sh-in .15s ease-out both; }

.dk-dock { position: absolute; bottom: var(--dk-base); left: 50%; transform: translateX(-50%); display: flex; gap: ${u(14)}; padding: ${u(5)} ${u(12)}; border-radius: ${u(28)}; background: rgba(var(--sh-shade), .62); }
.sh-stage[data-background=dark] .dk-dock { background: rgba(255,255,255,.08); }
${light} .dk-dock { background: #fff; box-shadow: 0 ${u(2)} ${u(10)} rgba(0,0,0,.12); }
.dk-icon { position: relative; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; }
.dk-icon svg { width: ${u(26)}; height: ${u(26)}; }
.dk-icon span { position: absolute; bottom: ${u(58)}; left: 50%; transform: translateX(-50%); font-size: ${u(18)}; line-height: ${u(24)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; opacity: 0; }
.dk-icon[data-focus=true] { background: var(--sh-focus); color: var(--sh-on-focus); }
.dk-icon[data-focus=true] span { color: var(--sh-text); opacity: 1; }

.dk-note { position: absolute; left: ${u(80)}; top: ${u(112)}; font-size: ${u(20)}; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-launch { position: absolute; left: ${u(80)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
