// The Xbox look: one row of games along the bottom, round buttons in the middle of the top bar, and
// nothing over the art between them. Home.tsx does the work; this is only layout. Sizes are in u() units.
import type { ReactNode } from "react";
import type { Profile } from "../steam/profile";
import { Icon } from "./icons";
import type { TileSpot, TopItem } from "./parts";
import { u } from "./styles";

const TILE = { big: 204, small: 116, gap: 18, left: 69 };
/** Whole tiles that fit across the screen: one big, the rest small. */
export const SHOWN = 8;

/** The row stands still while the selection moves along it, so a place depends on the first tile shown. */
export function xboxSpot(index: number, selected: number, first: number): TileSpot {
  return {
    x: TILE.left + (index - first) * (TILE.small + TILE.gap) + (index > selected ? TILE.big - TILE.small : 0),
    scale: index === selected ? 1 : TILE.small / TILE.big,
  };
}

interface TopProps {
  profile?: Profile;
  items: TopItem[];
  /** The focused button, or -1. */
  focused: number;
  children: ReactNode;
}

export function XboxTop({ profile, items, focused, children }: TopProps) {
  return (
    <div className="sh-top">
      <div className="xb-side">
        {profile?.avatar && <img className="xb-avatar" src={profile.avatar} alt="" />}
        {profile && <span className="xb-name">{profile.name}</span>}
      </div>
      {items.map(({ icon, label, open }, i) => (
        <div key={icon} className="xb-button" role="button" aria-label={label} data-focus={focused === i} onClick={open}>
          <Icon name={icon} />
          <span>{label}</span>
        </div>
      ))}
      <div className="xb-side" data-end="true">{children}</div>
    </div>
  );
}

export const XBOX_CSS = `
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .78), transparent 26%, transparent 48%, rgba(var(--sh-shade), .82)); }

.sh-top { top: ${u(36)}; left: ${u(TILE.left)}; right: ${u(TILE.left)}; height: ${u(48)}; }
.xb-side { flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: ${u(12)}; }
.xb-side[data-end=true] { justify-content: flex-end; }
.xb-avatar { flex: none; width: ${u(42)}; height: ${u(42)}; border-radius: 50%; object-fit: cover; }
.xb-name { font-size: ${u(19)}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 ${u(1)} ${u(4)} #000; }
.xb-button { position: relative; flex: none; width: ${u(46)}; height: ${u(46)}; border-radius: 50%; display: grid; place-items: center; background: rgba(var(--sh-shade), .6); }
.xb-button svg { width: ${u(25)}; height: ${u(25)}; }
.xb-button span { position: absolute; top: ${u(56)}; left: 50%; transform: translateX(-50%); font-size: ${u(18)}; line-height: ${u(22)}; white-space: nowrap; text-shadow: 0 ${u(1)} ${u(4)} #000; opacity: 0; }
.xb-button[data-focus=true] { box-shadow: 0 0 0 ${u(3)} var(--sh-focus), 0 0 ${u(14)} rgba(var(--sh-accent), .6); }
.xb-button[data-focus=true] span { opacity: 1; }

/* Steam's footer covers the bottom 60 units. Tiles grow up from a shared bottom edge. */
.sh-tile { top: auto; bottom: ${u(96)}; width: ${u(TILE.big)}; height: ${u(TILE.big)}; border-radius: ${u(9)}; transform-origin: 0 100%; }
.sh-stage[data-footer=false] .sh-tile { bottom: ${u(48)}; }
.sh-tile::before { border-width: ${u(4)}; border-radius: ${u(14)}; box-shadow: 0 0 ${u(14)} rgba(var(--sh-accent), .6); }
.sh-art { position: relative; }
/* Names of games without art. Small tiles are shrunk, and the selected one has its caption. */
.sh-art > span { font-size: ${u(26)}; }
.sh-tile[data-selected=true] .sh-art > span { visibility: hidden; }
.sh-art .sh-caption { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(9)} ${u(11)}; background: rgba(0, 0, 0, .74); text-align: left; animation: sh-in .2s ease-out both; }
.sh-caption b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: ${u(19)}; line-height: ${u(23)}; font-weight: 400; }
.xb-note { position: absolute; left: ${u(TILE.left)}; bottom: ${u(330)}; font-size: ${u(20)}; text-shadow: 0 ${u(1)} ${u(4)} #000; }
`;
