// The Cinema look: the selected game fills the screen, with a big title at the left. At the right is its card, then the games
// after it. Home.tsx does the work; this is only layout.
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon, type IconName } from "./icons";
import { Starting, type TileSpot } from "./parts";
import { u } from "./styles";

const CARD = { big: 210, small: 176, height: 315, gap: 20, left: 600 };
const SMALL = CARD.small / CARD.big;
/** Units from one card to the next. */
export const CINEMA_PITCH = CARD.small + CARD.gap;
const TITLE_WIDTH = 490;
/** Cards that fit across the screen, counting the one cut off by its edge. */
const SLOTS = 4;

/** The selected game is in the first place. Those before it leave to the left. */
const slotX = (slot: number) => CARD.left + slot * CINEMA_PITCH + (slot > 0 ? CARD.big - CARD.small : 0);

export const cinemaSpot = (index: number, selected: number): TileSpot => ({ x: slotX(index - selected), scale: index === selected ? 1 : SMALL });
/** The games to draw: those on screen, and one ready to slide in at each side. */
export const cinemaRange = (selected: number) => [selected - 1, selected + SLOTS];

interface InfoProps {
  game?: Game;
  title: string;
  /** For things that are not games. */
  icon?: IconName;
  /** Playtime and achievements are under the cards, so they are left out here. */
  short: boolean;
  verb: string;
  launching: boolean;
  onPlay: () => void;
}

/** Not memoised, because Steam can load achievements after the library. */
export function CinemaInfo({ game, title, icon = "library", short, verb, launching, onPlay }: InfoProps) {
  const earned = game && achievementsOf(game);
  const details = game
    ? [
        !short && game.playtime > 0 && `${format.playtime(game.playtime)} played`,
        !short && earned && `${earned.unlocked} of ${earned.total} achievements`,
        !game.installed ? "Not installed" : game.sizeOnDisk && format.gigabytes(game.sizeOnDisk),
      ].filter(Boolean).join("  ·  ")
    : "";
  return (
    <div className="cn-info">
      <div key={game?.appid ?? title}>
        {game && <div className="cn-kicker">{format.lastPlayed(game.lastPlayed)}</div>}
        <div className="cn-title" style={{ fontSize: u(format.titleSize(title, TITLE_WIDTH)) }}>{title}</div>
        <div className="cn-details">{launching ? <Starting /> : details}</div>
      </div>
      <div className="cn-play" role="button" onClick={onPlay}>
        <i><Icon name={game ? "play" : icon} /></i>
        <span>{verb}</span>
      </div>
    </div>
  );
}

/** Where the selection is in the list. The arrows are for touch: a controller uses left and right. */
export function CinemaProgress({ index, count, onMove }: { index: number; count: number; onMove: (by: 1 | -1) => void }) {
  return (
    <div className="cn-progress">
      <div className="cn-arrow" role="button" aria-label="Previous" data-off={index === 0} onClick={() => onMove(-1)}><Icon name="previous" /></div>
      <div className="cn-arrow" role="button" aria-label="Next" data-off={index === count - 1} onClick={() => onMove(1)}><Icon name="next" /></div>
      <div className="cn-line"><i style={{ transform: `scaleX(${(index + 1) / count})` }} /></div>
      <b>{String(index + 1).padStart(2, "0")}</b>
    </div>
  );
}

const slide = "transform .2s cubic-bezier(.2,.7,.3,1)";
const shadow = `text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8);`;

export const CINEMA_CSS = `
/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --cn-base: ${u(82)}; --cn-low: calc(var(--cn-base) + ${u(68)}); }
.sh-stage[data-footer=false] { --cn-base: ${u(46)}; }
.sh-stage[data-bottom=none] { --cn-low: var(--cn-base); }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--cn-low); width: ${u(CARD.big)}; height: ${u(CARD.height)}; border-radius: ${u(14)}; transform-origin: 0 100%;
  opacity: 0; pointer-events: none; transition: ${slide}, opacity .15s; }
/* The selected card and those after it. Cards before it have left. */
.sh-tile[data-selected=true], .sh-tile[data-selected=true] ~ .sh-tile { opacity: 1; pointer-events: auto; }
.sh-tile::before { border-radius: ${u(20)}; }
.sh-art { box-shadow: 0 ${u(8)} ${u(24)} rgba(0,0,0,.45); }
.sh-art span { font-size: ${u(21)}; }

.cn-info { position: absolute; left: ${u(69)}; bottom: var(--cn-base); width: ${u(TITLE_WIDTH)}; }
.cn-info > div:first-child { animation: sh-in .15s ease-out both; }
.cn-kicker { font-size: ${u(20)}; line-height: ${u(26)}; ${shadow} }
.cn-kicker::before { content: ""; display: block; width: ${u(34)}; height: ${u(3)}; margin-bottom: ${u(12)}; border-radius: ${u(2)}; background: var(--sh-focus); }
.cn-title { margin-top: ${u(8)}; line-height: 1.02; font-weight: 800; letter-spacing: -.01em; text-transform: uppercase; overflow-wrap: anywhere; text-shadow: 0 ${u(2)} ${u(14)} rgba(0,0,0,.6);
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.cn-details { min-height: ${u(25)}; margin-top: ${u(14)}; font-size: ${u(18)}; line-height: ${u(25)}; color: var(--sh-dim); ${shadow} }
.cn-play { display: inline-flex; align-items: center; gap: ${u(12)}; margin-top: ${u(24)}; }
.cn-play i { width: ${u(52)}; height: ${u(52)}; border-radius: 50%; display: grid; place-items: center; background: var(--sh-focus); color: var(--sh-on-focus); }
.cn-play svg { width: ${u(26)}; height: ${u(26)}; }
.cn-play span { min-width: ${u(150)}; height: ${u(52)}; padding: 0 ${u(28)}; display: grid; place-items: center; border-radius: ${u(26)}; border: ${u(2)} solid rgba(255,255,255,.55);
  background: rgba(var(--sh-shade), .45); font-size: ${u(19)}; font-weight: 600; }

.cn-note { position: absolute; left: ${u(69)}; top: ${u(124)}; font-size: ${u(20)}; ${shadow} }

.cn-progress { position: absolute; left: ${u(CARD.left)}; right: ${u(69)}; bottom: var(--cn-base); height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; }
.cn-facts { position: absolute; left: ${u(CARD.left)}; right: ${u(69)}; bottom: var(--cn-base); height: ${u(50)}; }
.cn-arrow { flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; border: ${u(2)} solid rgba(255,255,255,.4); background: rgba(var(--sh-shade), .45); }
.cn-arrow[data-off=true] { opacity: .35; }
.cn-arrow svg { width: ${u(22)}; height: ${u(22)}; }
.cn-line { flex: 1; height: ${u(3)}; margin: 0 ${u(12)}; border-radius: ${u(2)}; background: rgba(255,255,255,.28); overflow: hidden; }
.cn-line i { display: block; height: 100%; background: var(--sh-focus); transform-origin: 0 0; transition: ${slide}; }
.cn-progress b { min-width: ${u(52)}; text-align: right; font-size: ${u(38)}; font-weight: 700; font-variant-numeric: tabular-nums; ${shadow} }
`;
