// The Library's "Tiles" style, to go with the Tiile U look (mosaic.tsx): the same framed tiles, pages and paper, but every
// tile is one size, so that a page shows more, and the tabs are where the dock is. With another look it takes that look's colours.
// Library.tsx has the tabs' work and the buttons, and wall.ts has moving between tiles.
import { ART_WAIT_MS } from "./list";
import { memo, type ReactNode, useEffect, useState } from "react";
import { PAGE_COLUMNS } from "../home/grid";
import { CELL, LEFT, PITCH } from "../home/mosaic";
import { Backdrop, Cover, Tile, type TileItem } from "../home/parts";
import { u } from "../home/styles";
import type { Settings } from "../settings";
import type { Game, Group } from "../steam/library";
import { statusOf } from "../steam/status";
import { TILES, tilePage, tileRange } from "./wall";

/** Behind the tiles: as chosen for the Tiile U look, plain in another look's theme, and otherwise its soft art. */
export const tilesBackground = (settings: Settings, theme?: string): Settings["mosaicBackground"] => (settings.look === "mosaic" ? settings.mosaicBackground : theme ? "plain" : "blurred");

export function TilesBack({ background, game }: { background: Settings["mosaicBackground"]; game?: Game }) {
  return background === "plain" ? <div className="dk-plain" /> : <div className="dk-over">{background === "blurred" && <Backdrop game={game} soft wait={ART_WAIT_MS} />}</div>;
}

/** Tiles stand still, and all of them move together to turn a page. One by one, a new page's would be in place before the old ones had gone. */
const spot = (index: number) => ({
  x: LEFT + (tilePage(index) * PAGE_COLUMNS + (index % PAGE_COLUMNS)) * PITCH,
  y: Math.floor((index % TILES.page) / PAGE_COLUMNS) * PITCH,
});
/** How long a page takes to turn. */
const TURN_MS = 280;
const GROWN = 1 + 10 / CELL;
const at = ({ x, y }: { x: number; y: number }, scale = 1) => ({ width: u(CELL), height: u(CELL), transform: `translate3d(${u(x)}, ${u(y)}, 0) scale(${scale})` });

const GroupTile = memo(function GroupTile({ group, x, y, selected, onPress }: { group: Group; x: number; y: number; selected: boolean; onPress: (key: string) => void }) {
  return (
    <div className="sh-tile tl-group" role="button" aria-label={group.name} data-focus={selected} style={at({ x, y }, selected ? GROWN : 1)} onClick={() => onPress(group.id)}>
      <div className="sh-art">
        <div className="tl-four">{group.games.slice(0, 4).map((game) => <div key={game.appid}><Cover game={game} /></div>)}</div>
        <b><span>{group.name}</span></b>
      </div>
    </div>
  );
});

interface TilesProps {
  list: string;
  items: TileItem[];
  groups?: Group[];
  selected: number;
  onPress: (key: string) => void;
}

export function Tiles({ list, items, groups, selected, onPress }: TilesProps) {
  const count = groups?.length ?? items.length;
  const page = tilePage(selected);
  // Pages still on their way out stay until the turn is over, or a few quick ones would leave a hole. Never more than two.
  const [rested, setRested] = useState(page);
  useEffect(() => {
    const timer = setTimeout(() => setRested(page), TURN_MS + 60);
    return () => clearTimeout(timer);
  }, [page]);
  const near = tileRange(selected, count);
  const from = Math.max(0, Math.min(near[0], Math.max(rested, page - 2) * TILES.page));
  const to = Math.min(count, Math.max(near[1], (Math.min(rested, page + 2) + 1) * TILES.page));
  const places = Array.from({ length: to - from }, (_, i) => from + i);
  /** The empty places on a last page that is not full. */
  const last = count ? (tilePage(count - 1) + 1) * TILES.page : 0;
  const wells = to === count ? Array.from({ length: last - count }, (_, i) => count + i) : [];
  return (
    <div className="sh-row tl-pages" key={list} style={{ transform: `translate3d(${u(-page * PAGE_COLUMNS * PITCH)}, 0, 0)` }}>
      {places.map((i) => {
        const place = spot(i);
        if (groups) return <GroupTile key={groups[i].id} group={groups[i]} {...place} selected={i === selected} onPress={onPress} />;
        const item = items[i];
        return <Tile key={item.key} item={item} {...place} w={CELL} h={CELL} art="cover" scale={i === selected ? GROWN : 1} selected={i === selected} focused={i === selected} badge={item.game && statusOf(item.game)} onPress={onPress} />;
      })}
      {wells.map((i) => <div key={`well${i}`} className="ms-well" style={at(spot(i))} />)}
    </div>
  );
}

interface FootProps {
  /** The tabs, with L1 and R1 around them. */
  children: ReactNode;
  order?: string;
  selected: number;
  count: number;
  onOrder?: () => void;
  onPage: (by: 1 | -1) => void;
}

/** In the dock's place: the tabs, then the order and which page this is. */
export function TilesFoot({ children, order, selected, count, onOrder, onPage }: FootProps) {
  return (
    <div className="ms-foot">
      <div className="ms-chip tl-tabs">{children}</div>
      {(order || count > TILES.page) && count > 0 && <div className="ms-chip tl-order">
        {order && <span role="button" onClick={onOrder}>{order}</span>}
        {count > TILES.page && <>
          <i className="lb-key" role="button" aria-label="Previous page" onClick={() => onPage(-1)}>L2</i>
          <b>{tilePage(selected) + 1} / {tilePage(count - 1) + 1}</b>
          <i className="lb-key" role="button" aria-label="Next page" onClick={() => onPage(1)}>R2</i>
        </>}
      </div>}
    </div>
  );
}

export const TILES_CSS = `
.dk-over canvas { animation-duration: .15s; }
.tl-pages { transition: transform ${TURN_MS}ms cubic-bezier(.2,.7,.3,1), opacity .2s; will-change: transform; }
.sh-tile[data-faint=true]:not([data-focus=true]) .sh-art img { opacity: .5; }
.ms-foot { gap: ${u(12)}; justify-content: space-between; }
.tl-tabs { flex: none; padding: 0 ${u(8)}; gap: ${u(2)}; font-size: ${u(17)}; }
.tl-tabs .lb-tab { padding: 0 ${u(12)}; border-radius: ${u(17)}; line-height: ${u(34)}; }
/* Never as wide as to push the tabs: the order gives way. */
.tl-order { padding: 0 ${u(8)} 0 ${u(16)}; }
.tl-order > span:last-child { padding-right: ${u(8)}; }
.tl-order > :is(b, i) { flex: none; font-style: normal; }
.ms-foot .lb-key { padding: 0 ${u(8)}; font-size: ${u(15)}; background: rgba(var(--ms-ink), .09); }
.tl-order { font-size: ${u(17)}; gap: ${u(10)}; font-variant-numeric: tabular-nums; }
.tl-order span { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--sh-dim); }
/* The open collection's name, in place of the facts. */
.ms-side .tl-opened { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* A collection: four of its covers, with its name over them. */
.tl-group .sh-art { color: #fff; }
.tl-four { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: ${u((CELL - 8) / 2)}; border-radius: ${u(15)}; overflow: hidden; }
.tl-four > div { overflow: hidden; }
.tl-four img { border-radius: 0; }
.tl-group b { position: absolute; left: 0; right: 0; bottom: 0; padding: ${u(34)} ${u(10)} ${u(8)}; border-radius: 0 0 ${u(15)} ${u(15)}; background: linear-gradient(0deg, rgba(0,0,0,.92), rgba(0,0,0,.72) 55%, transparent); font-size: ${u(16)}; line-height: ${u(19)}; }
.sh-row .tl-group b span { padding: 0; font: inherit; line-height: inherit; text-align: left; overflow: hidden; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
`;
