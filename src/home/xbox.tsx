// The Xbox look: one row of games along the bottom, with a choice of what goes under it, and a menu in the top bar: round
// buttons in the middle, or a few words at the right. Nothing is over the art between them. Home.tsx does the work; this is
// only layout. Sizes are in u() units.
import type { ReactNode } from "react";
import { achievementsOf, type Game } from "../steam/library";
import type { Profile } from "../steam/profile";
import * as format from "./format";
import { Icon } from "./icons";
import type { TileSpot, TopItem } from "./parts";
import { u } from "./styles";

const TILE = { big: 204, small: 116, gap: 18, left: 69 };
/** Units from one tile to the next. */
export const XBOX_PITCH = TILE.small + TILE.gap;
/** Whole tiles that fit across the screen: one big, the rest small. */
export const SHOWN = 8;

/** The row stands still while the selection moves along it, so a place depends on the first tile shown. */
export function xboxSpot(index: number, selected: number, first: number): TileSpot {
  return {
    x: TILE.left + (index - first) * XBOX_PITCH + (index > selected ? TILE.big - TILE.small : 0),
    scale: index === selected ? 1 : TILE.small / TILE.big,
  };
}

interface TopProps {
  profile?: Profile;
  items: TopItem[];
  /** Words in place of round buttons. */
  text: boolean;
  /** The focused button, or -1. */
  focused: number;
  children: ReactNode;
}

export function XboxTop({ profile, items, text, focused, children }: TopProps) {
  return (
    <div className="sh-top" data-text={text}>
      <div className="xb-side">
        {profile?.avatar && <img className="xb-avatar" src={profile.avatar} alt="" />}
        {profile && <span className="xb-name">{profile.name}</span>}
      </div>
      {items.map(({ icon, label, name, value, open }, i) => (
        <div key={icon} className={text ? "xb-word" : "xb-button"} role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          {text ? <>{name ?? label}{value && <span>{value}</span>}</> : <><Icon name={icon} /><span>{label}</span></>}
        </div>
      ))}
      <div className="xb-side" data-end="true">{children}</div>
    </div>
  );
}

/** Outside the tile, which is shrunk when it is not selected. There is room for more words under the selected one.
 * Not memoised, because Steam can load achievements after the library. */
export function TileStats({ game, x, selected }: { game: Game; x: number; selected: boolean }) {
  const earned = achievementsOf(game);
  const played = format.playtime(game.playtime);
  return (
    <div className="xb-stats" data-selected={selected} style={{ transform: `translate3d(calc(var(--u) * ${x}), 0, 0)` }}>
      <div>{selected && game.playtime > 0 ? `${played} played` : played}</div>
      {earned && <div><Icon name="trophy" />{selected ? `${earned.unlocked} of ${earned.total} unlocked` : `${earned.unlocked}/${earned.total}`}</div>}
    </div>
  );
}

/** Also used by the Cinema and Dock looks. */
export const TOP_CSS = `
.sh-top { top: ${u(36)}; left: ${u(TILE.left)}; right: ${u(TILE.left)}; height: ${u(48)}; }
.xb-side { flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: ${u(12)}; }
.xb-side[data-end=true] { justify-content: flex-end; }
.xb-avatar { flex: none; width: ${u(42)}; height: ${u(42)}; border-radius: 50%; object-fit: cover; }
.xb-name { font-size: ${u(19)}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-button { position: relative; flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; background: rgba(var(--sh-shade), .6); }
.xb-button svg { width: ${u(25)}; height: ${u(25)}; }
.xb-button span { position: absolute; top: ${u(56)}; left: 50%; transform: translateX(-50%); font-size: ${u(18)}; line-height: ${u(22)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; opacity: 0; }
.xb-button[data-focus=true] { box-shadow: 0 0 0 ${u(3)} var(--sh-focus), 0 0 ${u(14)} rgba(var(--sh-accent), .6); }
.xb-button[data-focus=true] span { opacity: 1; }
/* As words: at the right, beside the battery and clock. */
.sh-top[data-text=true] { gap: ${u(4)}; }
.sh-top[data-text=true] .xb-side[data-end=true] { flex: none; margin-left: ${u(20)}; }
.xb-word { position: relative; flex: none; padding: 0 ${u(22)}; border-radius: ${u(17)}; font-size: ${u(19)}; line-height: ${u(34)}; color: var(--sh-dim); text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-word[data-focus=true] { background: rgba(128, 132, 142, .5); color: var(--sh-text); }
/* What a button that changes the look is on now. Under it, so that the bar never gets wider. */
.xb-word span { position: absolute; top: ${u(42)}; left: 50%; transform: translateX(-50%); font-size: ${u(18)}; line-height: ${u(22)}; white-space: nowrap; opacity: 0; }
.xb-word[data-focus=true] span { opacity: 1; }`;

export const XBOX_CSS = `
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .78), transparent 26%, transparent 48%, rgba(var(--sh-shade), .82)); }

${TOP_CSS}

/* Steam's footer covers the bottom 60 units. Tiles grow up from a shared bottom edge. */
.sh-tile { top: auto; bottom: ${u(96)}; width: ${u(TILE.big)}; height: ${u(TILE.big)}; border-radius: ${u(9)}; transform-origin: 0 100%; }
.sh-stage[data-footer=false] .sh-tile { bottom: ${u(48)}; }
/* What goes under the tiles moves the row up to make room. */
.sh-stage[data-bottom=stats] .sh-tile { bottom: ${u(134)}; }
.sh-stage[data-bottom=stats][data-footer=false] .sh-tile { bottom: ${u(96)}; }
.sh-stage:is([data-bottom=cards], [data-bottom=details]) .sh-tile { bottom: ${u(224)}; }
.sh-stage:is([data-bottom=cards], [data-bottom=details])[data-footer=false] .sh-tile { bottom: ${u(188)}; }
.sh-stage:is([data-bottom=cards], [data-bottom=details]) .xb-note { bottom: ${u(456)}; }
/* Four cards as wide as the row, lined up with it, in the same colour as the top buttons. */
.sh-row[data-away=true] { opacity: 1; }
.sh-cards { position: absolute; left: ${u(TILE.left)}; right: ${u(TILE.left)}; bottom: ${u(84)}; height: ${u(118)}; margin: 0; gap: ${u(TILE.gap)}; }
.sh-stage[data-footer=false] .sh-cards { bottom: ${u(48)}; }
.sh-card { width: ${u(272)}; padding: ${u(13)} ${u(16)}; border-radius: ${u(9)}; background: rgba(var(--sh-shade), .6); color: var(--sh-text); }
.sh-card small { color: var(--sh-dim); }
.sh-bar { background: rgba(255, 255, 255, .2); }
.sh-bar i { background: var(--sh-text); }
.sh-card[data-focus=true] { transform: none; box-shadow: 0 0 0 ${u(2)} rgb(var(--sh-shade)), 0 0 0 ${u(6)} var(--sh-focus), 0 0 ${u(14)} ${u(5)} rgba(var(--sh-accent), .6); }
/* The selected game's name, then its facts. The name is not on the tile then. */
.xb-details { position: absolute; left: ${u(TILE.left)}; right: ${u(TILE.left)}; bottom: ${u(84)}; height: ${u(118)}; }
.sh-stage[data-footer=false] .xb-details { bottom: ${u(48)}; }
.xb-details > div { animation: sh-in .15s ease-out both; }
.xb-details b { display: block; margin-bottom: ${u(16)}; font-size: ${u(34)}; line-height: ${u(44)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(6)} #000; }
.xb-stats { position: absolute; left: 0; bottom: ${u(74)}; width: ${u(TILE.small)}; height: ${u(46)}; font-size: ${u(17)}; line-height: ${u(23)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; color: var(--sh-dim); transition: transform .2s cubic-bezier(.2,.7,.3,1); }
.sh-stage[data-footer=false] .xb-stats { bottom: ${u(36)}; }
.xb-stats[data-selected=true] { width: ${u(TILE.big)}; color: var(--sh-text); }
.xb-stats div { display: flex; align-items: center; gap: ${u(5)}; }
.xb-stats svg { flex: none; width: ${u(18)}; height: ${u(18)}; }
.sh-tile::before { border-width: ${u(4)}; border-radius: ${u(14)}; box-shadow: 0 0 ${u(14)} rgba(var(--sh-accent), .6); }
.sh-art { position: relative; }
/* Names of games without art. Small tiles are shrunk, and the selected one can have a caption. */
.sh-art > span { font-size: ${u(26)}; }
.sh-stage:not([data-bottom=details]) .sh-tile[data-selected=true] .sh-art > span { visibility: hidden; }
.sh-art .sh-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(9)} ${u(11)}; background: rgba(0, 0, 0, .74); text-align: left; animation: sh-in .2s ease-out both; }
.sh-caption b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: ${u(19)}; line-height: ${u(23)}; font-weight: 400; }
.xb-launch { position: absolute; left: ${u(TILE.left)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
.xb-note { position: absolute; left: ${u(TILE.left)}; bottom: ${u(366)}; font-size: ${u(20)}; text-shadow: 0 ${u(1)} ${u(4)} #000; }
`;
