// The Gallery look: portrait covers and little else. "shelf" keeps the selected game in the middle, over its art, and goes round
// so that there are games at both sides.
// "banner" has the art sharp, with the covers along the bottom. Home.tsx does the work; this is only layout. Sizes are in u() units.
import type { Settings } from "../settings";
import type { Battery } from "../steam/hooks";
import type { Game } from "../steam/library";
import type { Profile } from "../steam/profile";
import type { ReactNode } from "react";
import * as format from "./format";
import { Icon } from "./icons";
import type { TileSpot, TopItem } from "./parts";
import { u } from "./styles";

type Layout = Settings["galleryLayout"];

const SHELF = { big: 224, small: 208, gap: 18 };
const BANNER = { big: 164, small: 152, gap: 13, left: 48 };
/** Covers are 2:3. */
const tall = (width: number) => width * 1.5;

/** Units from one cover to the next. */
export const galleryPitch = (layout: Layout) => (layout === "shelf" ? SHELF.small + SHELF.gap : BANNER.small + BANNER.gap);
/** Whole covers that fit in the banner's row, which stands still. The shelf moves instead, so it has no such number. */
export const galleryShown = (layout: Layout) => (layout === "shelf" ? 0 : 7);
/** Covers to draw at each side of the selected one on the shelf: those on screen, and one ready to slide in. */
export const SHELF_REACH = 4;

/** Degrees. The outer edge of a cover is the near one. */
const TURN = 20;

export function gallerySpot(layout: Layout, index: number, selected: number, first: number, angled: boolean): TileSpot {
  const { big, small } = layout === "shelf" ? SHELF : BANNER;
  const start = layout === "shelf" ? 640 - big / 2 + (index - selected) * galleryPitch(layout) : BANNER.left + (index - first) * galleryPitch(layout);
  return { x: start + (index > selected ? big - small : 0), scale: index === selected ? 1 : small / big, turn: angled ? Math.sign(selected - index) * TURN : undefined };
}

interface TopProps {
  profile?: Profile;
  items: TopItem[];
  /** The focused button, or -1. */
  focused: number;
  children: ReactNode;
}

/** Everything in one pill at the right. For the other looks, with "Floating menus": this look has its own bar. */
export function PillTop({ profile, items, focused, children }: TopProps) {
  return (
    <div className="sh-top">
      {items.map(({ icon, label, open }, i) => (
        <div key={icon} className="gl-icon" role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          <Icon name={icon} />
          <span>{label}</span>
        </div>
      ))}
      {children}
      {profile?.avatar && <img className="gl-avatar" src={profile.avatar} alt="" />}
    </div>
  );
}

interface BarProps extends Omit<TopProps, "children"> {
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

/** Under the selected cover on the shelf, or over the row in the banner. A note takes the place of the facts. */
export function GalleryInfo({ game, title, note }: { game?: Game; title: string; note: string }) {
  const detail = note || !game ? note
    : !game.installed ? "Not installed"
    : game.recentPlaytime ? `${format.playtime(game.recentPlaytime)} in the last 2 weeks`
    : format.lastPlayed(game.lastPlayed);
  return (
    <div className="gl-info">
      <div key={game?.appid ?? title}>
        <b>{title}</b>
        <div>{detail}</div>
      </div>
    </div>
  );
}

const shelf = ".sh-stage[data-layout=shelf]";
const banner = ".sh-stage[data-layout=banner]";

/** The pill, for the other looks: see floating.ts. */
export const BAR_CSS = `
/* Translucent, not a live blur of what is behind it, which would slow the home. */
.sh-top { top: ${u(14)}; left: auto; right: ${u(20)}; height: ${u(46)}; gap: ${u(5)}; padding: 0 ${u(6)}; border-radius: ${u(23)}; background: rgba(var(--sh-shade), .62); box-shadow: inset 0 0 0 ${u(1)} rgba(255,255,255,.14), 0 ${u(4)} ${u(16)} rgba(0,0,0,.22); }
.gl-icon { position: relative; width: ${u(36)}; height: ${u(36)}; border-radius: 50%; display: grid; place-items: center; color: rgba(255,255,255,.86); }
.gl-icon svg { width: ${u(24)}; height: ${u(24)}; stroke-width: 2.1; }
/* The name of the selected button, in a small pill of its own. */
.gl-icon span { position: absolute; top: ${u(45)}; left: 50%; transform: translateX(-50%); padding: 0 ${u(11)}; border-radius: ${u(13)}; background: rgba(var(--sh-shade), .86); font-size: ${u(16)}; line-height: ${u(26)}; font-weight: 600; white-space: nowrap; opacity: 0; z-index: 1; }
.gl-icon[data-focus=true] { background: var(--sh-focus); color: var(--sh-on-focus); }
.gl-icon[data-focus=true] span { color: var(--sh-text); opacity: 1; }
.sh-status { margin: 0 ${u(10)}; gap: ${u(16)}; font-size: ${u(19)}; font-weight: 600; }
.sh-battery { color: inherit; font-size: inherit; }
.gl-avatar { width: ${u(32)}; height: ${u(32)}; border-radius: 50%; object-fit: cover; }
`;

export const GALLERY_CSS = `
.sh-top { top: ${u(18)}; left: ${u(24)}; right: ${u(24)}; height: ${u(52)}; gap: ${u(8)}; font-size: ${u(24)}; font-weight: 600; font-variant-numeric: tabular-nums; text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.6); }
.gl-me { flex: none; width: ${u(48)}; height: ${u(48)}; margin: 0 ${u(18)} 0 ${u(3)}; border-radius: ${u(6)}; object-fit: cover; box-shadow: 0 0 0 ${u(3)} var(--sh-focus), 0 ${u(3)} ${u(12)} rgba(0,0,0,.5); }
.gl-button { position: relative; flex: none; width: ${u(44)}; height: ${u(44)}; border-radius: 50%; display: grid; place-items: center; }
.gl-button svg { width: ${u(29)}; height: ${u(29)}; stroke-width: 2.2; filter: drop-shadow(0 ${u(1)} ${u(3)} rgba(0,0,0,.6)); }
.gl-button span { position: absolute; top: ${u(50)}; left: 50%; transform: translateX(-50%); font-size: ${u(17)}; line-height: ${u(22)}; white-space: nowrap; opacity: 0; }
.gl-button[data-focus=true] { background: var(--sh-focus); color: var(--sh-on-focus); }
.gl-button[data-focus=true] svg { filter: none; }
.gl-button[data-focus=true] span { color: var(--sh-text); opacity: 1; }
.gl-battery { flex: none; display: flex; align-items: center; gap: ${u(8)}; margin-left: ${u(12)}; }
.gl-battery svg { width: ${u(34)}; height: ${u(18)}; }

.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), transparent 20%, transparent 40%, rgba(var(--sh-shade), .88) 68%, rgb(var(--sh-shade))); }
/* Sharp art on the shelf: darker behind the row, so that the covers stand out. */
${shelf} .sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .5), rgba(var(--sh-shade), .3) 25%, rgba(var(--sh-shade), .4) 55%, rgba(var(--sh-shade), .9) 80%, rgb(var(--sh-shade))); }
/* The blurred art is over the sharp art, and fades to show it when a game starts. */
.gl-soft { position: absolute; inset: 0; transition: opacity .3s; }
.gl-soft canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sh-in .25s ease-out both; }
.gl-soft::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(var(--sh-shade), .6), rgba(var(--sh-shade), .42) 45%, rgba(var(--sh-shade), .78)); }
.sh-stage[data-launching=true] .gl-soft { opacity: 0; }

/* Measured up from the bottom of the screen. Steam's footer covers the last 60 units. */
${shelf} { --gl-tiles: calc(50cqh - ${u(160)}); --gl-width: ${u(SHELF.big)}; --gl-height: ${u(tall(SHELF.big))}; }
${banner} { --gl-tiles: ${u(78)}; --gl-width: ${u(BANNER.big)}; --gl-height: ${u(tall(BANNER.big))}; }
${banner}[data-footer=false] { --gl-tiles: ${u(36)}; }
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
${banner} .gl-info { left: ${u(BANNER.left)}; right: ${u(BANNER.left)}; bottom: calc(var(--gl-tiles) + var(--gl-height) + ${u(20)}); }
.sh-stage[data-launching=true] .gl-info { opacity: 0; }

.xb-launch { position: absolute; left: ${u(BANNER.left)}; bottom: ${u(96)}; animation: sh-in .3s .1s ease-out both; }
.sh-stage[data-footer=false] .xb-launch { bottom: ${u(48)}; }
`;
