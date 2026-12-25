// The Showcase look: the selected game fills the screen, with a big title at the left and the games after it as tall cards at
// the right. Moving on grows the next card into the background. Home.tsx does the work; this is only layout and motion.
import { memo, useEffect, useRef, useState } from "react";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import { changeArt, type Layer, settleArt, SLOTS, titleSize } from "./layers";
import type { TileSpot } from "./parts";
import { u } from "./styles";

const CARD = { width: 190, height: 285, gap: 22, left: 600 };
const TITLE_WIDTH = 490;
/** Milliseconds for a card to fill the screen. */
const GROW = 550;

const slotX = (slot: number) => CARD.left + slot * (CARD.width + CARD.gap);

/** The selected game has no card: it is the background. Its card waits, unseen, in the first place. */
export const showcaseSpot = (index: number, selected: number): TileSpot => ({ x: slotX(Math.max(0, index - selected - 1)), scale: 1 });
/** The games to draw: the selected one, those on screen, and one more ready to slide in. */
export const showcaseRange = (selected: number) => [selected, selected + SLOTS + 1];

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
      const by = index - shown.current.index;
      shown.current = { id, index };
      if (!url || id === undefined) return setLayers([]);
      setLayers((old) => changeArt(old, { id, url }, by));
      cleanup = setTimeout(() => {
        setLayers(settleArt);
        // Ready for the likeliest move, so its card can grow without a wait.
        if (next) void firstLoadable(artworkOf(next).hero);
      }, GROW + 100);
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
        <div key={layer.id} className="sc-art" data-move={layer.move} style={{ "--sc-x": `calc(var(--u) * ${slotX(layer.slot)})` } as Record<string, string>}>
          <div><img src={layer.url} alt="" /></div>
        </div>
      ))}
    </div>
  );
});

interface InfoProps {
  game?: Game;
  title: string;
  verb: string;
  focused: boolean;
  onPlay: () => void;
}

/** Not memoised, because Steam can load achievements after the library. */
export function ShowcaseInfo({ game, title, verb, focused, onPlay }: InfoProps) {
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
      <div className="sc-play" role="button" data-focus={focused} onClick={onPlay}>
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
.sc-art, .sc-art > div { position: absolute; inset: 0; overflow: hidden; }
.sh-back .sc-art img { animation: none; }
.sc-art[data-move=fade] { animation: sh-in .45s ease-out both; }
.sc-art[data-move=grow], .sc-art[data-move=shrink] { animation: sc-outer ${GROW}ms ${ease} both; }
.sc-art[data-move=grow] > div, .sc-art[data-move=shrink] > div { animation: sc-inner ${GROW}ms ${ease} both; }
.sh-back .sc-art[data-move=grow] img, .sh-back .sc-art[data-move=shrink] img { animation: sc-still ${GROW}ms ${ease} both; }
/* Shrinking plays the same frames to the card instead of from it. */
.sc-art[data-move=shrink] { animation-name: sc-outer-back; }
.sc-art[data-move=shrink] > div { animation-name: sc-inner-back; }
.sh-back .sc-art[data-move=shrink] img { animation-name: sc-still-back; }
${["from", "to"].map((end) => {
  const back = end === "to" ? "-back" : "";
  return `
@keyframes sc-outer${back} { ${end} { transform: translate3d(var(--sc-x), calc(100% - var(--sc-low) - ${u(CARD.height)}), 0); } }
@keyframes sc-inner${back} { ${end} { transform: translate3d(calc(${u(CARD.width)} - 100%), calc(${u(CARD.height)} - 100%), 0); } }
@keyframes sc-still${back} { ${end} { transform: translate3d(calc(100% - ${u(CARD.width)} - var(--sc-x)), var(--sc-low), 0); } }`;
}).join("")}

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--sc-low); width: ${u(CARD.width)}; height: ${u(CARD.height)}; border-radius: ${u(12)};
  transition: transform ${GROW}ms ${ease}, opacity .2s ease-out .3s; }
.sh-tile[data-selected=true] { opacity: 0; pointer-events: none; transition: transform ${GROW}ms ${ease}, opacity .25s ease-out; }
.sh-tile::before { display: none; }
.sh-art { box-shadow: 0 ${u(8)} ${u(24)} rgba(0,0,0,.45); }
.sh-art span { font-size: ${u(21)}; }

.sc-info { position: absolute; left: ${u(69)}; bottom: var(--sc-base); width: ${u(TITLE_WIDTH)}; }
.sc-info > div:first-child > div { animation: sc-rise .4s ${ease} both; }
.sc-info > div:first-child > div:nth-child(2) { animation-delay: .05s; }
.sc-info > div:first-child > div:nth-child(3) { animation-delay: .1s; }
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
.sc-play[data-focus=true] span { border-color: transparent; box-shadow: 0 0 0 ${u(3)} var(--sh-focus); }

.sc-note { position: absolute; left: ${u(69)}; top: ${u(124)}; font-size: ${u(20)}; ${shadow} }

.sc-progress { position: absolute; left: ${u(CARD.left)}; right: ${u(69)}; bottom: var(--sc-base); height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; }
.sc-arrow { flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; border: ${u(2)} solid rgba(255,255,255,.4); background: rgba(var(--sh-shade), .45); }
.sc-arrow[data-off=true] { opacity: .35; }
.sc-arrow svg { width: ${u(22)}; height: ${u(22)}; }
.sc-line { flex: 1; height: ${u(3)}; margin: 0 ${u(12)}; border-radius: ${u(2)}; background: rgba(255,255,255,.28); overflow: hidden; }
.sc-line i { display: block; height: 100%; background: var(--sh-focus); transform-origin: 0 0; transition: transform ${GROW}ms ${ease}; }
.sc-progress b { min-width: ${u(52)}; text-align: right; font-size: ${u(38)}; font-weight: 700; font-variant-numeric: tabular-nums; ${shadow} }
`;
