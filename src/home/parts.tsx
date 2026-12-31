import { memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { artworkOf, firstLoadable, firstUsable, markBroken, readyImage } from "../steam/artwork";
import { achievementsOf, type Game } from "../steam/library";
import * as format from "./format";
import { Icon, IconName } from "./icons";
import { drawMark, MARK, markSize } from "./marks";
import { askSmall, keptSmall, smallKey } from "./small";
import { TILE, u } from "./styles";

export interface TileItem {
  key: string;
  label: string;
  game?: Game;
  /** Drawn weaker: not installed. */
  faint?: boolean;
  icon?: IconName;
  open?: () => void;
}

export interface TopItem {
  icon: IconName;
  label: string;
  /** For buttons that change a setting, whose label is long: what it is, and what it is on now. A bar of words shows the second only while it is selected. */
  name?: string;
  value?: string;
  open: () => void;
}

/** Where a tile goes: units from the left edge, and its size as a share of the selected tile's. */
export interface TileSpot {
  x: number;
  scale: number;
  /** For looks whose tiles are not all one size: units from the top of the row, and the size. */
  y?: number;
  w?: number;
  h?: number;
  /** Degrees the tile is turned, as a door is. Unset in looks where tiles never turn. */
  turn?: number;
  /** Which art fits the tile's shape. Hero art gets the game's logo over it, "logo" is only that, and "small" is for small squares. */
  art?: "cover" | "wide" | "hero" | "logo" | "small";
}

/** "banner" is hero art without the logo. `onShown` tells which picture was found. */
export function Cover({ game, art = "cover", onShown }: { game: Game; art?: TileSpot["art"] | "banner"; onShown?: (url: string) => void }) {
  const cover = artworkOf(game)[art === "banner" ? "hero" : art === "small" ? "cover" : art];
  const [attempt, setAttempt] = useState(() => firstUsable(cover));
  if (art === "logo") return <Mark game={game} />;
  if (art === "small") return <Small key={smallKey(artworkOf(game))} game={game} />;
  if (attempt >= cover.length) return <span>{game.name}</span>;
  const image = <img src={cover[attempt]} alt="" decoding="async" onLoad={onShown && (() => onShown(cover[attempt]))} onError={() => (markBroken(cover[attempt]), setAttempt(attempt + 1))} />;
  return art === "hero" ? <>{image}<div className="ms-logo"><Logo game={game} /></div></> : image;
}

/** Units across the art of a small tile, inside its frame. */
const SMALL = 136;

/** The cover, until the game's logo on its wide art has been drawn (small.ts). A cover that the user set stays, and so does that of a game without a logo. */
function Small({ game }: { game: Game }) {
  const art = artworkOf(game);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** From before, so it is there at once. */
  const [ready] = useState(() => !!keptSmall(art));
  const [picture, setPicture] = useState(() => keptSmall(art));
  const [wanted, setWanted] = useState(ready);
  const [covered, setCovered] = useState(ready);
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el || !picture) return;
    el.width = el.height = picture.width;
    el.getContext("2d")?.drawImage(picture, 0, 0);
  }, [picture]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current, view = el?.ownerDocument.defaultView;
    if (!wanted || !el || !view) return;
    let cancel = () => {};
    const ask = () => {
      cancel();
      // For the largest small tile, so that one picture serves every size, and a little more, as a tile grows when it is selected.
      const across = el.closest(".sh-stage")?.clientWidth ?? view.innerWidth;
      const size = Math.round((across / 1280) * SMALL * view.devicePixelRatio * 1.07);
      if (size && keptSmall(art)?.width !== size) cancel = askSmall({ art, size, page: el.ownerDocument, near: () => !!el.closest(".ms-page[data-on=true]"), done: setPicture });
    };
    ask();
    // The size changes in a dock.
    view.addEventListener("resize", ask);
    return () => (cancel(), view.removeEventListener("resize", ask));
  }, [wanted]);
  return (
    <div className="ms-small" ref={box}>
      {!covered && <Cover game={game} onShown={(url) => setWanted(!art.chosen.includes(url))} />}
      {picture && <canvas ref={canvas} role="img" aria-label={game.name} data-new={!ready} onAnimationEnd={() => setCovered(true)} />}
    </div>
  );
}

/** Units from one tile to the next. */
export const PS5_PITCH = TILE.small + TILE.gap;

/** The PS5 look keeps the selected tile at the left and moves the row. */
export function ps5Spot(index: number, selected: number): TileSpot {
  const offset = index - selected;
  const pitch = PS5_PITCH;
  return {
    x: TILE.left + (offset <= 0 ? offset * pitch : TILE.big + TILE.gap + 4 + (offset - 1) * pitch),
    scale: offset === 0 ? 1 : TILE.small / TILE.big,
  };
}

interface TileProps extends TileSpot {
  item: TileItem;
  selected: boolean;
  /** Shown over the bottom of the tile. */
  caption?: ReactNode;
  /** What Steam is doing with the game, the same in every look. */
  badge?: string;
  focused: boolean;
  onPress: (key: string) => void;
}

/** The ring around the selected game while the colours of a gradient set travel round it (gradient.ts). Not drawn otherwise. */
export const Ring = () => <i className="sh-ring"><b /></i>;

export const Tile = memo(function Tile({ item, x, y = 0, w, h, turn, art, scale, selected, caption, badge, focused, onPress }: TileProps) {
  // Around the tile's middle, wherever its transform-origin is: --sh-mid is how far up that is from there. Flat tiles list the same steps, or the turn could not be animated.
  const turned = turn === undefined ? "" : ` translate(50%, calc(var(--sh-mid, 0%) * -1)) perspective(calc(var(--u) * 900)) rotateY(${turn}deg) translate(-50%, var(--sh-mid, 0%))`;
  return (
    <div
      className="sh-tile"
      data-key={item.key}
      data-selected={selected}
      data-focus={focused}
      data-faint={item.faint || undefined}
      style={{ transform: `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${y}), 0) scale(${scale})${turned}`, ...(w && { width: u(w), height: u(h ?? w) }) }}
      onClick={() => onPress(item.key)}
    >
      {focused && <Ring />}
      <div className="sh-art">
        {item.game ? <Cover key={`${item.game.appid}${art}`} game={item.game} art={art} /> : art === "logo" ? <span>{item.label}</span> : <Icon name={item.icon ?? "library"} />}
        {caption && <div className="sh-caption">{caption}</div>}
      </div>
      {/* Undoes the tile's scale, so that it is one size on every tile. */}
      {badge && <div className="sh-badge" style={{ transform: `scale(${1 / scale}) translate(${u(8)}, ${u(8)})` }}>{badge}</div>}
    </div>
  );
});

/** The art, blurred, or as `tone`: one colour, the average of all of it. Nothing is read back from the canvas, which art from another site would not allow. Drawn once at a tiny size and stretched, because a CSS blur of the whole screen would be worked out again on every frame. */
function SoftArt({ url, tone, edges, flow }: { url: string; tone: boolean; edges: boolean; flow: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const second = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const el = canvas.current, brush = el?.getContext("2d");
      if (!el || !brush) return;
      if (tone) {
        // In two steps, since one large jump would skip most of the picture. Averages are dull, so bring the colour back.
        const small = el.ownerDocument.createElement("canvas");
        small.width = small.height = 16;
        small.getContext("2d")?.drawImage(image, 0, 0, 16, 16);
        el.width = el.height = 1;
        brush.imageSmoothingQuality = "high";
        brush.filter = "saturate(1.25)";
        return brush.drawImage(small, 0, 0, 1, 1);
      }
      if (flow) {
        // All of the art in a square, so that turning it brings every colour past.
        el.width = el.height = 128;
        brush.filter = "blur(8px)";
        brush.drawImage(image, -16, -16, 160, 160);
        const copy = second.current;
        if (copy) copy.width = copy.height = 128, copy.getContext("2d")?.drawImage(el, 0, 0);
        return;
      }
      if (edges) {
        // Only for the edges: nothing in the middle, where the sharp art under it shows. Cut here, as a CSS mask would be worked out again
        // whenever that art moves. So it has the shape of the screen, with the art placed in it as .sh-back img is.
        const width = (el.width = 128), height = (el.height = Math.round((128 * el.clientHeight) / (el.clientWidth || 1)) || 80);
        const size = Math.max(width / image.naturalWidth, height / image.naturalHeight), w = image.naturalWidth * size, h = image.naturalHeight * size;
        const draw = () => brush.drawImage(image, (width - w) / 2, (height - h) / 5, w, h);
        draw(); // or the blur would fade out at the very edge
        brush.filter = "blur(4px)";
        draw();
        brush.filter = "none";
        brush.globalCompositeOperation = "destination-in";
        const clear = brush.createRadialGradient(0, 0, 0.42, 0, 0, 1);
        clear.addColorStop(0, "transparent");
        clear.addColorStop(1, "#000");
        brush.setTransform(width * 0.5, 0, 0, height * 0.56, width * 0.53, height * 0.35);
        brush.fillStyle = clear;
        return brush.fillRect(-2, -2, 4, 4);
      }
      el.width = 128;
      el.height = Math.max(1, Math.round((128 * image.naturalHeight) / image.naturalWidth));
      brush.filter = "blur(4px)";
      // Past the edges, or they would blur into nothing.
      brush.drawImage(image, -8, -8, el.width + 16, el.height + 16);
    };
    image.src = url;
    return () => void (image.onload = null);
  }, [url, tone, edges, flow]);
  return flow ? <div className="sh-flow"><canvas ref={canvas} /><canvas ref={second} /></div> : <canvas ref={canvas} />;
}

const READY_MS = 50;

/** Waits for the selection to settle, less so for art that is ready, then fades the new art over the old once it is decoded. */
export const Backdrop = memo(function Backdrop({ game, soft, flow = false, wait = 150 }: { game?: Game; soft?: boolean | "tone" | "edges"; flow?: boolean; wait?: number }) {
  const id = game?.appid;
  const [layers, setLayers] = useState<{ key: number; id?: number; url?: string }[]>([]);
  // Coming back to Home, the art is nearly always still in memory. Then it is there from the first frame, without fading in.
  const empty = !layers.length;
  useLayoutEffect(() => {
    const url = empty && game && readyImage(artworkOf(game).hero);
    if (url) setLayers([{ key: 0, id, url }]);
  }, [id]);
  useEffect(() => {
    let cancelled = false;
    let cleanup: ReturnType<typeof setTimeout>;
    const settle = setTimeout(async () => {
      const url = game && (await firstLoadable(artworkOf(game).hero));
      if (cancelled) return;
      setLayers((old) => {
        const top = old[old.length - 1];
        // Art that is still fading in needs what is under it, or the background would show through.
        return top && top.id === id ? old : [...old.slice(-2), { key: (top?.key ?? 0) + 1, id, url }];
      });
      cleanup = setTimeout(() => setLayers((old) => old.slice(-1)), 400);
    }, game && readyImage(artworkOf(game).hero) ? Math.min(wait, READY_MS) : wait);
    return () => {
      cancelled = true;
      clearTimeout(settle);
      clearTimeout(cleanup);
    };
  }, [id]);
  return (
    <div className="sh-back">
      {layers.map(({ key, url }) => (url ? soft ? <SoftArt key={key} url={url} tone={soft === "tone"} edges={soft === "edges"} flow={flow} /> : <img key={key} src={url} alt="" style={key ? undefined : { animationDelay: "-.25s" }} /> : <div key={key} className="sh-blank" />))}
    </div>
  );
});

/** A row of short facts, only to read. Not memoised, because Steam can load achievements after the library. */
export function GameFacts({ game }: { game: Game }) {
  const earned = achievementsOf(game);
  return (
    <div className="sh-facts">
      <div><small>Time played</small>{format.playtime(game.playtime)}</div>
      {earned && <div><small>Completion</small>{Math.floor((earned.unlocked / earned.total) * 100)}%</div>}
      {earned && <div><small>Achievements</small><Icon name="trophy" />{earned.unlocked} of {earned.total}</div>}
      {game.lastPlayed > 0 && <div><small>Last played</small>{format.lastPlayedShort(game.lastPlayed)}</div>}
    </div>
  );
}

/** Under the name while a game starts. The dots show that the Deck has not frozen. */
export const Starting = () => <>Starting<span className="sh-dots"><i /><i /><i /></span></>;

export function Logo({ game }: { game: Game }) {
  const [found, setFound] = useState<{ id: number; url: string | null }>();
  useEffect(() => {
    let cancelled = false;
    void firstLoadable(artworkOf(game).logo).then((found) => !cancelled && setFound({ id: game.appid, url: found ?? null }));
    return () => void (cancelled = true);
  }, [game.appid]);
  // A neighbour's is usually ready, and is then there in the same frame as the selection.
  const url = found?.id === game.appid ? found.url : readyImage(artworkOf(game).logo);
  if (url) return <img src={url} alt={game.name} />;
  return url === null ? <div className="sh-title">{game.name}</div> : null;
}

/** A logo as a tile, or the name of a game that has none. It is drawn once with a soft edge of the opposite brightness, so that black
 * logos can be seen on dark art. A CSS filter would do that again on every frame while the logos move. */
function Mark({ game }: { game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let sizes: ResizeObserver | undefined;
    void firstLoadable(artworkOf(game).logo).then(async (url) => {
      const image = new Image();
      if (url) image.src = url, await image.decode().catch(() => {});
      const el = canvas.current, brush = el?.getContext("2d");
      if (cancelled) return;
      if (!el || !brush || !image.naturalWidth || !image.naturalHeight) return setMissing(true);
      const { width, height } = markSize(image.naturalWidth, image.naturalHeight);
      // Drawn at the size it is shown, and again when that changes, as it does in a dock.
      sizes = new ResizeObserver(() => {
        const unit = (el.clientWidth * (el.ownerDocument.defaultView?.devicePixelRatio ?? 1)) / MARK.width;
        if (!unit) return;
        el.width = Math.round(MARK.width * unit);
        el.height = Math.round(MARK.height * unit);
        brush.imageSmoothingQuality = "high";
        drawMark(brush, image, (MARK.width / 2) * unit, (MARK.height / 2) * unit, width * unit, height * unit, 1.6 * unit);
      });
      sizes.observe(el);
    });
    return () => {
      cancelled = true;
      sizes?.disconnect();
    };
  }, [game.appid]);
  return missing ? <span>{game.name}</span> : <canvas ref={canvas} role="img" aria-label={game.name} />;
}
