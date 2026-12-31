// The Curtain style of the Panorama look: slanted slices of the games' covers, as tall as the screen. The selected one opens onto its art, and when it
// starts, the rest part like a curtain to show all of it. Home.tsx does the work, and slices.ts has the places; this is only
// layout. Sizes are in u() units.
import { memo, useEffect, useState } from "react";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon } from "./icons";
import { Cover, Logo, type TileItem } from "./parts";
import { SLICE } from "./slices";
import { u } from "./styles";

/** For touch. Wider than a closed slice, or a short swipe would pass several games. */
export const CURTAIN_PITCH = 150;
/** Slices at each side of the open one that have their wide art ready. */
export const WIDE_REACH = 2;

/** Degrees, and how far that moves the top and bottom of a slice. A little more than needed, for windows taller than the Deck's. */
const SLANT = 7;
const LEAN = 60;
/** The art is wider than the screen, so that it can be off the middle and still reach both edges. */
const ART = 1920;

/** How far the art is from the middle of the screen, to have its own middle in the open slice. */
const curtainPan = (at: number, width: number) => at + width / 2 - 640;

/** What the styles need to know about the open slice: how far the art is moved, and where its text starts. */
export const curtainVars = (at: number, width: number) =>
  ({ "--cu-pan": u(curtainPan(at, width)), "--cu-text": u(at + 36) }) as Record<string, string>;

/** The wide art, which is on the slices beside the open one too, out of sight, so that it is there at once when one opens.
 * Those wait a moment, so that going past many games loads less. */
function WideArt({ game, open }: { game: Game; open: boolean }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (url) return;
    let on = true;
    const load = () => void firstLoadable(artworkOf(game).hero).then((found) => on && setUrl(found));
    const wait = open ? undefined : setTimeout(load, 80);
    if (open) load();
    return () => ((on = false), clearTimeout(wait));
  }, [game.appid, open, url]);
  return url ? <img className="cu-hero" src={url} alt="" decoding="sync" /> : null;
}

interface SliceProps {
  item: TileItem;
  x: number;
  /** The open slice's width, which every slice has. The next one covers what is too much. */
  width: number;
  first: boolean;
  selected: boolean;
  /** Close enough to the open slice to have its wide art ready. */
  near: boolean;
  focused: boolean;
  onPress: (key: string) => void;
}

export const Slice = memo(function Slice({ item, x, width, first, selected, near, focused, onPress }: SliceProps) {
  return (
    <div
      className="sh-tile"
      data-key={item.key}
      data-first={first}
      data-selected={selected}
      data-focus={focused}
      style={{ transform: `translate3d(calc(var(--u) * ${x}), 0, 0)`, width: u(width + LEAN) }}
      onClick={() => onPress(item.key)}
    >
      <div className="cu-cut">
        <div className="cu-clip"><div className="cu-flat">
          <div className="cu-cover" style={{ transform: selected ? "none" : `translateX(calc(var(--u) * ${(SLICE - width) / 2}))` }}>
            {item.game ? <Cover game={item.game} /> : <Icon name={item.icon ?? "library"} />}
          </div>
          {near && item.game && <WideArt key={item.game.appid} game={item.game} open={selected} />}
        </div></div>
        <div className="cu-dim" />
        <div className="cu-low" />
      </div>
      <div className="cu-name">{item.label}</div>
    </div>
  );
});

/** The name and facts, in every style of the Panorama look. A note takes the place of the facts. Not memoised, because Steam can load achievements after the library. */
export function CurtainInfo({ game, status, title, note }: { game?: Game; status?: string; title: string; note: string }) {
  const earned = game && achievementsOf(game);
  const facts = note || !game ? note
    : [
        status,
        !game.installed && "Not installed",
        game.playtime > 0 && `${format.playtime(game.playtime)} played`,
        earned && `${Math.floor((earned.unlocked / earned.total) * 100)}% of achievements`,
        game.installed && format.lastPlayed(game.lastPlayed),
      ].filter(Boolean).join("  ·  ");
  return (
    <div className="cu-info">
      <div key={game?.appid ?? title}>
        <div className="sh-logo">{game ? <Logo game={game} /> : <div className="sh-title">{title}</div>}</div>
        <div className="sh-meta" data-note={!!note}>{facts}</div>
      </div>
    </div>
  );
}

const slide = ".24s cubic-bezier(.2,.7,.3,1)";
/** Or turning into the game's page (opening.ts), which clears the screen the same way, but faster. */
const opening = ".sh-stage[data-opening=true]";
const launching = ".sh-stage:is([data-launching=true], [data-opening=true])";

export const CURTAIN_CSS = `
.sh-back { transform: translateX(var(--cu-pan, 0)); }
.sh-back img { left: ${u(-(ART - 1280) / 2)}; width: ${u(ART)}; max-width: none; }
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), transparent 24%, transparent 50%, rgba(var(--sh-shade), .88)); }

/* The menu is over the slices, so it has a shade of its own. */
.sh-top { z-index: 1; }
.sh-top::before { content: ""; position: absolute; left: ${u(-69)}; right: ${u(-69)}; top: ${u(-36)}; height: ${u(150)}; z-index: -1; pointer-events: none; background: linear-gradient(180deg, rgba(var(--sh-shade), .82), rgba(var(--sh-shade), .55) 45%, transparent); }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: 0; height: 100%; border-radius: 0; transition: transform ${slide}; }
.sh-slide { transition: transform ${slide}, opacity .2s; }
.sh-tile::before { display: none; }
/* Cut at a slant, with what is inside set upright again. Nothing inside .cu-clip may animate, not even by a fade: a slanted
 * edge then needs a mask on every frame, which was most of the work of this look. The shades are slanted too, so they need no cutting. */
.cu-clip { position: absolute; inset: 0; overflow: hidden; }
.cu-cut { position: absolute; inset: 0; transform: skewX(-${SLANT}deg); border-left: ${u(3)} solid rgb(var(--sh-shade)); background: rgb(var(--sh-shade)); }
.cu-flat { position: absolute; inset: 0; transform: skewX(${SLANT}deg); }
/* The first slice reaches past the corner of the screen. */
.sh-tile[data-first=true] .cu-cut { left: ${u(-LEAN)}; }
.sh-tile[data-first=true] .cu-flat { left: ${u(LEAN)}; }
/* Both edges of the open slice take the color while it has the focus. */
.sh-tile[data-focus=true] .cu-cut, .sh-tile[data-focus=true] + .sh-tile .cu-cut { border-left-color: var(--sh-focus); }

.cu-cover { position: absolute; top: 0; bottom: 0; left: ${u(-LEAN)}; right: ${u(-LEAN)}; display: grid; place-items: center; background: linear-gradient(145deg, rgb(var(--sh-glow)), rgb(var(--sh-shade))); }
.cu-cover img { position: absolute; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
.cu-cover svg { width: ${u(120)}; height: ${u(120)}; }
/* A game without art has its name at the bottom of the slice already. */
.cu-cover span { display: none; }
.cu-hero { position: absolute; top: 0; left: 50%; width: ${u(ART)}; max-width: none; height: 100%; margin-left: ${u(-(ART + LEAN) / 2)}; object-fit: cover; object-position: 50% 20%; opacity: 0; }
.sh-tile[data-selected=true] .cu-hero { opacity: 1; }
.cu-dim, .cu-low { position: absolute; inset: 0; transition: opacity .25s; }
.cu-dim { background: rgba(var(--sh-shade), .46); }
.cu-low { background: linear-gradient(180deg, transparent 50%, rgba(var(--sh-shade), .9)); opacity: 0; }
.sh-tile[data-selected=true] .cu-dim { opacity: 0; transition: none; }
.sh-tile[data-selected=true] .cu-low { opacity: 1; }

/* Steam's footer covers the bottom 60 units. */
.cu-name { position: absolute; left: ${u(8)}; bottom: ${u(84)}; width: ${u(28)}; height: ${u(400)}; writing-mode: vertical-rl; transform: rotate(180deg); font-size: ${u(21)}; line-height: ${u(28)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(5)} #000; transition: opacity .2s; }
.sh-stage[data-footer=false] .cu-name { bottom: ${u(40)}; }
.sh-tile[data-selected=true] .cu-name { opacity: 0; }

.cu-info, .xb-launch { position: absolute; left: var(--cu-text, ${u(69)}); bottom: ${u(84)}; width: ${u(560)}; pointer-events: none; transition: opacity .2s; }
.sh-stage[data-footer=false] :is(.cu-info, .xb-launch) { bottom: ${u(40)}; }
.cu-info > div { animation: sh-in .12s ease-out both; }
.cu-info .sh-meta { font-size: ${u(19)}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--sh-text); }
.cu-info .sh-meta[data-note=true] { height: auto; white-space: normal; }

/* Starting a game. The open slice fades onto the same art behind it, and the slices at each side leave. Those before it are
 * under it, so they are cut down to what shows, or they would be seen through it. */
${launching} .sh-row { opacity: 1; }
${launching} .cu-info { opacity: 0; }
.cu-cut, .cu-name { transition: transform .45s cubic-bezier(.4,0,.6,1), opacity .2s; }
${opening} .cu-cut { transition: transform .3s cubic-bezier(.4,0,.6,1); }
${launching} .sh-tile[data-selected=true] { opacity: 0; transition: opacity .3s; }
${launching} .cu-name { opacity: 0; }
${launching} .sh-tile[data-selected=false] .cu-cut { right: auto; width: ${u(SLICE + 3)}; transform: translateX(${u(-800)}) skewX(-${SLANT}deg); }
${launching} .sh-tile[data-selected=true] ~ .sh-tile .cu-cut { right: 0; width: auto; transform: translateX(${u(800)}) skewX(-${SLANT}deg); }
/* In the same place as the name was, so that it does not jump. */
.xb-launch { animation: sh-in .2s ease-out both; }
`;
