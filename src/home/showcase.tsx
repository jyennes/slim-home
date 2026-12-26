// The Showcase look: the selected game fills the screen, with a big title at the left. At the right is its card, then the games
// after it. Moving grows the new game's art out of its card into the background. Home.tsx does the work; this is only layout and motion.
import { memo, useEffect, useRef, useState } from "react";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import { changeArt, finishArt, GROW, type Layer, SLOTS, titleSize } from "./layers";
import type { TileSpot } from "./parts";
import { u } from "./styles";

const CARD = { big: 210, small: 176, height: 315, gap: 20, left: 600 };
const SMALL = CARD.small / CARD.big;
const TITLE_WIDTH = 490;

/** The selected game is in the first place. Those before it leave to the left. */
const slotX = (slot: number) => CARD.left + slot * (CARD.small + CARD.gap) + (slot > 0 ? CARD.big - CARD.small : 0);

export const showcaseSpot = (index: number, selected: number): TileSpot => ({ x: slotX(index - selected), scale: index === selected ? 1 : SMALL });
/** The games to draw: those on screen, and one ready to slide in at each side. */
export const showcaseRange = (selected: number) => [selected - 1, selected + SLOTS];

/** A single move changes the art at once. While the selection is running along, it waits until that stops. */
export const ShowcaseBackdrop = memo(function ShowcaseBackdrop({ game, index, next }: { game?: Game; index: number; next?: Game }) {
  const [layers, setLayers] = useState<Layer[]>([]);
  const shown = useRef({ id: game?.appid, index });
  const changed = useRef(0);
  const id = game?.appid;
  // A new sort order moves a game without changing it.
  if (shown.current.id === id) shown.current.index = index;
  useEffect(() => {
    let cancelled = false;
    let cleanup: ReturnType<typeof setTimeout>;
    const running = performance.now() - changed.current < 260;
    changed.current = performance.now();
    const settle = setTimeout(async () => {
      const url = game && (await firstLoadable(artworkOf(game).hero));
      if (cancelled) return;
      // Its card has only just left its old place, unless this had to wait.
      const by = index - shown.current.index;
      const slot = running ? 0 : Math.max(0, by);
      shown.current = { id, index };
      setLayers((old) => changeArt(old, { id, url }, slot));
      // Only needed when animations are turned off, and so never say that they have finished.
      cleanup = setTimeout(() => setLayers((old) => finishArt(old, old.at(-1)?.key)), 2000);
      // Ready for the likeliest move, so it can start without a wait.
      if (next) void firstLoadable(artworkOf(next).hero);
    }, running ? 220 : 0);
    return () => {
      cancelled = true;
      clearTimeout(settle);
      clearTimeout(cleanup);
    };
  }, [id]);
  return (
    <div className="sh-back">
      {layers.map((layer) => (
        <div key={layer.key} className="sc-art" data-move={layer.move} onAnimationEnd={(event) => event.target === event.currentTarget && setLayers((old) => finishArt(old, layer.key))} style={{ "--sc-x": `calc(var(--u) * ${slotX(layer.slot)})` } as Record<string, string>}>
          <div>{layer.url ? <img src={layer.url} alt="" decoding="sync" /> : <div className="sc-blank" />}</div>
        </div>
      ))}
    </div>
  );
});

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
        <div className="sc-title" style={{ fontSize: u(titleSize(title, TITLE_WIDTH)) }}>{title}</div>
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

const ease = "cubic-bezier(.3,.7,.2,1)";
const shadow = `text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8);`;

export const SHOWCASE_CSS = `
/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --sc-base: ${u(82)}; --sc-low: calc(var(--sc-base) + ${u(68)}); }
.sh-stage[data-footer=false] { --sc-base: ${u(46)}; }

/* The art shows through a window the size of a card, which opens to the whole screen. Two boxes that hide what is outside
   them slide apart, one for the left and top edges and one for the right and bottom, while the picture slides back by the
   same amount and so stays still. That keeps it sharp and undistorted using transform alone. */
.sc-art, .sc-art > div, .sc-blank { position: absolute; inset: 0; overflow: hidden; }
.sc-blank { background: radial-gradient(ellipse at 72% 24%, rgb(var(--sh-glow)), rgb(var(--sh-shade)) 68%); }
.sh-back .sc-art img { animation: none; }
.sc-art[data-move=fade] { animation: sh-in ${GROW}ms ease-out both; }
.sc-art[data-move=grow] { animation: sc-outer ${GROW}ms ${ease} both; }
.sc-art[data-move=grow] > div { animation: sc-inner ${GROW}ms ${ease} both; }
.sh-back .sc-art[data-move=grow] > div > * { animation: sc-still ${GROW}ms ${ease} both; }
/* The window starts as a small card, so it is hidden behind the card it comes from. */
@keyframes sc-outer { from { transform: translate3d(var(--sc-x), calc(100% - var(--sc-low) - ${u(CARD.height * SMALL)}), 0); } }
@keyframes sc-inner { from { transform: translate3d(calc(${u(CARD.small)} - 100%), calc(${u(CARD.height * SMALL)} - 100%), 0); } }
@keyframes sc-still { from { transform: translate3d(calc(100% - ${u(CARD.small)} - var(--sc-x)), var(--sc-low), 0); } }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--sc-low); width: ${u(CARD.big)}; height: ${u(CARD.height)}; border-radius: ${u(14)}; transform-origin: 0 100%;
  opacity: 0; pointer-events: none; transition: transform ${GROW}ms ${ease}, opacity .2s ease-out; }
/* The selected card and those after it. Cards before it have left. */
.sh-tile[data-selected=true], .sh-tile[data-selected=true] ~ .sh-tile { opacity: 1; pointer-events: auto; }
.sh-tile::before { border-radius: ${u(20)}; }
.sh-art { box-shadow: 0 ${u(8)} ${u(24)} rgba(0,0,0,.45); }
.sh-art span { font-size: ${u(21)}; }

.sc-info { position: absolute; left: ${u(69)}; bottom: var(--sc-base); width: ${u(TITLE_WIDTH)}; }
.sc-info > div:first-child > div { animation: sc-rise .3s ${ease} both; }
.sc-info > div:first-child > div:nth-child(2) { animation-delay: .03s; }
.sc-info > div:first-child > div:nth-child(3) { animation-delay: .06s; }
@keyframes sc-rise { from { opacity: 0; transform: translate3d(0, ${u(26)}, 0); } }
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
.sc-line i { display: block; height: 100%; background: var(--sh-focus); transform-origin: 0 0; transition: transform ${GROW}ms ${ease}; }
.sc-progress b { min-width: ${u(52)}; text-align: right; font-size: ${u(38)}; font-weight: 700; font-variant-numeric: tabular-nums; ${shadow} }
`;
