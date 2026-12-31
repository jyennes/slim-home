// The Frame style of the List look: the art is in a large rounded window, with a border that takes its colour. The games are a column of small tiles
// at the left, and what is known of the selected one is in the window. Home.tsx does the work; this is only layout, with the
// top bar and the PS5 look's logo and buttons moved into the window. Sizes are in u() units.
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Backdrop, type TileSpot } from "./parts";
import { u } from "./styles";

const TILE = { big: 88, small: 70, left: 24, first: 28 };
/** Units from one tile to the next. */
export const FRAME_PITCH = 86;
/** From the selected tile's top to that of the tile before it, and after it. */
const BEFORE = 95, AFTER = 113;
/** The selection moves down the column this far, and then the column moves. */
const REST = 3;
/** The window. Its height follows the screen's. `gap` is above it, at its right, and under it when Steam's footer is hidden. */
const WINDOW = { left: 136, gap: 20, foot: 76, radius: 32 };
const WIDTH = 1280 - WINDOW.left - WINDOW.gap;
/** Large enough for the window to cover the screen, corners and all. */
const GROW = 1.2;

export function frameSpot(index: number, selected: number): TileSpot {
  const far = index - selected, rest = Math.min(selected, REST);
  const at = TILE.first + (rest && BEFORE + (rest - 1) * FRAME_PITCH);
  if (!far) return { x: TILE.left, y: at, scale: 1 };
  return { x: TILE.left + (TILE.big - TILE.small) / 2, y: far < 0 ? at - BEFORE + (far + 1) * FRAME_PITCH : at + AFTER + (far - 1) * FRAME_PITCH, scale: TILE.small / TILE.big };
}
/** The games to draw: those on screen, and one more at each side. */
export const frameRange = (selected: number) => [selected - REST - 1, selected + 9 - Math.min(selected, REST)];

/** Around the window: the main colour of the art, or the colour set's. */
export const FrameBorder = ({ game, art }: { game?: Game; art: boolean }) => <div className="fr-border">{art && game && <Backdrop game={game} soft="tone" />}</div>;

/** Not memoised, because Steam can load achievements after the library. */
export function FrameStats({ game }: { game: Game }) {
  const earned = achievementsOf(game);
  const share = earned ? Math.floor((earned.unlocked / earned.total) * 100) : 0;
  if (!earned && !game.playtime) return null;
  return (
    <div className="fr-stats"><div key={game.appid}>
      {game.playtime > 0 && <span><b>{format.playtime(game.playtime)}</b>played</span>}
      {earned && <div className="fr-ring" role="img" aria-label={`${share}% of achievements`}>
        <svg viewBox="0 0 38 38" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="19" cy="19" r="16" strokeOpacity=".28" />
          {share > 0 && <circle cx="19" cy="19" r="16" pathLength="100" strokeDasharray={`${share} 101`} />}
        </svg>
        {share}%
      </div>}
    </div></div>
  );
}

/** The window at the size of the screen. */
export const GROWN = `translate(${u(640 - WINDOW.left - WIDTH / 2)}, var(--fr-drop)) scale(${GROW})`;
const launching = ".sh-stage[data-launching=true]";

export const FRAME_CSS = `
.sh-stage { --fr-foot: ${u(WINDOW.foot)}; --fr-drop: ${u((WINDOW.foot - WINDOW.gap) / 2)}; }
.sh-stage[data-footer=false] { --fr-foot: ${u(WINDOW.gap)}; --fr-drop: 0px; }
.fr-border { position: absolute; inset: 0; background: rgb(var(--sh-panel)); }
.fr-border .sh-back { background: none; }
.fr-border canvas { position: absolute; inset: 0; width: 100%; height: 100%; animation: sh-in .3s ease-out both; }
/* Every border is dark enough for the tiles to stand out. */
.fr-border .sh-back::after { content: ""; position: absolute; inset: 0; background: rgba(12,12,16,.52); }

/* The art and its shade are the window. When a game starts it grows from its middle to that of the screen. */
.sh-stage > .sh-back, .sh-shade { inset: ${u(WINDOW.gap)} auto auto ${u(WINDOW.left)}; width: ${u(WIDTH)}; height: calc(100cqh - ${u(WINDOW.gap)} - var(--fr-foot)); border-radius: ${u(WINDOW.radius)}; overflow: hidden; }
.sh-shade { background: linear-gradient(180deg, rgba(var(--sh-shade), .62), transparent 25%), linear-gradient(20deg, rgba(var(--sh-shade), .88) 4%, transparent 54%), linear-gradient(0deg, rgba(var(--sh-shade), .5), transparent 34%); transition: transform .45s cubic-bezier(.3,.7,.2,1); }
.sh-stage > .sh-back { transition: transform .45s cubic-bezier(.3,.7,.2,1); }
${launching} > :is(.sh-back, .sh-shade) { transform: ${GROWN}; transition: transform .45s cubic-bezier(.3,.7,.2,1); }

.sh-top { top: ${u(38)}; left: ${u(WINDOW.left + 28)}; right: ${u(WINDOW.gap + 34)}; }
.sh-tab { opacity: .8; text-shadow: 0 ${u(1)} ${u(5)} rgba(0,0,0,.7); }

.sh-row[data-away=true] { opacity: 1; }
.sh-tile { top: 0; width: ${u(TILE.big)}; height: ${u(TILE.big)}; border-radius: ${u(22)}; }
/* The longest badge is as wide as a small tile, so it sits over the corner. */
.sh-badge { margin: ${u(-12)} 0 0 ${u(-12)}; }

.sh-hub { left: ${u(WINDOW.left + 44)}; right: auto; width: ${u(700)}; bottom: calc(var(--fr-foot) + ${u(40)}); }
.sh-stage[data-footer=false] .sh-hub { bottom: calc(var(--fr-foot) + ${u(40)}); }
.sh-meta { color: var(--sh-text); font-size: ${u(19)}; }
.sh-actions { margin-top: ${u(18)}; gap: ${u(12)}; }
/* Play is always filled. A ring shows when it is selected. */
.sh-button { min-width: ${u(140)}; display: flex; align-items: center; justify-content: center; gap: ${u(8)}; background: rgba(255,255,255,.22); }
.sh-button:not([data-round=true]) { background: var(--sh-fill, var(--sh-focus)); color: var(--sh-on-fill, var(--sh-on-focus)); font-weight: 700; }
.sh-button:not([data-round=true]):has(svg) { padding: 0 ${u(32)} 0 ${u(22)}; }
.sh-button[data-focus=true] { box-shadow: 0 0 0 ${u(3)} rgb(var(--sh-shade)), 0 0 0 ${u(6)} var(--sh-focus); }

.fr-stats { position: absolute; right: ${u(WINDOW.gap + 44)}; bottom: calc(var(--fr-foot) + ${u(38)}); text-shadow: 0 ${u(1)} ${u(8)} rgba(0,0,0,.8); transition: opacity .2s; }
.fr-stats > div { display: flex; align-items: center; gap: ${u(28)}; animation: sh-in .15s ease-out both; }
.fr-stats span { text-align: right; font-size: ${u(17)}; line-height: ${u(22)}; }
.fr-stats b { display: block; font-size: ${u(25)}; line-height: ${u(30)}; font-weight: 700; }
.fr-ring { position: relative; width: ${u(62)}; height: ${u(62)}; display: grid; place-items: center; font-size: ${u(16)}; font-weight: 700; font-variant-numeric: tabular-nums; }
.fr-ring svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); filter: drop-shadow(0 0 ${u(3)} rgba(0,0,0,.5)); }
${launching} .fr-stats { opacity: 0; }
`;
