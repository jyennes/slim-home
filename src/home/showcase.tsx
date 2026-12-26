// The Showcase look: the selected game fills the screen, with a big title at the left. At the right is its card, then the games
// after it. Home.tsx does the work; this is only layout.
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import type { TileSpot } from "./parts";
import { u } from "./styles";

const CARD = { big: 210, small: 176, height: 315, gap: 20, left: 600 };
const SMALL = CARD.small / CARD.big;
/** Units from one card to the next. */
export const SHOWCASE_PITCH = CARD.small + CARD.gap;
const TITLE_WIDTH = 490;
/** Cards that fit across the screen, counting the one cut off by its edge. */
const SLOTS = 4;

/** The selected game is in the first place. Those before it leave to the left. */
const slotX = (slot: number) => CARD.left + slot * SHOWCASE_PITCH + (slot > 0 ? CARD.big - CARD.small : 0);

export const showcaseSpot = (index: number, selected: number): TileSpot => ({ x: slotX(index - selected), scale: index === selected ? 1 : SMALL });
/** The games to draw: those on screen, and one ready to slide in at each side. */
export const showcaseRange = (selected: number) => [selected - 1, selected + SLOTS];

interface InfoProps {
  game?: Game;
  title: string;
  verb: string;
  onPlay: () => void;
}

/** Not memoised, because Steam can load achievements after the library. */
export function ShowcaseInfo({ game, title, verb, onPlay }: InfoProps) {
  const earned = game && achievementsOf(game);
  const details = game
    ? [
        game.playtime > 0 && `${format.playtime(game.playtime)} played`,
        earned && `${earned.unlocked} of ${earned.total} achievements`,
        !game.installed ? "Not installed" : game.sizeOnDisk && format.gigabytes(game.sizeOnDisk),
      ].filter(Boolean).join("  ·  ")
    : "";
  return (
    <div className="sc-info">
      <div key={game?.appid ?? title}>
        {game && <div className="sc-kicker">{format.lastPlayed(game.lastPlayed)}</div>}
        <div className="sc-title" style={{ fontSize: u(format.titleSize(title, TITLE_WIDTH)) }}>{title}</div>
        <div className="sc-details">{details}</div>
      </div>
      <div className="sc-play" role="button" onClick={onPlay}>
        <i><Icon name={game ? "play" : "library"} /></i>
        <span>{verb}</span>
      </div>
    </div>
  );
}

/** Where the selection is in the list. The arrows are for touch: a controller uses left and right. */
export function ShowcaseProgress({ index, count, onMove }: { index: number; count: number; onMove: (by: 1 | -1) => void }) {
  return (
    <div className="sc-progress">
      <div className="sc-arrow" role="button" aria-label="Previous" data-off={index === 0} onClick={() => onMove(-1)}><Icon name="previous" /></div>
      <div className="sc-arrow" role="button" aria-label="Next" data-off={index === count - 1} onClick={() => onMove(1)}><Icon name="next" /></div>
      <div className="sc-line"><i style={{ transform: `scaleX(${(index + 1) / count})` }} /></div>
      <b>{String(index + 1).padStart(2, "0")}</b>
    </div>
  );
}

const slide = "transform .2s cubic-bezier(.2,.7,.3,1)";
const shadow = `text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8);`;

export const SHOWCASE_CSS = `
/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --sc-base: ${u(82)}; --sc-low: calc(var(--sc-base) + ${u(68)}); }
.sh-stage[data-footer=false] { --sc-base: ${u(46)}; }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--sc-low); width: ${u(CARD.big)}; height: ${u(CARD.height)}; border-radius: ${u(14)}; transform-origin: 0 100%;
  opacity: 0; pointer-events: none; transition: ${slide}, opacity .15s; }
/* The selected card and those after it. Cards before it have left. */
.sh-tile[data-selected=true], .sh-tile[data-selected=true] ~ .sh-tile { opacity: 1; pointer-events: auto; }
.sh-tile::before { border-radius: ${u(20)}; }
.sh-art { box-shadow: 0 ${u(8)} ${u(24)} rgba(0,0,0,.45); }
.sh-art span { font-size: ${u(21)}; }

.sc-info { position: absolute; left: ${u(69)}; bottom: var(--sc-base); width: ${u(TITLE_WIDTH)}; }
.sc-info > div:first-child { animation: sh-in .15s ease-out both; }
.sc-kicker { font-size: ${u(20)}; line-height: ${u(26)}; ${shadow} }
.sc-kicker::before { content: ""; display: block; width: ${u(34)}; height: ${u(3)}; margin-bottom: ${u(12)}; border-radius: ${u(2)}; background: var(--sh-focus); }
.sc-title { margin-top: ${u(8)}; line-height: 1.02; font-weight: 800; letter-spacing: -.01em; text-transform: uppercase; overflow-wrap: anywhere; text-shadow: 0 ${u(2)} ${u(14)} rgba(0,0,0,.6);
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.sc-details { margin-top: ${u(14)}; font-size: ${u(18)}; line-height: ${u(25)}; color: var(--sh-dim); ${shadow} }
.sc-play { display: inline-flex; align-items: center; gap: ${u(12)}; margin-top: ${u(24)}; }
.sc-play i { width: ${u(52)}; height: ${u(52)}; border-radius: 50%; display: grid; place-items: center; background: var(--sh-focus); color: var(--sh-on-focus); }
.sc-play svg { width: ${u(26)}; height: ${u(26)}; }
.sc-play span { min-width: ${u(150)}; height: ${u(52)}; padding: 0 ${u(28)}; display: grid; place-items: center; border-radius: ${u(26)}; border: ${u(2)} solid rgba(255,255,255,.55);
  background: rgba(var(--sh-shade), .45); font-size: ${u(19)}; font-weight: 600; }

.sc-note { position: absolute; left: ${u(69)}; top: ${u(124)}; font-size: ${u(20)}; ${shadow} }

.sc-progress { position: absolute; left: ${u(CARD.left)}; right: ${u(69)}; bottom: var(--sc-base); height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; }
.sc-arrow { flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; border: ${u(2)} solid rgba(255,255,255,.4); background: rgba(var(--sh-shade), .45); }
.sc-arrow[data-off=true] { opacity: .35; }
.sc-arrow svg { width: ${u(22)}; height: ${u(22)}; }
.sc-line { flex: 1; height: ${u(3)}; margin: 0 ${u(12)}; border-radius: ${u(2)}; background: rgba(255,255,255,.28); overflow: hidden; }
.sc-line i { display: block; height: 100%; background: var(--sh-focus); transform-origin: 0 0; transition: ${slide}; }
.sc-progress b { min-width: ${u(52)}; text-align: right; font-size: ${u(38)}; font-weight: 700; font-variant-numeric: tabular-nums; ${shadow} }
`;
