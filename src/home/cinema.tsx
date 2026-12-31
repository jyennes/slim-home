// The Cinema look: the selected game fills the screen, with a big title at the left. At the right is its card, then the games
// after it. It has four more styles: Noir, black with the art coming out of it and small covers along the bottom, and Premiere, with
// everything centred over wide cards. Chapter, which is in the List look, is made of the same parts: there the games are names above and below the selected one's logo,
// and in Logos they are a row of logos. Slant has a row of slanted wide tiles, with the art clear above it. Shelf, Banner and Deck are in gallery.tsx. Home.tsx does the work; this is only layout.
import { memo } from "react";
import type { Settings } from "../settings";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon, type IconName } from "./icons";
import { turnOf } from "./gallery";
import { MARK } from "./marks";
import { Logo, Starting, type TileItem, type TileSpot } from "./parts";
import { u } from "./styles";

const CARD = { big: 210, small: 176, height: 315, gap: 20, left: 600 };
const SMALL = CARD.small / CARD.big;
/** Those in this file. */
export type CinemaStyle = Exclude<Settings["cinemaStyle"], "shelf" | "banner" | "deck"> | "chapter";
type Style = CinemaStyle;
const PITCH = CARD.small + CARD.gap;
const NOIR = { width: 112, height: 168, scale: 0.8, left: 69, pitch: 106 };
const PREMIERE = { width: 256, height: 120, scale: 0.8, pitch: 226, apart: 20 };
/** Chapter. Places are from the middle of the screen: the block with the logo, facts and Play, then the names around it. */
const CHAPTER = { top: -93, logo: 116, height: 225, name: 44, pitch: 48, gap: 20, reach: 2 };
/** Logos. The row stands still while the selection moves along it, so `shown` is how many whole ones fit. */
const LOGOS = { left: 48, small: 160, pitch: 176, shown: 6 };
/** Slant. `degrees` is how far tiles lean, and `lean` how much further right their top is than their bottom. With that much more width, the whole store banner fits. */
const SLANT = { width: 312, height: 158, scale: 0.8, pitch: 260, apart: 40, degrees: 12, lean: 34 };
/** Units from one card to the next. */
export const cinemaPitch = (style: Style) => ({ classic: PITCH, noir: NOIR.pitch, premiere: PREMIERE.pitch, chapter: 80, logos: LOGOS.pitch, slant: SLANT.pitch })[style];
/** Whole logos that fit in the row that stands still. In the other styles the row moves, so they have no such number. */
export const cinemaShown = (style: Style) => (style === "logos" ? LOGOS.shown : 0);
const TITLE_WIDTH = 490;
/** Cards that fit across the screen, counting the one cut off by its edge. */
const SLOTS = 4;

/** The selected game is in the first place. Those before it leave to the left. */
const slotX = (slot: number) => CARD.left + slot * PITCH + (slot > 0 ? CARD.big - CARD.small : 0);

/** In Premiere and Slant the row can go round, so places are counted without wrapping. `first` is the first logo that shows. */
export function cinemaSpot(style: Style, place: number, at: number, first: number, angled: boolean): TileSpot {
  const far = place - at;
  if (style === "logos") return { x: LOGOS.left + (place - first) * LOGOS.pitch + (far > 0 ? MARK.width - LOGOS.small : 0), scale: far ? LOGOS.small / MARK.width : 1, art: "logo" };
  if (style === "noir") return { x: NOIR.left + far * NOIR.pitch + (far > 0 ? 24 : 0), scale: far ? NOIR.scale : 1, turn: turnOf(place, at, angled) };
  if (style === "premiere" || style === "slant") {
    // Slanted tiles lean around their middles, so with those in line the gaps between them are even.
    const row = style === "slant" ? SLANT : PREMIERE, { width, height, pitch, apart } = row, scale = far ? row.scale : 1;
    return { x: 640 + far * pitch + Math.sign(far) * apart - (width * scale) / 2, y: (height * (scale - 1)) / 2, scale, art: "wide" };
  }
  return { x: slotX(far), scale: far ? SMALL : 1, turn: turnOf(place, at, angled) };
}
/** The games to draw: those on screen, and one ready to slide in at each side. */
export const cinemaRange = (style: Style, selected: number) => (style === "premiere" || style === "slant" ? [selected - 4, selected + 4] : [selected - 1, selected + (style === "noir" ? 12 : SLOTS)]);

/** Names in Chapter, two at each side of the selected game and one more ready to come in. The selected one gives way to its logo. */
export const ChapterName = memo(function ChapterName({ item, far, badge, onPress }: { item: TileItem; far: number; badge?: string; onPress: (key: string) => void }) {
  const { top, height, name, pitch, gap, reach } = CHAPTER, away = Math.abs(far);
  const y = !far ? top + (height - name) / 2 : far < 0 ? top - gap - name + (far + 1) * pitch : top + height + gap + (far - 1) * pitch;
  return (
    <div className="ch-name" role="button" data-far={away > reach ? "out" : away} style={{ transform: `translate3d(0, ${u(y)}, 0) scale(${away > 1 ? 0.84 : 1})` }} onClick={() => onPress(item.key)}>
      <span>{item.label}</span>
      {badge && <div className="sh-badge">{badge}</div>}
    </div>
  );
});

interface InfoProps {
  style: Style;
  game?: Game;
  title: string;
  /** For things that are not games. */
  icon?: IconName;
  verb: string;
  /** What Steam is doing with the game, in Chapter and Logos, where the selected game has no tile to say it on. */
  status?: string;
  /** The selection is on the game, and not in the top bar. */
  focused: boolean;
  launching: boolean;
  onPlay: () => void;
}

/** Not memoised, because Steam can load achievements after the library. */
export function CinemaInfo({ style, game, title, icon = "library", verb, status, focused, launching, onPlay }: InfoProps) {
  const earned = game && achievementsOf(game);
  const details = game
    ? [
        game.playtime > 0 && `${format.playtime(game.playtime)} played`,
        earned && `${earned.unlocked} of ${earned.total} achievements`,
        !game.installed ? "Not installed" : game.sizeOnDisk && format.gigabytes(game.sizeOnDisk),
      ].filter(Boolean).join("  ·  ")
    : "";
  return (
    <div className="cn-info">
      <div key={game?.appid ?? title}>
        {style === "classic" ? <>{game && <div className="cn-kicker">{format.lastPlayed(game.lastPlayed)}</div>}
        <div className="cn-title" style={{ fontSize: u(format.titleSize(title, TITLE_WIDTH)) }}>{title}</div></> : style === "logos" && !launching ? null : <div className="sh-logo">{game ? <Logo game={game} /> : <div className="sh-title">{title}</div>}</div>}
        <div className="cn-details">{launching ? <Starting /> : <>{status && <span className="sh-badge">{status}</span>}{details || ((style === "chapter" || style === "logos") && game && format.lastPlayed(game.lastPlayed))}</>}</div>
        {style === "noir" && earned && <div className="cn-earned"><i style={{ transform: `scaleX(${earned.unlocked / earned.total})` }} /></div>}
      </div>
      <div className="cn-play" role="button" data-focus={focused} onClick={onPlay}>
        <i><Icon name={game ? "play" : icon} /></i>
        <span>{verb}</span>
      </div>
    </div>
  );
}

/** Where the selection is in the list. The arrows are for touch: a controller uses left and right. */
export function CinemaProgress({ index, count, loop, onMove }: { index: number; count: number; loop: boolean; onMove: (by: 1 | -1) => void }) {
  return (
    <div className="cn-progress">
      <div className="cn-arrow" role="button" aria-label="Previous" data-off={!loop && index === 0} onClick={() => onMove(-1)}><Icon name="previous" /></div>
      <div className="cn-arrow" role="button" aria-label="Next" data-off={!loop && index === count - 1} onClick={() => onMove(1)}><Icon name="next" /></div>
      <div className="cn-line"><i style={{ transform: `scaleX(${(index + 1) / count})` }} /></div>
      <b>{String(index + 1).padStart(2, "0")}</b>
    </div>
  );
}

const slide = "transform .2s cubic-bezier(.2,.7,.3,1)";
const shadow = `text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8);`;

const noir = ".sh-stage[data-style=noir]";
const premiere = ".sh-stage[data-style=premiere]";
const chapter = ".sh-stage[data-style=chapter]";
const logos = ".sh-stage[data-style=logos]";
const slant = ".sh-stage[data-style=slant]";

/** For every style of the Cinema look, and Chapter: where the bottom is, what can be there, and blurred art. */
export const CINEMA_BASE_CSS = `
/* Steam's footer covers the bottom 60 units. Everything else is measured up from here. */
.sh-stage { --cn-base: ${u(82)}; --cn-low: calc(var(--cn-base) + ${u(68)}); }
.sh-stage[data-footer=false] { --cn-base: ${u(46)}; }
.sh-stage[data-bottom=none] { --cn-low: var(--cn-base); }

.cn-progress { position: absolute; left: ${u(CARD.left)}; right: ${u(69)}; bottom: var(--cn-base); height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; }
.cn-arrow { flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; border: ${u(2)} solid rgba(255,255,255,.4); background: rgba(var(--sh-shade), .45); }
.cn-arrow[data-off=true] { opacity: .35; }
.cn-arrow svg { width: ${u(22)}; height: ${u(22)}; }
.cn-line { flex: 1; height: ${u(3)}; margin: 0 ${u(12)}; border-radius: ${u(2)}; background: rgba(255,255,255,.28); overflow: hidden; }
.cn-line i { display: block; height: 100%; background: var(--sh-fill, var(--sh-focus)); transform-origin: 0 0; transition: ${slide}; }
.cn-progress b { min-width: ${u(52)}; text-align: right; font-size: ${u(38)}; font-weight: 700; font-variant-numeric: tabular-nums; ${shadow} }

/* The blurred art is over the sharp art and under the shade, and fades to show the sharp art when a game starts. */
.cn-soft { position: absolute; inset: 0; transition: opacity .3s; }
.cn-soft canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.cn-soft::after { content: ""; position: absolute; inset: 0; background: rgba(var(--sh-shade), .3); }
.sh-stage[data-launching=true] .cn-soft { opacity: 0; }
`;

export const CINEMA_CSS = `
.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: auto; bottom: var(--cn-low); width: ${u(CARD.big)}; height: ${u(CARD.height)}; border-radius: ${u(14)}; transform-origin: 0 100%; --sh-mid: 50%;
  opacity: 0; pointer-events: none; transition: ${slide}, opacity .15s; }
/* The selected card and those after it. Cards before it have left. */
.sh-tile[data-selected=true], .sh-tile[data-selected=true] ~ .sh-tile { opacity: 1; pointer-events: auto; }
.sh-tile::before { border-radius: ${u(20)}; }
.sh-art { box-shadow: 0 ${u(8)} ${u(24)} rgba(0,0,0,.45); }
.sh-art span { font-size: ${u(21)}; }

.cn-info { position: absolute; left: ${u(69)}; bottom: var(--cn-base); width: ${u(TITLE_WIDTH)}; }
.cn-info > div:first-child { animation: sh-in .15s ease-out both; }
.cn-kicker { font-size: ${u(20)}; line-height: ${u(26)}; ${shadow} }
.cn-kicker::before { content: ""; display: block; width: ${u(34)}; height: ${u(3)}; margin-bottom: ${u(12)}; border-radius: ${u(2)}; background: var(--sh-fill, var(--sh-focus)); }
.cn-title { margin-top: ${u(8)}; line-height: 1.02; font-weight: 800; letter-spacing: -.01em; text-transform: uppercase; overflow-wrap: anywhere; text-shadow: 0 ${u(2)} ${u(14)} rgba(0,0,0,.6);
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.cn-details { min-height: ${u(25)}; margin-top: ${u(14)}; font-size: ${u(18)}; line-height: ${u(25)}; color: var(--sh-dim); ${shadow} }
.cn-play { display: inline-flex; align-items: center; gap: ${u(12)}; margin-top: ${u(24)}; }
.cn-play i { width: ${u(52)}; height: ${u(52)}; border-radius: 50%; display: grid; place-items: center; background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
.cn-play svg { width: ${u(26)}; height: ${u(26)}; }
.cn-play span { min-width: ${u(150)}; height: ${u(52)}; padding: 0 ${u(28)}; display: grid; place-items: center; border-radius: ${u(26)}; border: ${u(2)} solid rgba(255,255,255,.55);
  background: rgba(var(--sh-shade), .45); font-size: ${u(19)}; font-weight: 600; }

.cn-note { position: absolute; left: ${u(69)}; top: ${u(124)}; font-size: ${u(20)}; ${shadow} }

/* What the newer styles share: the game's logo, and a filled Play button. */
.cn-info .sh-logo { height: ${u(130)}; }
:is(${noir}, ${premiere}, ${chapter}, ${logos}, ${slant}) .cn-details { min-height: ${u(27)}; font-size: ${u(19)}; line-height: ${u(27)}; color: var(--sh-text); }
:is(${noir}, ${premiere}, ${chapter}, ${logos}, ${slant}) .cn-play { gap: ${u(4)}; height: ${u(52)}; padding: 0 ${u(32)} 0 ${u(18)}; border-radius: ${u(26)}; background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
:is(${noir}, ${premiere}, ${chapter}, ${logos}, ${slant}) .cn-play i { width: ${u(30)}; background: none; color: inherit; }
:is(${noir}, ${premiere}, ${chapter}, ${logos}, ${slant}) .cn-play span { min-width: 0; padding: 0; border: 0; background: none; font-size: ${u(20)}; font-weight: 700; }

/* Noir. The art is at the right, and the shade is black over its edges, so none of the screen under it is lit. */
${noir} { --sh-shade: 0, 0, 0; --sh-glow: 34, 36, 42; background: #000; }
${noir} > .sh-back { inset: 0 0 auto auto; width: ${u(980)}; height: ${u(612)}; transform-origin: 100% 0; }
${noir} .sh-shade { transition: opacity .4s; background:
  linear-gradient(90deg, #000 ${u(300)}, rgba(0,0,0,.87) ${u(410)}, rgba(0,0,0,.5) ${u(590)}, rgba(0,0,0,.15) ${u(740)}, transparent ${u(880)}),
  linear-gradient(180deg, rgba(0,0,0,.5), transparent ${u(130)}, transparent ${u(306)}, rgba(0,0,0,.28) ${u(428)}, rgba(0,0,0,.74) ${u(540)}, #000 ${u(612)}); }
${noir}[data-launching=true] > .sh-back { transform: scale(1.32); transition: transform .6s cubic-bezier(.3,.7,.2,1); }
${noir}[data-launching=true] .sh-shade { opacity: .55; }
${noir} .sh-tile { width: ${u(NOIR.width)}; height: ${u(NOIR.height)}; border-radius: ${u(12)}; }
${noir} .sh-tile::before { border-radius: ${u(18)}; }
${noir} .sh-tile[data-selected=true] ~ .sh-tile { opacity: .55; }
${noir} .sh-art { box-shadow: none; }
${noir} .sh-art span { font-size: ${u(16)}; }
${noir} .cn-info, ${noir} .sh-hub { bottom: calc(var(--cn-low) + ${u(NOIR.height + 30)}); width: ${u(560)}; }
.cn-earned { width: ${u(260)}; height: ${u(3)}; margin-top: ${u(14)}; border-radius: ${u(2)}; background: rgba(255,255,255,.2); overflow: hidden; transition: opacity .2s; }
.cn-earned i { display: block; height: 100%; background: var(--sh-fill, var(--sh-focus)); transform-origin: 0 0; }
.sh-stage[data-launching=true] .cn-earned { opacity: 0; }
${noir} .cn-progress { left: ${u(NOIR.left)}; }

/* Premiere */
${premiere} .sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .6), transparent 22%), radial-gradient(${u(860)} ${u(400)} at 50% 56%, rgba(var(--sh-shade), .56), transparent), linear-gradient(180deg, transparent 40%, rgba(var(--sh-shade), .88) 80%, rgba(var(--sh-shade), .96)); }
${premiere} .sh-tile { width: ${u(PREMIERE.width)}; height: ${u(PREMIERE.height)}; border-radius: ${u(16)}; }
${premiere} .sh-row .sh-tile { opacity: .75; pointer-events: auto; }
${premiere} .sh-row .sh-tile[data-selected=true] { opacity: 1; }
${premiere} .sh-tile::before { border-radius: ${u(21)}; }
${premiere} .cn-info, ${premiere} .sh-hub { left: ${u(290)}; right: auto; width: ${u(700)}; bottom: calc(var(--cn-low) + ${u(PREMIERE.height + 40)}); text-align: center; }
${premiere} .sh-logo { width: 100%; justify-content: center; }
${premiere} .sh-logo img { max-width: ${u(520)}; object-position: 50% 100%; }
${premiere} .cn-note { left: ${u(190)}; right: ${u(190)}; text-align: center; }
${premiere} .cn-progress { left: ${u(300)}; right: ${u(300)}; }

/* Chapter. The shade is only behind the names, so the rest of the art stays bright. */
${chapter} .sh-shade { background: linear-gradient(90deg, rgba(var(--sh-shade), .9), rgba(var(--sh-shade), .8) ${u(300)}, rgba(var(--sh-shade), .42) ${u(540)}, transparent ${u(800)}), linear-gradient(180deg, rgba(var(--sh-shade), .55), transparent ${u(150)}); }
.ch-name { position: absolute; top: 50cqh; left: ${u(69)}; max-width: ${u(490)}; height: ${u(CHAPTER.name)}; display: flex; align-items: center; gap: ${u(12)}; font-size: ${u(26)}; line-height: ${u(CHAPTER.name)}; font-weight: 600; ${shadow}
  transform-origin: 0 50%; transition: ${slide}, opacity .15s; will-change: transform; }
.ch-name > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ch-name[data-far="1"] { opacity: .9; }
.ch-name[data-far="2"] { opacity: .7; }
.ch-name:is([data-far="0"], [data-far=out]) { opacity: 0; pointer-events: none; }
${chapter} .sh-badge { position: static; flex: none; text-shadow: none; }
${chapter} .cn-details .sh-badge { display: inline-block; margin-right: ${u(12)}; }
${chapter} :is(.cn-info, .sh-hub) { top: calc(50cqh + ${u(CHAPTER.top)}); right: auto; bottom: auto; width: ${u(580)}; }
${chapter} .sh-logo { height: ${u(CHAPTER.logo)}; width: ${u(440)}; align-items: center; }
${chapter} .sh-logo img { object-position: 0 50%; }
${chapter} .cn-details { height: ${u(27)}; margin-top: ${u(12)}; white-space: nowrap; }
${chapter} .cn-play { margin-top: ${u(18)}; transition: opacity .2s, background-color .15s; }
/* Nothing else shows that the selection has left the games. */
${chapter} .cn-play[data-focus=false] { background: rgba(255,255,255,.2); color: var(--sh-text); }
/* The list goes up and down, so its arrows do too. */
${chapter} .cn-arrow svg { transform: rotate(90deg); }

/* Logos. There is no box around them: the selected one is bigger and brighter, with a line under it. */
${logos} .sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), transparent 20%, transparent 40%, rgba(var(--sh-shade), .66) 68%, rgba(var(--sh-shade), .92)); }
${logos} .sh-tile { width: ${u(MARK.width)}; height: ${u(MARK.height)}; transform-origin: 0 50%; }
${logos} .sh-row .sh-tile { opacity: 1; pointer-events: auto; }
${logos} .sh-tile::before { inset: auto auto ${u(-6)} 50%; width: ${u(44)}; height: ${u(4)}; margin-left: ${u(-22)}; border: 0; border-radius: ${u(2)}; background: var(--sh-fill, var(--sh-focus)); }
/* Above the logo, or it would cover a small one. */
${logos} .sh-tile .sh-badge { top: auto; bottom: 100%; transform-origin: 0 100%; }
${logos} .sh-art { background: none; box-shadow: none; opacity: .7; transition: opacity .2s; }
${logos} .sh-tile[data-selected=true] .sh-art { opacity: 1; }
${logos} .sh-art canvas { width: 100%; height: 100%; animation: sh-in .2s ease-out both; }
${logos} .sh-art span { font-size: ${u(34)}; font-weight: 700; text-shadow: 0 ${u(2)} ${u(8)} rgba(0,0,0,.8); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; padding: 0 ${u(10)}; }
${logos} :is(.cn-info, .sh-hub) { bottom: calc(var(--cn-low) + ${u(MARK.height + 30)}); width: ${u(700)}; }
${logos} .cn-details { margin-top: 0; }
${logos} .cn-play { margin-top: ${u(18)}; }
${logos} .cn-details .sh-badge { position: static; display: inline-block; margin-right: ${u(12)}; text-shadow: none; }
${logos} .cn-progress { left: ${u(69)}; }

/* Slant. The shade is only at the left and the bottom, so the rest of the art stays bright. Tiles are cut at a slant with what is in
 * them set upright again, so nothing in .sh-art may animate: the edge would need a mask on every frame. The dimming is beside it. */
${slant} .sh-shade { background: linear-gradient(90deg, rgba(var(--sh-shade), .78), rgba(var(--sh-shade), .5) ${u(330)}, transparent ${u(700)}), linear-gradient(180deg, rgba(var(--sh-shade), .55), transparent 20%, transparent 52%, rgba(var(--sh-shade), .8) 84%, rgba(var(--sh-shade), .95)); }
${slant} .sh-tile { width: ${u(SLANT.width)}; height: ${u(SLANT.height)}; border-radius: ${u(16)}; }
${slant} .sh-row .sh-tile { opacity: 1; pointer-events: auto; }
${slant} .sh-tile::before { border-radius: ${u(21)}; border-width: ${u(4)}; transform: skewX(-${SLANT.degrees}deg); }
${slant} .sh-tile::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgba(var(--sh-shade), .36); transform: skewX(-${SLANT.degrees}deg); transition: opacity .2s; }
${slant} .sh-tile[data-selected=true]::after { opacity: 0; }
${slant} .sh-art { position: relative; transform: skewX(-${SLANT.degrees}deg); }
${slant} .sh-art > * { transform: skewX(${SLANT.degrees}deg); }
${slant} .sh-art img { position: absolute; top: 0; left: ${u(-SLANT.lean / 2)}; width: calc(100% + ${u(SLANT.lean)}); max-width: none; object-position: 50% 50%; }
${slant} .sh-art span { padding: 0 ${u(30)}; font-size: ${u(26)}; font-weight: 600; }
/* In from the corner, which leans away. */
${slant} .sh-tile .sh-badge { left: ${u(SLANT.lean / 2)}; }
${slant} :is(.cn-info, .sh-hub) { right: auto; bottom: calc(var(--cn-low) + ${u(SLANT.height + 36)}); width: ${u(560)}; }
${slant} .sh-logo { width: ${u(440)}; }
${slant} .cn-progress { left: ${u(69)}; }
`;
