// The Dock look: one row of large games across the middle, and Steam's places in a dock under it. It has a light, dark
// or OLED theme, over the selected game's art (sharp or blurred) or a plain colour.
// Home.tsx does the work; this is only layout. Sizes are in u() units.
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import { DOCK_ICONS, DOCK_PLAIN, PLAIN_COLOURS } from "./palettes";
import type { TileSpot, TopItem } from "./parts";
import { u } from "./styles";
import { TOP_CSS } from "./xbox";

const TILE = { big: 284, small: 236, gap: 24, left: 80 };
/** Units from one tile to the next. */
export const DOCK_PITCH = TILE.small + TILE.gap;
/** Whole tiles that fit across the screen: one big, the rest small. */
export const DOCK_SHOWN = 4;

/** The row stands still while the selection moves along it, as in the Xbox look. */
export const dockSpot = (index: number, selected: number, first: number): TileSpot => ({
  x: TILE.left + (index - first) * DOCK_PITCH + (index > selected ? TILE.big - TILE.small : 0),
  scale: index === selected ? 1 : TILE.small / TILE.big,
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
const light = ".sh-stage[data-theme=light]";
const dark = ".sh-stage[data-theme=dark]";
const oled = ".sh-stage[data-theme=oled]";
const plain = ".sh-stage[data-background=plain]";
/** Everything but the dark theme over art, which is in the colour set's shade like the other looks. */
const solid = ".sh-stage:is([data-background=plain], [data-theme=light], [data-theme=oled])";
/** From the top of the screen to the bottom. The middle is lighter, to show the art. */
const veil = (colour: string, [top, middle, bottom]: number[]) =>
  `linear-gradient(180deg, rgba(${colour}, ${top}), rgba(${colour}, ${middle}) 24%, rgba(${colour}, ${middle}) 66%, rgba(${colour}, ${bottom}))`;
const wash = (colour: "accent" | "glow", { top, bottom, wash }: (typeof DOCK_PLAIN)["light"]) => `
  radial-gradient(ellipse at 6% 0, rgba(var(--sh-${colour}), ${wash}), transparent 58%),
  radial-gradient(ellipse at 96% 100%, rgba(var(--sh-${colour}), ${wash}), transparent 58%),
  linear-gradient(180deg, rgb(${top}), rgb(${bottom}))`;

export const DOCK_CSS = `
${TOP_CSS}
/* The clock and dock are read from further away than in the other looks. */
.sh-top { top: ${u(28)}; left: ${u(TILE.left)}; right: ${u(TILE.left)}; height: ${u(64)}; }
.xb-side { gap: ${u(18)}; }
.xb-avatar { width: ${u(62)}; height: ${u(62)}; }
.xb-name { font-size: ${u(27)}; font-weight: 600; }
.sh-status { gap: ${u(24)}; font-size: ${u(36)}; font-weight: 600; }
.sh-battery { font-size: ${u(26)}; font-weight: 400; }
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .66), rgba(var(--sh-shade), .24) 28%, rgba(var(--sh-shade), .24) 62%, rgba(var(--sh-shade), .85)); }

/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --dk-base: ${u(74)}; }
.sh-stage[data-footer=false] { --dk-base: ${u(30)}; }
/* The games and the name over them are in the middle of the space between the top bar and the dock. */
.sh-row { --dk-tiles: calc(50cqh - ${u(179)} + var(--dk-base) / 2); }

/* The plain colour is over the art, and fades to show it when a game starts. That screen keeps the usual colours. */
.dk-plain { position: absolute; inset: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .dk-plain { opacity: 0; }
${dark} .dk-plain { background: ${wash("glow", DOCK_PLAIN.dark)}; }
${oled} .dk-plain { background: #000; }
/* Over the sharp art: the blurred art, if chosen, and a veil in the theme's colour. The dark theme leaves sharp art to .sh-shade. */
.dk-over { position: absolute; inset: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .dk-over { opacity: 0; }
.dk-over canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.dk-over::after { content: ""; position: absolute; inset: 0; background: ${veil("var(--sh-shade)", [0.7, 0.42, 0.7])}; }
${dark}[data-background=sharp] .dk-over::after { display: none; }
${oled} .dk-over::after { background: ${veil("0, 0, 0", [0.84, 0.6, 0.86])}; }
${light} .dk-over::after { background: ${veil("244, 245, 248", [0.84, 0.68, 0.8])}; }
${solid} ${themed} { --sh-dim: rgb(${PLAIN_COLOURS.dark.dim}); }
${light} .dk-plain { background: ${wash("accent", DOCK_PLAIN.light)}; }
/* Accents are pale, to stand out on art. The same set's glow is its dark colour. */
${light} ${themed} { --sh-text: rgb(${PLAIN_COLOURS.light.text}); --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; color: var(--sh-text); }
${plain} ${themed}, ${plain} ${themed} *, ${light} ${themed}, ${light} ${themed} * { text-shadow: none; }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--dk-tiles); width: ${u(TILE.big)}; height: ${u(TILE.big)}; border-radius: ${u(24)}; transform-origin: 0 100%; }
.sh-tile::before { inset: ${u(-8)}; border-width: ${u(4)}; border-radius: ${u(32)}; }
.sh-art { position: relative; box-shadow: 0 ${u(6)} ${u(18)} rgba(0,0,0,.35); }
${light} .sh-art { background: #fff; box-shadow: 0 ${u(5)} ${u(16)} rgba(28,34,52,.22); }
/* The selected game is in a solid frame. On a plain background its name is in the same colour. */
${solid} .sh-tile::before { border-width: ${u(5)}; background: #000; }
${light} .sh-tile::before { background: #fff; box-shadow: 0 ${u(10)} ${u(30)} rgba(28,34,52,.24); }
${plain} .dk-name { color: var(--sh-focus); }
.sh-art > span { font-size: ${u(24)}; }
.sh-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(44)} ${u(18)} ${u(15)}; background: linear-gradient(transparent, rgba(0,0,0,.72) 42%, rgba(0,0,0,.88)); color: #fff; font-size: ${u(17)}; line-height: ${u(24)}; animation: sh-in .2s ease-out both; }
.sh-caption strong { font-size: ${u(26)}; }
.sh-caption .sh-bar { margin: ${u(6)} 0 ${u(8)}; background: rgba(255,255,255,.28); }
.sh-caption .sh-bar i { background: #fff; }
.dk-verb { display: flex; align-items: center; gap: ${u(6)}; }
.dk-verb svg { flex: none; width: ${u(20)}; height: ${u(20)}; }
.dk-name { position: absolute; bottom: calc(var(--dk-tiles) + ${u(TILE.big + 16)}); font-size: ${u(28)}; line-height: ${u(36)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(6)} #000; animation: sh-in .15s ease-out both; }

.dk-dock { position: absolute; bottom: var(--dk-base); left: 50%; transform: translateX(-50%); display: flex; gap: ${u(20)}; padding: ${u(7)} ${u(14)}; border-radius: ${u(39)}; background: rgba(var(--sh-shade), .62); }
${dark}[data-background=plain] .dk-dock { background: rgba(255,255,255,.08); box-shadow: inset 0 0 0 ${u(1)} rgba(255,255,255,.09); }
${oled} .dk-dock { background: #000; box-shadow: inset 0 0 0 ${u(1.5)} rgba(255,255,255,.2); }
${light} .dk-dock { background: #fff; box-shadow: 0 ${u(4)} ${u(18)} rgba(28,34,52,.16); }
.dk-icon { position: relative; width: ${u(64)}; height: ${u(64)}; border-radius: 50%; display: grid; place-items: center; }
.dk-icon svg { width: ${u(36)}; height: ${u(36)}; }
.dk-icon span { position: absolute; bottom: ${u(78)}; left: 50%; transform: translateX(-50%); font-size: ${u(22)}; line-height: ${u(28)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; opacity: 0; }
${DOCK_ICONS.map(([onLight, onDark], i) => `${solid} .dk-icon:nth-child(${i + 1}) { color: ${onDark}; } ${light} .dk-icon:nth-child(${i + 1}) { color: ${onLight}; }`).join("\n")}
.sh-stage .dk-dock .dk-icon[data-focus=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
.dk-icon[data-focus=true] span { color: var(--sh-text); opacity: 1; }

.dk-note { position: absolute; left: ${u(80)}; top: ${u(112)}; font-size: ${u(20)}; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-launch { position: absolute; left: ${u(80)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
