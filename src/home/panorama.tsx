// The other styles of the Panorama look, beside Curtain (curtain.tsx): Stack, a pile of wide cards; Tilt, a leaning wall of
// covers; Reel, one game to a page, up and down; and Edge, pages of covers from edge to edge, with no gaps. Home.tsx does the work, and slices.ts has the places; this is only layout.
// Sizes are in u() units.
import { memo } from "react";
import type { Settings } from "../settings";
import { CURTAIN_PITCH } from "./curtain";
import { PAGES, pageOf, slotOf } from "./grid";
import { Icon } from "./icons";
import { Cover, Ring, type TileItem } from "./parts";
import { stackSpot, WALL, wallPlace, wallShift } from "./slices";
import { u } from "./styles";

type Style = Settings["curtainStyle"];

/** For touch: units from one game to the next. */
export const panoramaPitch = (style: Style) => ({ curtain: CURTAIN_PITCH, stack: 240, tilt: WALL.width + WALL.gap, reel: 320, edge: 460 })[style];

const STACK_WIDTH = 847;
/** A page of the reel and the gap after it. It follows the screen's height, so that the next game always shows under it. */
const REEL = `(100cqh - ${u(182)})`;

/** A column of Edge. Its rows follow the screen's height. */
const EDGE = 1280 / PAGES.edge.columns;
const EDGE_ROW = "var(--ed-row)";

/** Where a card goes. `place` and `at` are counted without wrapping in the stack, and are indexes in the others. Only Edge has cards of more than one size. */
export function cardSpot(style: Style, place: number, at: number): { transform: string; layer: number; out: boolean; width?: string; height?: string } {
  const far = place - at;
  if (style === "stack") {
    const { edge, scale } = stackSpot(far);
    return { transform: `translate3d(calc(var(--u) * ${edge - STACK_WIDTH}), 0, 0) scale(${scale})`, layer: 20 - far, out: far < 0 };
  }
  if (style === "tilt") {
    const { x, y } = wallPlace(place);
    return { transform: `translate3d(calc(var(--u) * ${x - WALL.width / 2}), calc(var(--u) * ${y - WALL.height / 2}), 0) scale(${far ? 1 : 1.1})`, layer: far ? 0 : 1, out: false };
  }
  if (style === "edge") {
    const { x, y, w, h } = slotOf(place, "edge");
    return { transform: `translate3d(calc(var(--u) * ${x * EDGE}), calc(${EDGE_ROW} * ${y}), 0)`, layer: far ? 0 : 1, out: false, width: u(w * EDGE), height: `calc(${EDGE_ROW} * ${h})` };
  }
  return { transform: `translate3d(0, calc(${REEL} * ${place}), 0)`, layer: 0, out: false };
}

/** Reel moves its pages together. The last one is lower, where the next game would have been. */
export const reelStyle = (selected: number, count: number) => `translateY(calc(${REEL} * ${-selected} + var(--u) * ${count > 1 && selected === count - 1 ? 108 : 0}))`;

/** Tilt moves the wall, and not each cover: one thing to animate instead of all of them. */
export function wallStyle(selected: number, count: number, leap: boolean) {
  const { x, y } = wallShift(selected, count);
  return { transform: `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${y}), 0) rotate(${WALL.lean}deg)`, ...(leap && { transition: "none" }) };
}

/** Edge moves its pages together too. */
export const pagesStyle = (selected: number, leap: boolean) => ({ transform: `translate3d(calc(var(--u) * ${-1280 * pageOf(selected, "edge")}), 0, 0)`, ...(leap && { transition: "none" }) });

interface CardProps {
  item: TileItem;
  transform: string;
  layer: number;
  /** Unset where all cards are one size. */
  width?: string;
  height?: string;
  /** Off the screen, but still moving there. */
  out: boolean;
  /** Tilt and Edge have covers; the others have wide art. */
  wide: boolean;
  /** Comes after the selected one. */
  after: boolean;
  selected: boolean;
  focused: boolean;
  onPress: (key: string) => void;
}

export const Card = memo(function Card({ item, transform, layer, width, height, out, wide, after, selected, focused, onPress }: CardProps) {
  return (
    <div className="sh-tile" data-key={item.key} data-selected={selected} data-focus={focused} data-after={after} data-out={out} style={{ transform, zIndex: layer, width, height }} onClick={() => onPress(item.key)}>
      {focused && <Ring />}
      <div className="pn-card">
        {item.game ? <Cover game={item.game} art={wide ? "banner" : "cover"} /> : <Icon name={item.icon ?? "library"} />}
      </div>
      {/* Not in the card, which cuts what is in it: a fade in there needs a mask on every frame. */}
      <div className="cu-dim" />
      <div className="cu-low" />
      <div className="pn-name">{item.label}</div>
    </div>
  );
});

const stack = ".sh-stage[data-style=stack]";
const tilt = ".sh-stage[data-style=tilt]";
const reel = ".sh-stage[data-style=reel]";
const edge = ".sh-stage[data-style=edge]";
const launching = ".sh-stage[data-launching=true]";
const slide = "transform .26s cubic-bezier(.2,.7,.3,1)";

/** Added after the Curtain style's own. */
export const PANORAMA_CSS = `
/* The blurred art is over the sharp art, and fades to show it when a game starts. */
.pn-soft { position: absolute; inset: 0; transition: opacity .3s; }
.pn-soft canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.pn-soft::after { content: ""; position: absolute; inset: 0; background: rgba(var(--sh-shade), .58); }
${launching} .pn-soft { opacity: 0; }

/* Cards have an order of their own, which must not put them over the menu. */
.sh-row { isolation: isolate; }
:is(${stack}, ${tilt}, ${reel}, ${edge}) .sh-tile { transition: ${slide}, opacity .2s; }
.pn-card { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; display: grid; place-items: center; background: linear-gradient(145deg, rgb(var(--sh-glow)), rgb(var(--sh-shade))); transition: transform .4s ease-out; }
.pn-card ~ :is(.cu-dim, .cu-low) { border-radius: inherit; }
.pn-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; }
.pn-card svg { width: ${u(110)}; height: ${u(110)}; }
.pn-card > span { padding: ${u(24)}; font-size: ${u(30)}; line-height: 1.15; text-align: center; overflow-wrap: anywhere; }
.pn-name { display: none; }
.sh-tile[data-out=true] { opacity: 0; pointer-events: none; }
:is(${stack}, ${tilt}, ${reel}, ${edge}) .sh-tile::before { display: block; z-index: 1; border-width: ${u(4)}; }
${launching} :is(.pn-card, .pn-name) { transition: transform .4s ease-out; }
.sh-stage:is([data-style=stack], [data-style=tilt], [data-style=reel], [data-style=edge])[data-launching=true] .sh-tile { opacity: 0; transition: opacity .25s; }
.pn-floor { position: absolute; left: 0; right: 0; bottom: 0; height: ${u(400)}; pointer-events: none; background: linear-gradient(180deg, transparent, rgba(var(--sh-shade), .94) 75%); transition: opacity .2s; }

/* Stack. The name is under the cards, so there is less room for it. */
${stack} .sh-tile { top: ${u(100)}; left: 0; width: ${u(STACK_WIDTH)}; height: calc(100cqh - ${u(336)}); border-radius: ${u(20)}; transform-origin: 100% 50%; box-shadow: 0 ${u(12)} ${u(32)} rgba(0,0,0,.4); }
${stack} .sh-tile::before { border-radius: ${u(26)}; }
/* The menu is clear of the cards, and its shade would darken their tops. */
${stack} .sh-top::before, ${stack} .cu-low { display: none; }
${stack} :is(.cu-info, .xb-launch) { bottom: ${u(76)}; }
${stack}[data-footer=false] :is(.cu-info, .xb-launch) { bottom: ${u(56)}; }
${stack} :is(.cu-info, .xb-launch) .sh-logo { height: ${u(84)}; }
${stack} :is(.cu-info, .xb-launch) .sh-title { -webkit-line-clamp: 1; }
${stack} .cu-info { width: ${u(847)}; }
${stack}[data-launching=true] .sh-tile[data-selected=true] .pn-card { transform: scale(1.25); }

/* Tilt */
${tilt} .sh-row { transform-origin: 0 0; transition: ${slide}, opacity .2s; will-change: transform; }
${tilt} .sh-tile { top: 0; left: 0; width: ${u(WALL.width)}; height: ${u(WALL.height)}; border-radius: ${u(18)}; transform-origin: 50% 50%; box-shadow: 0 ${u(12)} ${u(32)} rgba(0,0,0,.45); }
${tilt} .sh-tile::before { border-radius: ${u(24)}; }
${tilt} .pn-card img { object-position: 50% 50%; }
${tilt} .cu-low { display: none; }
${tilt} .cu-dim { background: rgba(var(--sh-shade), .52); }
${launching} .pn-floor { opacity: 0; }

${reel} .sh-slide { transition: ${slide}, opacity .2s; }
/* Reel. The name is on the page itself, and the next game's is at the top of what shows of it. */
${reel} .sh-tile { top: ${u(24)}; left: ${u(24)}; width: ${u(1232)}; height: calc(${REEL} - ${u(14)}); border-radius: ${u(24)}; }
${reel} .sh-tile::before { inset: 0; border-radius: ${u(24)}; }
${reel} .pn-name { display: block; position: absolute; left: ${u(45)}; right: ${u(45)}; top: ${u(26)}; font-size: ${u(28)}; line-height: ${u(38)}; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(6)} #000; opacity: 0; transition: opacity .15s; }
${reel} .sh-tile[data-after=true] .pn-name { opacity: 1; }
${reel} :is(.cu-info, .xb-launch) { bottom: ${u(200)}; }
${reel}[data-end=true] :is(.cu-info, .xb-launch) { bottom: ${u(92)}; }

/* Edge. Covers fill the screen. Steam's footer covers the bottom, so rows end just under its top, even when it is thin (42 units and not 60). */
${edge} { --ed-row: calc((100cqh - ${u(42)}) / ${PAGES.edge.rows}); }
${edge}[data-footer=false] { --ed-row: calc(100cqh / ${PAGES.edge.rows}); }
${edge} .sh-row { transition: ${slide}, opacity .2s; will-change: transform; }
${edge} .sh-tile { top: 0; left: 0; }
${edge} .sh-tile::before { inset: 0; border-width: ${u(5)}; border-radius: 0; }
${edge} .pn-card img { object-position: 50% 50%; }
${edge} .cu-low { display: none; }
${edge} .cu-dim { background: rgba(var(--sh-shade), .34); }
/* The name and facts are one line on a plate, to hide as little of the covers as possible. */
${edge} .cu-info { left: ${u(28)}; bottom: ${u(76)}; width: auto; max-width: ${u(1224)}; }
${edge}[data-footer=false] .cu-info { bottom: ${u(28)}; }
.cu-plate { display: flex; align-items: center; gap: ${u(14)}; height: ${u(46)}; padding: 0 ${u(20)}; border-radius: ${u(23)}; background: rgba(var(--sh-shade), .86); white-space: nowrap; }
.cu-plate b { font-size: ${u(22)}; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
.cu-plate .sh-meta { flex: none; height: auto; margin: 0; }
`;
