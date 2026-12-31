// The Library's "List" style: names in a column, and the selected game's art and facts beside them. Names need no
// art, so moving through a long list loads nothing until the selection rests. The names and the bar behind the selected one
// are in one element that moves. Library.tsx has the tabs and buttons, and wall.ts the places.
import { memo } from "react";
import { PLAIN_COLOURS } from "../home/palettes";
import { Backdrop, GameFacts, Logo } from "../home/parts";
import { u } from "../home/styles";
import type { Game, Group } from "../steam/library";
import { coverRange, LIST } from "./wall";

export interface Row {
  key: string;
  name: string;
  /** At the right of the name. */
  note?: string;
  faint?: boolean;
}

const ListRow = memo(function ListRow({ id, name, note, faint, index, gone, selected, onPress }: Omit<Row, "key"> & { id: string; index: number; gone: boolean; selected: boolean; onPress: (key: string) => void }) {
  return (
    <div className="ll-row" role="button" aria-label={name} data-gone={gone} data-selected={selected} data-faint={faint && !selected} style={{ top: u(index * LIST.pitch) }} onClick={() => onPress(id)}>
      <b>{name}</b>
      {note && <span>{note}</span>}
    </div>
  );
});

interface ListProps {
  /** Changes with the list, so that another one starts in its place and does not slide there. */
  list: string;
  rows: Row[];
  selected: number;
  first: number;
  onPress: (key: string) => void;
}

export function List({ list, rows, selected, first, onPress }: ListProps) {
  const [from, to] = coverRange(first, rows.length, LIST);
  return (
    <div className="lb-wall">
      <div key={list} className="ll-list" style={{ transform: `translate3d(0, ${u(-first * LIST.pitch)}, 0)` }}>
        {rows.length > 0 && <div className="ll-bar" style={{ transform: `translate3d(0, ${u(selected * LIST.pitch)}, 0)` }} />}
        {rows.slice(from, to).map(({ key, ...row }, i) => <ListRow key={key} id={key} {...row} index={from + i} gone={from + i < first} selected={from + i === selected} onPress={onPress} />)}
      </div>
    </div>
  );
}

/** The art behind waits this long for the selection to settle, in every style. */
export const ART_WAIT_MS = 80;
export const ListArt = ({ game }: { game?: Game }) => <div className="ll-art"><Backdrop game={game} wait={ART_WAIT_MS} /></div>;

/** About the game the selection rests on, or the collection. */
export function ListInfo({ game, group, note }: { game?: Game; group?: Group; note?: string }) {
  if (!game && !group) return null;
  return (
    <div key={game?.appid ?? group?.id} className="ll-info">
      <div className="sh-logo">{game ? <Logo game={game} /> : <div className="sh-title">{group?.name}</div>}</div>
      {game ? <GameFacts game={game} /> : <div className="sh-meta">{note}</div>}
    </div>
  );
}

const EDGE = LIST.left + LIST.w;
const list = ".sh-stage[data-style=list]";
const MOVE = ".18s cubic-bezier(.25,.8,.3,1)";

export const LIST_CSS = `
${list} .lb-back::after { display: none; }
.ll-list { position: absolute; left: ${u(LIST.left)}; top: ${u(LIST.top)}; width: ${u(LIST.w)}; transition: transform ${MOVE}; will-change: transform; }
.ll-bar { position: absolute; left: 0; right: 0; top: 0; height: ${u(LIST.pitch)}; border-radius: ${u(12)}; background: var(--sh-fill, var(--sh-focus)); transition: transform ${MOVE}; }
.ll-row { position: absolute; left: 0; right: 0; height: ${u(LIST.pitch)}; box-sizing: border-box; padding: 0 ${u(18)}; display: flex; align-items: center; gap: ${u(14)}; line-height: ${u(30)}; font-size: ${u(21)}; color: rgb(var(--lb-ink)); white-space: nowrap; transition: opacity .15s; }
.ll-row b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
.ll-row span { flex: none; font-size: ${u(17)}; color: var(--sh-dim); }
.ll-row[data-faint=true] b { color: var(--sh-dim); font-weight: 400; }
.ll-row[data-selected=true] b { font-weight: 700; }
.ll-row[data-selected=true], .ll-row[data-selected=true] span { color: var(--sh-on-fill, var(--sh-on-focus)); }
/* Rows that have gone up, behind the top bar. */
.ll-row[data-gone=true] { opacity: 0; pointer-events: none; }

/* The art, from the list to the right edge. The background colour covers its left edge and top, and a shade is under the logo.
   The shade is dark in every theme, because logos are usually white. */
.ll-art { position: absolute; left: ${u(EDGE)}; right: 0; top: 0; bottom: 0; overflow: hidden; }
.ll-art::after { content: ""; position: absolute; inset: 0; background:
  linear-gradient(90deg, rgb(var(--lb-veil)), rgba(var(--lb-veil), .74) ${u(60)}, rgba(var(--lb-veil), .36) ${u(130)}, rgba(var(--lb-veil), .1) ${u(210)}, rgba(var(--lb-veil), 0) ${u(290)}),
  linear-gradient(180deg, rgba(var(--lb-veil), .95), rgba(var(--lb-veil), .86) ${u(66)}, rgba(var(--lb-veil), .25) ${u(130)}, rgba(var(--lb-veil), 0) ${u(190)}),
  linear-gradient(0deg, rgba(var(--ll-shade), .94), rgba(var(--ll-shade), .72) ${u(190)}, rgba(var(--ll-shade), 0) ${u(430)}); }
${list} { --ll-shade: var(--sh-shade); }
${list}:is([data-theme=dark], [data-theme=oled]) { --ll-shade: ${PLAIN_COLOURS.oled.back}; }
.ll-info { position: absolute; left: ${u(EDGE + 210)}; right: ${u(48)}; bottom: ${u(92)}; color: #fff; animation: sh-in .2s ease-out both; }
.sh-stage[data-footer=false] .ll-info { bottom: ${u(44)}; }
.ll-info .sh-logo { height: ${u(130)}; width: ${u(440)}; }
.ll-info .sh-facts { margin-top: ${u(22)}; gap: ${u(36)}; font-size: ${u(20)}; }
.ll-info .sh-facts svg { color: rgb(var(--sh-accent)); }

/* Only how many there are, under the names. */
${list} .lb-foot { right: auto; width: ${u(EDGE)}; box-sizing: border-box; padding-top: ${u(50)}; padding-left: ${u(LIST.left + 18)}; padding-right: 0; background: linear-gradient(180deg, rgba(var(--lb-veil), 0), rgb(var(--lb-veil)) ${u(44)}); }
${list} .lb-order { max-width: 100%; }
.sh-stage[data-launching=true] .ll-info { opacity: 0; animation: none; }
`;
