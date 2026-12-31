// Three styles of the Cinema look, with large portrait covers and little else (they were a look of their own, Gallery), and the simple
// top bar, which every style can have. "shelf" keeps the selected game in the middle, over its art, and goes round
// so that there are games at both sides.
// "banner" has the art sharp, with the covers along the bottom. "deck" is the banner with larger covers, and the first game, the last
// one played, as a wide tile, as on Steam's own home. Home.tsx does the work; this is only layout. Sizes are in u() units.
import type { Battery } from "../steam/hooks";
import type { Game } from "../steam/library";
import type { Profile } from "../steam/profile";
import * as format from "./format";
import { Icon } from "./icons";
import { Logo, type TileSpot, type TopItem } from "./parts";
import { u } from "./styles";

type Layout = "shelf" | "banner" | "deck";
export const isGallery = (style: string): style is Layout => style === "shelf" || style === "banner" || style === "deck";

const SHELF = { big: 224, small: 208, gap: 18 };
const BANNER = { big: 164, small: 152, gap: 13, left: 48 };
/** Every tile keeps its place, and grows a little from its middle when it is selected. The wide one is 16:9. */
const DECK = { big: 220, small: 220, gap: 16, left: 48, wide: 587, scale: 0.95 };
const SIZES = { shelf: SHELF, banner: BANNER, deck: DECK };
/** Covers are 2:3. */
const tall = (width: number) => width * 1.5;

/** Units from one cover to the next. */
export const galleryPitch = (layout: Layout) => SIZES[layout].small + SIZES[layout].gap;
/** Whole covers that fit in a row that stands still. In the other two the row moves instead, so they have no such number. */
export const galleryShown = (layout: Layout) => ({ shelf: 0, banner: 7, deck: 0 })[layout];
/** Covers to draw at each side of the selected one on the shelf: those on screen, and one ready to slide in. */
export const SHELF_REACH = 4;
/** The same for Deck. The wide tile is longer, but is never further away than this when it can be seen. */
export const DECK_REACH = 4;

/** Degrees. The outer edge of a cover is the near one. */
const TURN = 20;
/** How far a cover is turned towards the selected one, in every style with upright covers. */
export const turnOf = (index: number, selected: number, angled: boolean) => (angled ? Math.sign(selected - index) * TURN : undefined);

export function gallerySpot(layout: Layout, index: number, selected: number, first: number, angled: boolean): TileSpot {
  if (layout === "deck") {
    // The row is still while the selection goes from the wide tile to the first cover, and moves from there on.
    const width = index ? DECK.big : DECK.wide, scale = index === selected ? 1 : DECK.scale;
    const place = DECK.left + (index && DECK.wide + DECK.gap + (index - 1) * galleryPitch(layout)) - Math.max(0, selected - 1) * galleryPitch(layout);
    // The wide tile is never turned: it is so long that its far end would be tiny.
    return { x: place + (width * (1 - scale)) / 2, scale, ...(index ? { turn: turnOf(index, selected, angled) } : { w: DECK.wide, h: tall(DECK.big), art: "hero" }) };
  }
  const { big, small } = SIZES[layout];
  const start = layout === "shelf" ? 640 - big / 2 + (index - selected) * galleryPitch(layout) : BANNER.left + (index - first) * galleryPitch(layout);
  return { x: start + (index > selected ? big - small : 0), scale: index === selected ? 1 : small / big, turn: turnOf(index, selected, angled) };
}

interface BarProps {
  profile?: Profile;
  items: TopItem[];
  /** The focused button, or -1. */
  focused: number;
  clock: string;
  battery?: Battery;
}

/** Who is playing and the time at the left, and the buttons and battery at the right, straight on the art. */
export function GalleryTop({ profile, items, focused, clock, battery }: BarProps) {
  return (
    <div className="sh-top">
      {profile?.avatar && <img className="gl-me" src={profile.avatar} alt="" />}
      <span>{clock}</span>
      <div className="sh-space" />
      {items.map(({ icon, label, open }, i) => (
        <div key={icon} className="gl-button" role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          <Icon name={icon} />
          <span>{label}</span>
        </div>
      ))}
      {battery && (
        <div className="gl-battery">
          {battery.charging ? "⚡ " : ""}{battery.percent}%
          <svg viewBox="0 0 34 18" fill="currentColor" aria-hidden="true">
            <rect width="29" height="18" rx="4.5" opacity=".35" />
            <rect width={Math.max(5, 29 * battery.percent / 100)} height="18" rx="4.5" />
            <path d="M31 6a3 3 0 0 1 0 6Z" opacity=".5" />
          </svg>
        </div>
      )}
    </div>
  );
}

/** Under the selected cover on the shelf, or over the row in the other two. A note takes the place of the facts. `logo`: the game's logo
 * in place of its name, and alone: the facts are then on the selected tile (`DeckCaption`). */
export function GalleryInfo({ game, title, note, logo }: { game?: Game; title: string; note: string; logo: boolean }) {
  const detail = note || !game ? note
    : !game.installed ? "Not installed"
    : game.recentPlaytime ? `${format.playtime(game.recentPlaytime)} in the last 2 weeks`
    : format.lastPlayed(game.lastPlayed);
  return (
    <div className="gl-info">
      <div key={game?.appid ?? title}>
        {logo && game ? <div className="sh-logo"><Logo game={game} /></div> : <b>{title}</b>}
        <div>{logo ? note : detail}</div>
      </div>
    </div>
  );
}

/** On the selected tile in Deck. In two lines, because a cover is narrow. */
export const DeckCaption = ({ game }: { game: Game }) =>
  !game.installed ? <>Not installed</> : game.recentPlaytime ? <><strong>{format.playtime(game.recentPlaytime)}</strong>in the last 2 weeks</> : <>{format.lastPlayed(game.lastPlayed)}</>;

const shelf = ".sh-stage[data-style=shelf]";
const banner = ".sh-stage[data-style=banner]";
const deck = ".sh-stage[data-style=deck]";
/** Those with the row at the bottom. */
const low = `.sh-stage:is([data-style=banner], [data-style=deck])`;

/** The simple top bar. */
export const SIMPLE_CSS = `
.sh-top { top: ${u(18)}; left: ${u(24)}; right: ${u(24)}; height: ${u(52)}; gap: ${u(8)}; font-size: ${u(24)}; font-weight: 600; font-variant-numeric: tabular-nums; text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.6); }
.gl-me { flex: none; width: ${u(48)}; height: ${u(48)}; margin: 0 ${u(18)} 0 ${u(3)}; border-radius: ${u(6)}; object-fit: cover; box-shadow: 0 0 0 ${u(3)} var(--sh-focus), 0 ${u(3)} ${u(12)} rgba(0,0,0,.5); }
.gl-button { position: relative; flex: none; width: ${u(44)}; height: ${u(44)}; border-radius: 50%; display: grid; place-items: center; }
.gl-button svg { width: ${u(29)}; height: ${u(29)}; stroke-width: 2.2; filter: drop-shadow(0 ${u(1)} ${u(3)} rgba(0,0,0,.6)); }
.gl-button span { position: absolute; top: ${u(50)}; left: 50%; transform: translateX(-50%); font-size: ${u(17)}; line-height: ${u(22)}; white-space: nowrap; opacity: 0; }
.gl-button[data-focus=true] { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); }
.gl-button[data-focus=true] svg { filter: none; }
.gl-button[data-focus=true] span { color: var(--sh-text); opacity: 1; }
/* Without a battery the last button is at the edge of the screen. */
.gl-button:last-child span { left: auto; right: 0; transform: none; }
.gl-battery { flex: none; display: flex; align-items: center; gap: ${u(8)}; margin-left: ${u(12)}; }
.gl-battery svg { width: ${u(34)}; height: ${u(18)}; }
`;

export const GALLERY_CSS = `
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), transparent 20%, transparent 40%, rgba(var(--sh-shade), .88) 68%, rgb(var(--sh-shade))); }
/* Sharp art on the shelf: darker behind the row, so that the covers stand out. */
${shelf} .sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), rgba(var(--sh-shade), .3) 25%, rgba(var(--sh-shade), .4) 55%, rgba(var(--sh-shade), .9) 80%, rgb(var(--sh-shade))); }
/* Blurred art has a lighter shade of its own on the shelf, where nothing is written at the left. */
${shelf} .cn-soft::after { background: linear-gradient(180deg, rgba(var(--sh-shade), .6), rgba(var(--sh-shade), .42) 45%, rgba(var(--sh-shade), .78)); }
${shelf} .sh-shade { transition: opacity .3s; }
${shelf}[data-covered=true][data-launching=false] .sh-shade { opacity: 0; }

/* Measured up from the bottom of the screen. Steam's footer covers the last 60 units. */
${shelf} { --gl-tiles: calc(50cqh - ${u(160)}); --gl-width: ${u(SHELF.big)}; --gl-height: ${u(tall(SHELF.big))}; }
${low} { --gl-tiles: ${u(78)}; }
${banner} { --gl-width: ${u(BANNER.big)}; --gl-height: ${u(tall(BANNER.big))}; }
${low}[data-footer=false] { --gl-tiles: ${u(36)}; }
${low}[data-bottom=progress] { --gl-tiles: var(--cn-low); }
${low} .cn-progress { left: ${u(BANNER.left)}; right: ${u(BANNER.left)}; }
.sh-tile { top: auto; bottom: var(--gl-tiles); width: var(--gl-width); height: var(--gl-height); border-radius: ${u(16)}; transform-origin: 0 50%; }
${banner} .sh-tile { border-radius: ${u(12)}; }
.sh-tile::before { inset: ${u(-3)}; border-radius: ${u(19)}; z-index: 1; }
${banner} .sh-tile::before { border-radius: ${u(15)}; }
/* Covers that are not selected are dimmed. */
.sh-tile::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgba(var(--sh-shade), .5); transition: opacity .2s; }
/* When the shelf goes round, a cover leaves one side and comes in at the other. */
${shelf} .sh-tile { animation: sh-in .2s ease-out; }
.sh-tile[data-selected=true]::after { opacity: 0; }
.sh-art { box-shadow: 0 ${u(8)} ${u(22)} rgba(0,0,0,.4); }
.sh-art img { object-position: 50% 50%; }
.sh-art span { font-size: ${u(21)}; }

.gl-info { position: absolute; transition: opacity .2s; }
.gl-info > div { animation: sh-in .15s ease-out both; font-size: ${u(19)}; line-height: ${u(26)}; color: var(--sh-dim); text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.8); }
.gl-info b { display: block; color: var(--sh-text); font-size: ${u(36)}; line-height: ${u(46)}; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
${shelf} .gl-info { left: ${u(140)}; right: ${u(140)}; bottom: calc(var(--gl-tiles) - ${u(98)}); text-align: center; }
${low} .gl-info { left: ${u(BANNER.left)}; right: ${u(BANNER.left)}; bottom: calc(var(--gl-tiles) + var(--gl-height) + ${u(20)}); }
.sh-stage[data-launching=true] .gl-info { opacity: 0; }

/* Deck. Its places are the banner's. */
${deck} { --gl-width: ${u(DECK.big)}; --gl-height: ${u(tall(DECK.big))}; }
/* The row is taller than the banner's, so the shade starts higher, to be behind the name. */
${deck} .sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), transparent 18%, transparent 24%, rgba(var(--sh-shade), .6) 46%, rgba(var(--sh-shade), .9) 75%, rgb(var(--sh-shade))); }
${deck} .sh-tile { border-radius: ${u(14)}; }
${deck} .sh-tile::before { border-radius: ${u(17)}; }
${deck} .sh-tile::after { background: rgba(var(--sh-shade), .28); }
${deck} .gl-info .sh-logo { width: ${u(420)}; height: ${u(112)}; margin-bottom: ${u(4)}; }
${deck} .gl-info .sh-title { font-size: ${u(40)}; }
${deck} .sh-art { position: relative; }
/* Only once the cover has turned to the front: nothing may fade inside a turned one. */
${deck} .sh-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(48)} ${u(16)} ${u(14)}; background: linear-gradient(transparent, rgba(0,0,0,.7) 50%, rgba(0,0,0,.86)); color: rgba(255,255,255,.85); font-size: ${u(17)}; line-height: ${u(22)}; text-align: left; animation: sh-in .15s .2s ease-out both; }
${deck} .sh-caption strong { display: block; color: #fff; font-size: ${u(24)}; line-height: ${u(28)}; }
/* While it is selected, its logo is above the row. */
${deck} .sh-tile[data-selected=true] .ms-logo { opacity: 0; }
${deck} .ms-logo { position: absolute; left: ${u(26)}; bottom: ${u(24)}; width: ${u(300)}; height: ${u(110)}; display: flex; align-items: flex-end; }
${deck} .ms-logo img { width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain; object-position: 0 100%; filter: drop-shadow(0 ${u(2)} ${u(7)} rgba(0,0,0,.7)); }
${deck} .ms-logo { transition: opacity .2s; }
${deck} .ms-logo .sh-title { font-size: ${u(34)}; text-align: left; }

.xb-launch { position: absolute; left: ${u(BANNER.left)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
