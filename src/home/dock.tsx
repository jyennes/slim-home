// The Dock look: one row of large games across the middle, and Steam's places in a dock under it. It has a light, dark
// or OLED theme, over the selected game's art (sharp, blurred, or only its edges soft) or a plain colour. The Switch 2
// style has the row higher, with every game large, and a ring in place of a larger tile.
// Home.tsx does the work; this is only layout. Sizes are in u() units.
import type { Battery } from "../steam/hooks";
import { achievementsOf, type Game } from "../steam/library";
import type { Network } from "../steam/network";
import * as format from "./format";
import { Icon } from "./icons";
import { DOCK_ICONS, DOCK_PLAIN, PLAIN_COLOURS } from "./palettes";
import { Ring, type TileSpot, type TopItem } from "./parts";
import { u } from "./styles";
import { TOP_CSS } from "./xbox";

const TILE = { big: 284, small: 236, gap: 24, left: 80 };
/** In the Switch 2 style, where they are all one size, with the dock close `under` them. */
const EVEN = { size: 264, gap: 18, under: 64 };
/** The height of the dock, and from the top of the screen to a row right under the clock, with the name between them. */
const DOCK = 78, HIGHEST = 145;
/** Units from one tile to the next. */
export const dockPitch = (even: boolean) => (even ? EVEN.size + EVEN.gap : TILE.small + TILE.gap);
/** Whole tiles that fit across the screen, in both styles: one big and the rest small, or all the same. */
export const DOCK_SHOWN = 4;

/** The row stands still while the selection moves along it, as in the Xbox look. */
export const dockSpot = (index: number, selected: number, first: number, even: boolean): TileSpot => ({
  x: TILE.left + (index - first) * dockPitch(even) + (!even && index > selected ? TILE.big - TILE.small : 0),
  scale: even || index === selected ? 1 : TILE.small / TILE.big,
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

/** Three waves and a dot, and those that the signal does not reach are faint. */
const WAVES = ["M8.4 14.2a5.2 5.2 0 0 1 7.2 0", "M5.2 10.8a9.8 9.8 0 0 1 13.6 0", "M2 7.4a14.4 14.4 0 0 1 20 0"];
const NetworkIcon = ({ network }: { network: Network }) => (
  <svg className="dk-net" viewBox="0 0 24 21" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={network === "wired" ? "Wired" : network === "off" ? "Not connected" : `Wi-Fi, ${network} of 3 bars`}>
    {network === "wired" ? <path d="M12 3v5M5 18v-3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M12 8v5M9 3h6M3.5 18h3M17.5 18h3" /> : <>
      {WAVES.map((wave, i) => <path key={wave} d={wave} opacity={network === "off" || i >= network ? 0.32 : 1} />)}
      <circle cx="12" cy="17.6" r="1.5" fill="currentColor" stroke="none" opacity={network === "off" ? 0.32 : 1} />
      {network === "off" && <path d="m4 2.5 16 16" />}
    </>}
  </svg>
);

/** The time, the network and the battery, in that order. */
export const DockStatus = ({ clock, network, battery }: { clock: string; network?: Network; battery?: Battery }) => (
  <div className="sh-status">
    <span>{clock}</span>
    {network && <NetworkIcon network={network} />}
    {battery && <span className="dk-battery">
      <svg viewBox="0 0 40 20" fill="currentColor" aria-hidden="true">
        <rect x="1.2" y="1.2" width="33.6" height="17.6" rx="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <rect x="4.5" y="4.5" width={Math.max(3, 27 * battery.percent / 100)} height="11" rx="2.2" opacity={battery.charging ? 0.45 : 1} />
        <path d="M37 6.500a4 4 0 0 1 0 7Z" />
        {battery.charging && <path d="M21.5 2.8 12.5 11h5.200l-1.2 6.2 9-8.200h-5.200Z" />}
      </svg>
      {battery.percent}%
    </span>}
  </div>
);

/** `ring`: the focused button has the same ring as the selected game. */
export function Dock({ items, focused, ring = false }: { items: TopItem[]; focused: number; ring?: boolean }) {
  return (
    <div className="dk-dock">
      {items.map(({ icon, label, open }, i) => (
        <div key={icon} className="dk-icon" role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          {ring && focused === i && <Ring />}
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
const even = ".sh-stage[data-style=switch2]";
/** Sharp art, all of it or only the middle. */
const clear = "[data-background=sharp], [data-background=edges]";
/** Everything but the dark theme over art, which is in the colour set's shade like the other looks. */
const solid = ".sh-stage:is([data-background=plain], [data-theme=light], [data-theme=oled])";
/** From the top of the screen to the bottom. The middle is lighter, to show the art. */
const veil = (colour: string, [top, middle, bottom]: number[]) =>
  `linear-gradient(180deg, rgba(${colour}, ${top}), rgba(${colour}, ${middle}) 24%, rgba(${colour}, ${middle}) 66%, rgba(${colour}, ${bottom}))`;
/** Sharp art is clear between a band under the clock and one behind the dock. */
const bands = (colour: string, [top, bottom]: number[]) =>
  `linear-gradient(180deg, rgba(${colour}, ${top}), rgba(${colour}, ${top * 0.8}) 9%, rgba(${colour}, 0) 23%, rgba(${colour}, 0) 62%, rgba(${colour}, ${bottom}))`;
/** Clear above the middle, and into the theme's colour on every side. It ends nearly plain, so what is written there can be read. */
const rim = (colour: string) =>
  `radial-gradient(ellipse 62% 64% at 53% 35%, rgba(${colour}, 0) 36%, rgba(${colour}, .55) 72%, rgba(${colour}, .92)), linear-gradient(180deg, rgba(${colour}, .6), rgba(${colour}, .45) 9%, rgba(${colour}, 0) 22%, rgba(${colour}, 0) 52%, rgba(${colour}, .8))`;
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
.sh-status { gap: ${u(20)}; font-size: ${u(29)}; font-weight: 600; white-space: nowrap; }
.dk-net { flex: none; width: ${u(32)}; height: ${u(28)}; }
.dk-battery { display: flex; align-items: center; gap: ${u(10)}; }
.dk-battery svg { flex: none; width: ${u(42)}; height: ${u(21)}; }
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .66), rgba(var(--sh-shade), .24) 28%, rgba(var(--sh-shade), .24) 62%, rgba(var(--sh-shade), .85)); }

/* Only for the launch screen. Until then the veils below are over the art, in the theme's own colour. */
.sh-shade { transition: opacity .3s; }
.sh-stage[data-launching=false] .sh-shade { opacity: 0; }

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
/* Over the sharp art: the blurred art or its edges, if chosen, and a veil in the theme's colour. */
.dk-over { position: absolute; inset: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .dk-over { opacity: 0; }
.dk-over canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.dk-over::after { content: ""; position: absolute; inset: 0; background: ${veil("var(--sh-shade)", [0.7, 0.42, 0.7])}; }
${oled} .dk-over::after { background: ${veil("0, 0, 0", [0.84, 0.6, 0.86])}; }
${light} .dk-over::after { background: ${veil("244, 245, 248", [0.84, 0.68, 0.8])}; }
${[[dark, "var(--sh-shade)", 0.72, 0.72], [oled, "0, 0, 0", 0.82, 0.86], [light, "244, 245, 248", 0.86, 0.72]].map(([theme, colour, top, bottom]) => `${theme}[data-background=sharp] .dk-over::after { background: ${bands(colour as string, [top as number, bottom as number])}; }
${theme}[data-background=edges] .dk-over::after { background: ${rim(colour as string)}; }`).join("\n")}
/* The middle of the soft edges is empty, and so is what they are drawn on. */
.sh-stage[data-background=edges] .dk-over .sh-back { background: none; }
${solid} ${themed} { --sh-dim: rgb(${PLAIN_COLOURS.dark.dim}); }
${light} .dk-plain { background: ${wash("accent", DOCK_PLAIN.light)}; }
/* Accents are pale, to stand out on art. The same set's glow is its dark colour. */
${light} ${themed} { --sh-text: rgb(${PLAIN_COLOURS.light.text}); --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; color: var(--sh-text); }
${plain} ${themed}, ${plain} ${themed} *, ${light} ${themed}, ${light} ${themed} * { text-shadow: none; }
/* Dark words straight on clear art have a soft light glow, as white ones have a dark one. Close layers, so that it holds on black art. */
${light}:is(${clear}) :is(.xb-name, .sh-status, .dk-name, .dk-note, .dk-icon span) { text-shadow: 0 0 ${u(2)} #fff, 0 0 ${u(5)} #fff, 0 0 ${u(10)} #fff, 0 0 ${u(18)} rgba(255,255,255,.9), 0 0 ${u(28)} rgba(255,255,255,.8); }
/* Names that are too long are cut off, but not their glow. */
${light}:is(${clear}) :is(.dk-name, .xb-name) { margin: ${u(-20)}; padding: ${u(20)}; }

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
.sh-stage:not([data-style=switch2]) .dk-dock .dk-icon[data-focus=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
.dk-icon[data-focus=true] span { color: var(--sh-text); opacity: 1; }
/* Each place a button of its own. The bar goes in every theme, over the rules above for each theme and background. */
.sh-stage[data-theme][data-background][data-bar=separate] .dk-dock { gap: ${u(24)}; padding: ${u(7)} 0; border-radius: 0; background: none; box-shadow: none; }
.sh-stage[data-bar=separate] .dk-icon { background: rgba(var(--sh-shade), .66); }
${dark}[data-background=plain][data-bar=separate] .dk-icon { background: rgba(255,255,255,.1); }
${oled}[data-bar=separate] .dk-icon { background: #000; box-shadow: inset 0 0 0 ${u(1.5)} rgba(255,255,255,.24); }
${light}[data-bar=separate] .dk-icon { background: #fff; box-shadow: 0 ${u(3)} ${u(12)} rgba(28,34,52,.16); }

.dk-note { position: absolute; left: ${u(80)}; top: ${u(112)}; font-size: ${u(20)}; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-launch { position: absolute; left: ${u(80)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }

/* The Switch 2 style: the games are all one size, with the dock close under them. All of it together is a little above the middle of the free space. The ring stands apart from what it is around, a game or a button, and nothing else changes. */
${even} { --dk-top: calc(${u(HIGHEST)} + (100cqh - var(--dk-base) - ${u(HIGHEST + EVEN.size + EVEN.under + DOCK)}) * .4); }
${even} .sh-row { --dk-tiles: calc(100cqh - var(--dk-top) - ${u(EVEN.size)}); }
${even} .dk-dock { bottom: calc(100cqh - var(--dk-top) - ${u(EVEN.size + EVEN.under + DOCK)}); }
${even} .sh-tile { width: ${u(EVEN.size)}; height: ${u(EVEN.size)}; }
${even} .sh-tile::before { inset: ${u(-11)}; border-width: ${u(5)}; border-radius: ${u(35)}; background: none; box-shadow: none; }
${even} .dk-name { bottom: calc(var(--dk-tiles) + ${u(EVEN.size + 17)}); }
${even} .dk-note { top: calc(var(--dk-top) + ${u(EVEN.size + EVEN.under + DOCK + 26)}); }
.dk-icon > .sh-ring { position: absolute; inset: ${u(-5)}; border: ${u(4)} solid transparent; border-radius: 50%; }
${even} .dk-icon::before { content: ""; position: absolute; inset: ${u(-5)}; border: ${u(4)} solid var(--sh-focus); border-radius: 50%; opacity: 0; }
${even} .dk-icon[data-focus=true]::before { opacity: 1; }
`;
