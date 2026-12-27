// The Mosaic look: pages of framed tiles in different sizes on plain paper or art, the name at the top, and Steam's
// places in a dock. Its styles differ only in the tiles: sizes mixed (iiSU, `mosaic` in code), small ones beside a large preview (Showcase),
// five large ones (Five), or all of one size, which zooms (Grid). Inspired by the menus of handheld consoles. Where tiles go is in grid.ts, and Home.tsx does the work;
// this is only layout. Sizes are in u() units.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { achievementsOf, type Game } from "../steam/library";
import type { Profile } from "../steam/profile";
import * as format from "./format";
import { PAGE_COLUMNS, PAGE_ROWS, pageCount, pageOf, PAGES, type PageStyle, pageStart, slotOf } from "./grid";
import { Icon } from "./icons";
import { DOCK_ICONS, PLAIN_COLOURS } from "./palettes";
import { Backdrop, GameFacts, Logo, type TileItem, type TileSpot } from "./parts";
import { restSmall } from "./small";
import { u } from "./styles";

type Style = PageStyle;

export const CELL = 144, GAP = 14, PITCH = CELL + GAP;
const HEIGHT = PAGE_ROWS * PITCH - GAP;
export const LEFT = (1280 - PAGE_COLUMNS * PITCH + GAP) / 2;
const DOCK = 60;
/** The Showcase style's preview is at the left, and its tiles use the rest of the width. */
const SHOWCASE = { left: 50, preview: 390, info: 156 };
/** Units from one column or row to the next, and to the first column. */
const SIZES: Record<Style, { left: number; x: number; y: number; gap: number }> = {
  mosaic: { left: LEFT, x: PITCH, y: PITCH, gap: GAP },
  showcase: { left: SHOWCASE.left + SHOWCASE.preview + GAP, x: PITCH, y: PITCH, gap: GAP },
  large: { left: LEFT, x: (PAGE_COLUMNS * PITCH) / 5, y: (HEIGHT + GAP) / 2, gap: GAP },
  medium: { left: LEFT, x: PITCH, y: PITCH, gap: GAP },
  small: { left: LEFT, x: (PAGE_COLUMNS * PITCH - GAP + 12) / 9, y: (HEIGHT + 12) / 4, gap: 12 },
  five: { left: LEFT, x: (PAGE_COLUMNS * PITCH) / 14, y: (HEIGHT + GAP) / 2, gap: GAP },
};
/** How far a finger goes to turn a page. */
export const MOSAIC_PITCH = 460;

/** From the left edge of the tile's own page: the page is what moves, so turning one changes no tile. */
export function mosaicSpot(style: Style, index: number, focused = false): TileSpot {
  const { x, y, w, h } = slotOf(index, style);
  const size = SIZES[style];
  const width = w * size.x - size.gap, height = h * size.y - size.gap;
  const left = size.left + (x - pageOf(index, style) * PAGES[style].columns) * size.x;
  return {
    x: left,
    y: y * size.y,
    w: width,
    h: height,
    // Every size grows by the same amount.
    scale: focused ? 1 + 10 / width : 1,
    art: w * h === 1 && style !== "large" ? "small" : width > 2 * PITCH ? "hero" : width > height * 1.5 ? "wide" : "cover",
  };
}

/** Longer than a page takes to turn. */
const TURN_MS = 280;

/** The pages, side by side in one strip that moves as a whole. In Showcase they are in one place, and only the selected one shows.
 * Drawing a page of covers is slow, so the next one is added once a turn is over, unless it is needed at once. */
export function Pages({ style, selected, count, children }: { style: Style; selected: number; count: number; children: (index: number) => ReactNode }) {
  const page = pageOf(selected, style);
  const [settled, setSettled] = useState(page);
  useEffect(() => {
    restSmall(TURN_MS);
    const timer = setTimeout(() => setSettled(page), TURN_MS);
    return () => clearTimeout(timer);
  }, [page]);
  /** The page that is leaving stays until the turn is over. */
  const turn = useRef({ page, from: page });
  if (turn.current.page !== page) turn.current = { page, from: turn.current.page };
  const width = PAGES[style].columns * SIZES[style].x;
  const still = style === "showcase";
  const drawn = [...new Set([page, turn.current.from, settled - 1, settled, settled + 1])]
    .filter((p) => p === page || (Math.abs(p - page) <= 1 && p >= 0 && p < pageCount(count, style))).sort((a, b) => a - b);
  const strip = (
    <div className="ms-strip" style={still ? undefined : { transform: `translate3d(${u(-page * width)}, 0, 0)` }}>
      {drawn.map((p) => <Page key={p} on={p === page} left={still ? undefined : u(p * width)} style={style} from={pageStart(p, style)} to={pageStart(p + 1, style)} count={count}>{children}</Page>)}
    </div>
  );
  // A new size starts afresh. The other styles have no wrapper, so nothing about them changes.
  return style === "large" || style === "medium" || style === "small" ? <div key={style} className="ms-grid">{strip}</div> : strip;
}

/** Tiles added in one frame to a page that is not needed yet. */
const AT_ONCE = 3;

function Page({ on, left, style, from, to, count, children }: { on: boolean; left?: string; style: Style; from: number; to: number; count: number; children: (index: number) => ReactNode }) {
  const [ready, setReady] = useState(on ? to - from : 0);
  const shown = on ? to - from : ready;
  useEffect(() => {
    if (shown > ready) return setReady(shown);
    if (ready >= to - from) return;
    const frame = requestAnimationFrame(() => setReady(ready + AT_ONCE));
    return () => cancelAnimationFrame(frame);
  }, [shown, ready, from, to]);
  return (
    <div className="ms-page" data-on={on} style={{ left }}>
      {Array.from({ length: Math.min(shown, to - from) }, (_, i) => {
        const index = from + i;
        if (index < count) return children(index);
        // The empty places on a last page that is not full.
        const { x, y = 0, w = 0, h = 0 } = mosaicSpot(style, index);
        return <div key={index} className="ms-well" style={{ width: u(w), height: u(h), transform: `translate3d(${u(x)}, ${u(y)}, 0)` }} />;
      })}
    </div>
  );
}

/** The Showcase style's large preview of the selected game. It stands still, and only what is in it changes. */
export function Preview({ item, onPress }: { item: TileItem; onPress: (key: string) => void }) {
  const { game } = item;
  return (
    <div className="ms-preview" role="button" aria-label={item.label} onClick={() => onPress(item.key)}>
      <div className="ms-art">
        <Backdrop game={game} wait={40} />
        {game ? <div key={game.appid} className="ms-logo"><Logo game={game} /></div> : <Icon name={item.icon ?? "library"} />}
      </div>
      <div className="ms-info">{game ? <GameFacts game={game} /> : <span>{item.label}</span>}</div>
    </div>
  );
}

export function MosaicTop({ profile, title, note, children }: { profile?: Profile; title: string; note: string; children: ReactNode }) {
  return (
    <div className="sh-top">
      <div className="ms-side">
        {profile && <div className="ms-chip ms-profile">{profile.avatar && <img src={profile.avatar} alt="" />}<span>{profile.name}</span></div>}
      </div>
      <div className="ms-title" data-note={!!note}><span key={note || title}>{note || title}</span></div>
      <div className="ms-side" data-end="true"><div className="ms-chip">{children}</div></div>
    </div>
  );
}

/** Beside the dock: the selected game's facts, and which page this is. */
export function MosaicFoot({ style, game, selected, count, onPage }: { style: Style; game?: Game; selected: number; count: number; onPage: (by: 1 | -1) => void }) {
  const earned = game && achievementsOf(game);
  const page = pageOf(selected, style), pages = pageCount(count, style);
  return (
    <div className="ms-foot">
      <div className="ms-side">
        {/* The preview says them already. */}
        {game && style !== "showcase" && (game.playtime > 0 || earned) && <div className="ms-chip ms-facts">
          {game.playtime > 0 && <span>{format.playtime(game.playtime)}</span>}
          {earned && <span><Icon name="trophy" />{Math.floor((earned.unlocked / earned.total) * 100)}%</span>}
        </div>}
      </div>
      <div className="ms-side" data-end="true">
        {pages > 1 && <div className="ms-chip ms-pages">
          <b role="button" aria-label="Previous page" onClick={() => onPage(-1)}>L1</b>
          {pages <= 6 ? Array.from({ length: pages }, (_, i) => <i key={i} data-on={i === page} />) : <span>{page + 1} / {pages}</span>}
          <b role="button" aria-label="Next page" onClick={() => onPage(1)}>R1</b>
        </div>}
      </div>
    </div>
  );
}

const light = ".sh-stage[data-theme=light]";
const oled = ".sh-stage[data-theme=oled]";
const showcase = ".sh-stage[data-style=showcase]";
const soft = ".sh-stage[data-finish=soft]";
const small = ".sh-stage[data-zoom=small]";
/** Everything but the launch screen, which is always white on art. */
const parts = ":is(.sh-top, .sh-row, .dk-dock, .ms-foot)";

export const MOSAIC_CSS = `
.sh-stage { --ms-left: ${u(LEFT)}; --ms-base: ${u(74)}; --ms-plate: rgb(58, 60, 68); --ms-frame: rgb(74, 76, 86); --ms-ring: rgb(var(--sh-accent)); --ms-ink: 255, 255, 255; --ms-line: transparent; }
${oled} { --ms-plate: rgb(15, 15, 18); --ms-frame: rgb(40, 40, 46); --ms-line: rgba(255, 255, 255, .13); }
.sh-stage[data-footer=false] { --ms-base: ${u(28)}; }
${light} { --ms-plate: #fff; --ms-frame: #fff; --ms-ink: ${PLAIN_COLOURS.light.text}; --ms-ring: linear-gradient(135deg, rgba(var(--sh-glow), .62), rgb(var(--sh-glow))) rgb(var(--sh-accent)); }
${parts} { color: rgb(var(--ms-ink)); --sh-dim: rgb(${PLAIN_COLOURS.dark.dim}); }
${light} ${parts} { --sh-focus: rgb(var(--sh-glow)); --sh-on-focus: #fff; --sh-dim: rgb(${PLAIN_COLOURS.light.dim}); }
/* Only for the launch screen. */
.sh-shade { background: rgba(var(--sh-shade), .5); opacity: 0; transition: opacity .3s; }
.sh-stage[data-launching=true] .sh-shade { opacity: 1; }

/* Over the sharp art: the blurred art, if chosen, and a veil in the theme's colour so that everything can be read. The top
   is strongest, behind the name. It fades to show the art when a game starts. */
.dk-over { position: absolute; inset: 0; transition: opacity .3s; }
.dk-over canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.dk-over::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(var(--sh-shade), .8), rgba(var(--sh-shade), .46) 20%, rgba(var(--sh-shade), .46) 70%, rgba(var(--sh-shade), .68)); }
${light} .dk-over::after { background: linear-gradient(180deg, rgba(244, 245, 248, .88), rgba(244, 245, 248, .66) 20%, rgba(244, 245, 248, .66) 70%, rgba(244, 245, 248, .8)); }
${oled} .dk-over::after { background: linear-gradient(180deg, rgba(0, 0, 0, .88), rgba(0, 0, 0, .66) 20%, rgba(0, 0, 0, .66) 70%, rgba(0, 0, 0, .84)); }
.sh-stage[data-launching=true] .dk-over { opacity: 0; }

/* Dotted paper, tinted by the colour set. It fades to show the art when a game starts. */
.dk-plain { position: absolute; inset: 0; transition: opacity .3s; background:
  radial-gradient(circle, rgba(var(--ms-ink), .09) ${u(1.2)}, transparent ${u(1.6)}) 0 0 / ${u(10)} ${u(10)},
  radial-gradient(ellipse at 8% 0, rgba(var(--sh-accent), .1), transparent 55%),
  radial-gradient(ellipse at 96% 100%, rgba(var(--sh-glow), .4), transparent 60%), rgb(${PLAIN_COLOURS.dark.back}); }
${light} .dk-plain { background:
  radial-gradient(circle, rgba(var(--ms-ink), .1) ${u(1.2)}, transparent ${u(1.6)}) 0 0 / ${u(10)} ${u(10)},
  radial-gradient(ellipse at 8% 0, rgba(var(--sh-accent), .34), transparent 55%),
  radial-gradient(ellipse at 96% 100%, rgba(var(--sh-accent), .42), transparent 60%), rgb(244, 245, 248); }
/* Nothing but black, so all of those pixels are off. */
${oled} .dk-plain { background: #000; }
.sh-stage[data-launching=true] .dk-plain { opacity: 0; }

.sh-top { top: ${u(24)}; left: var(--ms-left); right: var(--ms-left); height: ${u(52)}; gap: ${u(16)}; }
.ms-side { flex: 1 1 0; min-width: 0; display: flex; }
.ms-side[data-end=true] { justify-content: flex-end; }
.ms-chip { min-width: 0; height: ${u(46)}; display: flex; align-items: center; gap: ${u(12)}; padding: 0 ${u(18)}; border-radius: ${u(23)}; background: var(--ms-plate); box-shadow: 0 ${u(2)} ${u(8)} rgba(0,0,0,.12), inset 0 0 0 ${u(1)} var(--ms-line); font-size: ${u(20)}; font-weight: 600; white-space: nowrap; }
.ms-profile { padding-left: ${u(5)}; }
.ms-profile img { flex: none; width: ${u(36)}; height: ${u(36)}; border-radius: 50%; object-fit: cover; }
.ms-profile span { overflow: hidden; text-overflow: ellipsis; }
.ms-chip .sh-status { margin: 0; gap: ${u(14)}; }
.ms-title { flex: none; max-width: ${u(620)}; font-size: ${u(32)}; font-weight: 700; letter-spacing: -.01em; text-align: center; }
.ms-title span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: ${u(42)}; animation: sh-in .15s ease-out both; }
.ms-title[data-note=true] { font-size: ${u(18)}; font-weight: 600; letter-spacing: 0; }
.ms-title[data-note=true] span { white-space: normal; line-height: ${u(24)}; }

/* In the middle of the space between the top bar and the dock. */
.sh-row { position: absolute; left: 0; top: calc(50cqh - var(--ms-base) / 2 + ${u((84 - DOCK - HEIGHT) / 2)}); }
.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: 0; border-radius: ${u(20)}; transform-origin: 50% 50%; transition-duration: .16s; }
.ms-strip, .ms-page { position: absolute; left: 0; top: 0; }
.ms-strip { transition: transform .24s cubic-bezier(.2,.7,.3,1); will-change: transform; }
.sh-tile[data-focus=true] { z-index: 1; }
/* The ring is behind the art, so only its edge shows. */
.sh-tile::before { inset: ${u(-5)}; z-index: -1; border: 0; border-radius: ${u(25)}; background: var(--ms-ring); }
.sh-art { position: relative; border: ${u(4)} solid var(--ms-frame); background: var(--ms-frame); box-shadow: 0 ${u(3)} ${u(9)} rgba(0,0,0,.2); }
.sh-art :is(img, canvas) { border-radius: ${u(15)}; }
.ms-small { position: absolute; inset: 0; display: grid; place-items: center; }
/* Over the cover until it has faded in. */
.sh-art canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.sh-art canvas[data-new=true] { animation: sh-in .2s ease-out both; }
.sh-art svg { width: ${u(68)}; height: ${u(68)}; color: ${DOCK_ICONS[0][1]}; }
${light} .sh-art svg { color: ${DOCK_ICONS[0][0]}; }
.sh-art > span { font-weight: 600; }
/* Hero art has no name on it, so the logo goes over it. */
.ms-logo { position: absolute; left: ${u(18)}; right: 30%; bottom: ${u(16)}; height: ${u(92)}; display: flex; align-items: flex-end; color: #fff; }
.sh-art .ms-logo img { width: auto; height: auto; max-width: 100%; max-height: 100%; border-radius: 0; object-fit: contain; object-position: 0 100%; filter: drop-shadow(0 ${u(2)} ${u(6)} rgba(0,0,0,.7)); }
.ms-logo .sh-title { font-size: ${u(30)}; }
.ms-well { position: absolute; left: 0; top: 0; border-radius: ${u(20)}; border: ${u(2)} solid rgba(var(--ms-ink), .09); background: rgba(var(--ms-ink), .035); }

.dk-dock { position: absolute; bottom: var(--ms-base); left: 50%; transform: translateX(-50%); height: ${u(DOCK)}; display: flex; align-items: center; gap: ${u(12)}; }
.dk-icon { width: ${u(54)}; height: ${u(54)}; border-radius: ${u(17)}; display: grid; place-items: center; background: var(--ms-plate); box-shadow: 0 ${u(2)} ${u(7)} rgba(0,0,0,.13), inset 0 0 0 ${u(1)} var(--ms-line); transition: transform .15s; }
.dk-icon svg { width: ${u(30)}; height: ${u(30)}; }
/* The name at the top says it instead. */
.dk-icon span { display: none; }
${DOCK_ICONS.map(([onLight, onDark], i) => `.dk-icon:nth-child(${i + 1}) { color: ${onDark}; } ${light} .dk-icon:nth-child(${i + 1}) { color: ${onLight}; }`).join("\n")}
.sh-stage .dk-dock .dk-icon[data-focus=true] { background: var(--sh-focus); color: var(--sh-on-focus); transform: scale(1.12); }

.ms-foot { position: absolute; left: var(--ms-left); right: var(--ms-left); bottom: calc(var(--ms-base) + ${u(7)}); display: flex; gap: ${u(540)}; transition: opacity .2s; }
.sh-stage[data-launching=true] .ms-foot { opacity: 0; pointer-events: none; }
/* Three more buttons in the dock. */
.sh-stage[data-switches] .dk-dock { gap: ${u(8)}; }
.sh-stage[data-switches] .dk-icon { width: ${u(48)}; height: ${u(48)}; }
.sh-stage[data-switches] .ms-foot { gap: ${u(628)}; }
.ms-facts span { display: flex; align-items: center; gap: ${u(5)}; }
.ms-facts svg { width: ${u(22)}; height: ${u(22)}; color: var(--sh-focus); }
.ms-pages { padding: 0 ${u(8)}; gap: ${u(9)}; font-variant-numeric: tabular-nums; }
.ms-pages b { padding: 0 ${u(9)}; border-radius: ${u(8)}; font-size: ${u(16)}; line-height: ${u(28)}; color: var(--sh-dim); background: rgba(var(--ms-ink), .09); }
.ms-pages i { width: ${u(9)}; height: ${u(9)}; border-radius: 50%; background: rgba(var(--ms-ink), .25); }
.ms-pages i[data-on=true] { background: var(--sh-focus); }

/* Showcase. Its pages change in place, so that no tile ever goes behind the preview. */
${showcase} { --ms-left: ${u(SHOWCASE.left)}; }
${showcase} .ms-page { opacity: 0; pointer-events: none; transition: opacity .1s; }
${showcase} .ms-page[data-on=true] { opacity: 1; pointer-events: auto; }
.ms-art .sh-back :is(img, .sh-blank) { animation-duration: .1s; }
.ms-preview { position: absolute; z-index: 2; left: var(--ms-left); top: 0; width: ${u(SHOWCASE.preview)}; height: ${u(HEIGHT)}; border: ${u(4)} solid var(--ms-frame); border-radius: ${u(24)}; overflow: hidden; background: var(--ms-plate); box-shadow: 0 ${u(3)} ${u(9)} rgba(0,0,0,.2); }
.ms-art { position: absolute; inset: 0 0 ${u(SHOWCASE.info)}; overflow: hidden; display: grid; place-items: center; }
.ms-art > svg { position: relative; width: ${u(110)}; height: ${u(110)}; color: #fff; }
.ms-art .ms-logo { right: ${u(90)}; height: ${u(104)}; }
.ms-art .ms-logo img { max-width: 100%; max-height: 100%; object-fit: contain; object-position: 0 100%; filter: drop-shadow(0 ${u(2)} ${u(6)} rgba(0,0,0,.7)); }
.ms-info { position: absolute; left: 0; right: 0; bottom: 0; height: ${u(SHOWCASE.info)}; padding: 0 ${u(20)}; display: grid; align-items: center; font-size: ${u(22)}; font-weight: 600; }
.ms-info .sh-facts { display: grid; grid-template-columns: 1fr 1fr; gap: ${u(12)} ${u(14)}; font-size: ${u(20)}; text-shadow: none; }
.ms-info .sh-facts small { font-size: ${u(16)}; font-weight: 400; }

/* Grid. Changing the size draws other pages, which settle into place together. */
.ms-grid { position: absolute; left: 0; top: 0; transform-origin: 50cqw ${u(HEIGHT / 2)}; animation: ms-zoom .2s cubic-bezier(.2,.7,.3,1) backwards; }
@keyframes ms-zoom { from { opacity: 0; transform: scale(.94); } }
${small} :is(.sh-tile, .ms-well) { border-radius: ${u(16)}; }
${small} .sh-tile::before { border-radius: ${u(21)}; }
${small} .sh-art { border-width: ${u(3)}; }
${small} .sh-art :is(img, canvas) { border-radius: ${u(12)}; }

/* The Soft finish: a smooth background, raised bars, and dock icons on their own colour. Nothing here moves or blurs. */
${soft} { --ms-raised: linear-gradient(180deg, rgb(68, 71, 82), rgb(51, 53, 61)); --ms-lift: inset 0 ${u(1.5)} 0 rgba(255,255,255,.12), inset 0 ${u(-2)} 0 rgba(0,0,0,.25), 0 ${u(4)} ${u(12)} rgba(0,0,0,.28); }
${soft}[data-theme=light] { --ms-raised: linear-gradient(180deg, #fff, rgb(245, 246, 250)); --ms-lift: inset 0 ${u(-2)} 0 rgba(var(--sh-glow), .14), 0 ${u(4)} ${u(12)} rgba(var(--sh-glow), .2); }
${soft}[data-theme=oled] { --ms-raised: linear-gradient(180deg, rgb(24, 24, 28), rgb(12, 12, 14)); --ms-lift: inset 0 0 0 ${u(1)} var(--ms-line); }
${soft} .dk-plain { background: radial-gradient(ellipse at 50% -10%, rgba(var(--sh-accent), .14), transparent 60%), linear-gradient(180deg, transparent 30%, rgba(var(--sh-glow), .55)), rgb(38, 39, 45); }
${soft}[data-theme=light] .dk-plain { background: radial-gradient(ellipse at 50% -10%, #fff, transparent 65%), linear-gradient(180deg, rgba(var(--sh-accent), .16), rgba(var(--sh-accent), .42)), rgb(248, 249, 252); }
${soft}[data-theme=oled] .dk-plain { background: #000; }
${soft} :is(.ms-chip, .dk-icon) { background: var(--ms-raised); box-shadow: var(--ms-lift); }
${soft} .dk-icon { position: relative; border: ${u(3)} solid var(--ms-frame); }
${soft} .dk-icon::before { content: ""; position: absolute; inset: 0; border-radius: ${u(13)}; background: linear-gradient(180deg, currentColor, transparent 130%); opacity: .28; }
${soft} .dk-icon[data-focus=true]::before { opacity: 0; }
${soft} .dk-icon svg { position: relative; }
/* A gap in the frame's colour, between the art and the ring. */
${soft} .sh-tile::before { inset: ${u(-7)}; border-radius: ${u(27)}; box-shadow: 0 0 ${u(16)} rgba(var(--sh-accent), .5); }
${soft}[data-zoom=small] .sh-tile::before { border-radius: ${u(23)}; }
${soft} .sh-tile[data-focus=true] .sh-art { box-shadow: 0 0 0 ${u(2.5)} var(--ms-frame); }

.xb-launch { position: absolute; left: ${u(80)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
