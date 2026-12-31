// Our Library, in place of Steam's: a wall of covers, pages of tiles (tiles.tsx) or a list of names (list.tsx), with Steam and non-Steam games together, under
// Steam's own tabs. The selected one can open into wide art. It takes the colours of the chosen look. Where covers go is in wall.ts.
import { Focusable } from "@decky/ui";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useButtons, useLaunch, useSwipe, useWheel } from "../home/controls";
import { openPage, useReturn } from "../home/opening";
import * as format from "../home/format";
import { Icon } from "../home/icons";
import { MOSAIC_CSS, MOSAIC_PITCH } from "../home/mosaic";
import { type Button } from "../home/nav";
import { Backdrop, Cover, Logo, Starting } from "../home/parts";
import { paletteKey, paletteOf, paletteVars } from "../home/palettes";
import { CSS, u } from "../home/styles";
import { libraryStyleOf, SORTS, updateSettings, useSettings } from "../settings";
import { go, playSound } from "../steam/actions";
import { openGameMenu, openMenu } from "../steam/gameMenu";
import { useBattery, useClock, useNeighbourArt, useShelves, useStatusChanges } from "../steam/hooks";
import { achievementsOf, type Game, type Group, type Shelves } from "../steam/library";
import { gameRunning, onLibraryPage, useHiddenFooter, useHiddenTopBar, useSideMenuOpen, useVisible } from "../steam/shell";
import { GRADIENT_CSS } from "../home/gradient";
import { LIBRARY_CSS } from "./css";
import { ART_WAIT_MS, List, LIST_CSS, ListArt, ListInfo } from "./list";
import { Tiles, TILES_CSS, TilesBack, tilesBackground, TilesFoot } from "./tiles";
import { coverRange, COVERS, coverSpot, firstRow, GROUPS, leap, LIST, moveOn, moveTile, ROW_PITCH, rowOf, skip, TILES, tileRange, turnTiles, type Way } from "./wall";

type Tab = keyof Shelves;
/** A tab without `empty` is only there when it has something in it, as in Steam. */
const TABS: { id: Tab; label: string; empty?: string }[] = [
  { id: "installed", label: "All installed", empty: "No games are installed." },
  { id: "deck", label: "Great on Deck" },
  { id: "favorites", label: "Favorites", empty: "No favorites yet. Add one from a game's options." },
  { id: "collections", label: "Collections" },
  { id: "shortcuts", label: "Non-Steam" },
  { id: "all", label: "All games", empty: "There are no games in this library." },
];

interface Place {
  tab: Tab;
  /** The open collection, or "" for the list of them. */
  group: string;
  /** The selected game or collection in each list. */
  focus: Record<string, string>;
}
// Kept outside the component so the place survives a visit to a game's page.
let remembered: Place = { tab: "installed", group: "", focus: {} };
let first = 0;
const listOf = ({ tab, group }: Place) => (tab === "collections" && group ? `collections/${group}` : tab);
const NONE: never[] = [];
/** The orders, where there is little room. */
const SHORT = { recent: "Recent", name: "Name", playtime: "Playtime" };
/** How long the selection rests before the cover opens. Longer than closing takes (css.ts), so one is shut before the next opens. */
const REST_MS = 280;
/** The same before a list shows the game's logo and facts, together with its art. */
const LIST_REST_MS = 150;

const count = (n: number, what: string) => `${n.toLocaleString("en-US")} ${what}${n === 1 ? "" : "s"}`;

function facts(game: Game): string {
  const earned = achievementsOf(game);
  return [
    !game.installed && "Not installed",
    game.playtime > 0 ? format.playtime(game.playtime) : game.installed && format.playtime(0),
    earned && `${Math.floor((earned.unlocked / earned.total) * 100)}% complete`,
    game.shortcut && "Non-Steam",
  ].filter(Boolean).join("  ·  ");
}

interface WallCoverProps {
  game: Game;
  x: number;
  y: number;
  gone: boolean;
  selected: boolean;
  /** Wide art: opening or open, or on its way back. */
  wide?: "open" | "closing";
  onPress: (key: string) => void;
}

const WallCover = memo(function WallCover({ game, x, y, gone, selected, wide, onPress }: WallCoverProps) {
  return (
    <div
      className="lb-cover"
      role="button"
      aria-label={game.name}
      data-gone={gone}
      data-selected={selected}
      data-wide={wide}
      data-installed={game.installed || selected}
      style={{ transform: `translate3d(${u(x)}, ${u(y)}, 0)` }}
      onClick={() => onPress(String(game.appid))}
    >
      <div className="lb-card"><div className="sh-art"><Cover game={game} /></div></div>
      {wide && <div className="lb-open"><div className="lb-clip"><div className="lb-slide"><div className="lb-still"><Cover game={game} art="hero" /></div></div></div></div>}
    </div>
  );
});

interface WallGroupProps {
  group: Group;
  x: number;
  y: number;
  gone: boolean;
  selected: boolean;
  onPress: (key: string) => void;
}

const WallGroup = memo(function WallGroup({ group, x, y, gone, selected, onPress }: WallGroupProps) {
  return (
    <div className="lb-cover lb-group" role="button" aria-label={group.name} data-gone={gone} data-selected={selected} style={{ transform: `translate3d(${u(x)}, ${u(y)}, 0)` }} onClick={() => onPress(group.id)}>
      <div className="lb-card">
        <div className="lb-three">{group.games.slice(0, 3).map((game) => <div key={game.appid} className="sh-art"><Cover game={game} /></div>)}</div>
        <b>{group.name}</b>
        <small>{count(group.games.length, "game")}</small>
      </div>
    </div>
  );
});

export function Library({ onShowSteamLibrary }: { onShowSteamLibrary: () => void }) {
  const settings = useSettings();
  const { look } = settings;
  const palette = paletteOf(settings[paletteKey(settings)]);
  const libraryStyle = libraryStyleOf(settings), listed = libraryStyle === "list", tiled = libraryStyle === "tiles";
  /** The looks that have themes keep them here. The Dock look's dark theme over art is like the looks without any. */
  const theme = look === "mosaic" ? settings.mosaicTheme : look === "dock" && (settings.dockBackground === "plain" || settings.dockTheme !== "dark") ? settings.dockTheme : undefined;
  const root = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  useEffect(() => setDoc(root.current?.ownerDocument ?? null), []);
  const visible = useVisible(doc, onLibraryPage);
  const menuOpen = useSideMenuOpen() && !(settings.floatMenus && settings.floatSides);
  useHiddenTopBar(doc, visible && !menuOpen);
  useHiddenFooter(doc, visible && !menuOpen && !settings.footer);
  const now = useClock(visible);
  const battery = useBattery();

  const [saved, setPlace] = useState(remembered);
  const sort = settings.librarySort ?? settings.sort;
  const shelves = useShelves(sort, saved.tab, visible);
  const tabs = useMemo(() => TABS.filter(({ id, empty }) => empty || shelves?.[id].length), [shelves]);
  /** Where we are, or the nearest place that is still there: a tab can empty, and a collection can be deleted. */
  const settle = (at: Place): Place => {
    if (!shelves) return at;
    if (!tabs.some(({ id }) => id === at.tab)) return { ...at, tab: "installed", group: "" };
    return at.group && !shelves.collections.some(({ id }) => id === at.group) ? { ...at, group: "" } : at;
  };
  const place = settle(saved);
  const { tab } = place;
  const list = listOf(place);
  const opened = tab === "collections" ? shelves?.collections.find(({ id }) => id === place.group) : undefined;
  /** The collections themselves, in place of games. */
  const groups = tab === "collections" && !opened ? shelves?.collections : undefined;
  const games: Game[] = opened ? opened.games : tab === "collections" ? NONE : shelves?.[tab] ?? NONE;
  const keys = useMemo(() => (groups ? groups.map(({ id }) => id) : games.map((game) => String(game.appid))), [groups, games]);
  const grid = listed ? LIST : tiled ? TILES : groups ? GROUPS : COVERS;
  const indexNow = () => Math.max(0, keys.indexOf(remembered.focus[list]));
  const selected = Math.max(0, keys.indexOf(place.focus[list]));
  if (shelves) first = firstRow(first, selected, keys.length, grid);
  const game = games[selected] as Game | undefined;

  const rows = useMemo(() => {
    if (!listed) return NONE;
    return groups ? groups.map(({ id, name, games }) => ({ key: id, name, note: String(games.length) })) : games.map(({ appid, name, installed }) => ({ key: String(appid), name, faint: !installed }));
  }, [listed, groups, games]);

  const items = useMemo(() => (tiled ? games.map((game) => ({ key: String(game.appid), label: game.name, game, faint: !game.installed })) : NONE), [tiled, games]);
  useStatusChanges(tiled ? games.slice(...tileRange(selected, games.length)) : NONE, visible);

  // The wide art waits until the selection rests, so moving along the wall stays calm. Until then the last one closes.
  const [wide, setWide] = useState("");
  const rests = listed ? LIST_REST_MS : settings.libraryWide && !tiled ? REST_MS : 0;
  const here = `${list}:${keys[selected]}`;
  useEffect(() => {
    if (!rests) return setWide("");
    const timer = setTimeout(() => setWide(here), rests);
    return () => clearTimeout(timer);
  }, [here, rests]);
  /** What the list tells about: the last one the selection rested on, so that it changes together with the art. */
  const told = listed ? rows.findIndex(({ key }) => `${list}:${key}` === wide) : -1;

  const { starting, launching, launch, cancel } = useLaunch(root, game, visible, onLibraryPage);
  useReturn(root, game, visible && !!shelves);
  // So that the art behind changes at once, and is there when a game is opened.
  const beside = groups ? NONE : [...new Set([1, -1, grid.columns, -grid.columns])].flatMap((by) => games[selected + by] ?? []);
  useNeighbourArt(beside, true, visible && !launching && !gameRunning());

  const change = (next: Partial<Place>) => setPlace((remembered = { ...settle(remembered), ...next }));
  const select = (index: number) => {
    playSound("move");
    change({ focus: { ...remembered.focus, [list]: keys[index] } });
  };
  /** Choosing the tab we are on leaves an open collection. */
  const show = (next: Tab) => {
    if (next === tab && !opened) return;
    playSound("tab");
    change(next === tab ? { group: "" } : { tab: next });
  };
  const turn = (by: 1 | -1) => {
    const next = tabs[tabs.findIndex(({ id }) => id === tab) + by];
    if (next) show(next.id);
  };
  const open = (group: Group) => {
    playSound("select");
    change({ group: group.id });
  };
  const activate = (target: Game) => {
    if (settings.instantLaunch) return launch(target);
    playSound("select");
    openPage(root.current, target);
  };
  const options = (target?: Game) => {
    playSound("select");
    const anchor = root.current ?? undefined;
    const steams = { label: "Show Steam's Library", run: onShowSteamLibrary };
    if (!target) return openMenu("Library", [steams], anchor);
    const extra = [{ label: "Game page", run: () => openPage(root.current, target) }];
    if (achievementsOf(target)) extra.push({ label: "Achievements", run: () => go.achievements(target) });
    openGameMenu(target, { label: target.installed ? "Play" : "Install", run: () => launch(target) }, [...extra, steams], anchor);
  };

  const chooseOrder = () => {
    playSound("select");
    openMenu("Sort by", SORTS.map(({ data, label }) => ({ label: data === sort ? `${label}  ✓` : label, run: () => updateSettings({ librarySort: data }) })), root.current ?? undefined);
  };

  /** Past everything on screen. */
  const page = (by: 1 | -1) => {
    const next = tiled ? turnTiles(indexNow(), by, keys.length) : skip(indexNow(), by, keys.length, grid);
    if (next !== undefined) select(next);
  };

  const press = (button: Button): boolean => {
    if (!onLibraryPage() || button === "backLeft" || button === "backRight") return false;
    swipe.current?.stop();
    if (launching) {
      if (button === "a") return true; // already on its way
      cancel();
      if (button === "b") return true;
    }
    if (button === "b") return !!opened && (show("collections"), true); // otherwise Steam goes back
    if (button === "x") return groups || chooseOrder(), true;
    if (button === "l1" || button === "r1") return turn(button === "l1" ? -1 : 1), true;
    const at = indexNow(); // the newest, even if two presses arrive before a render
    if (button === "y" || button === "menu") return options(games[at]), true;
    if (button === "a") return groups?.[at] ? open(groups[at]) : games[at] && activate(games[at]), true;
    if (button === "l2" || button === "r2") return page(button === "l2" ? -1 : 1), true;
    const by = listed && (button === "left" ? -1 : button === "right" ? 1 : 0);
    const next = by ? leap(at, by, keys.length, groups || sort === "name" ? rows.map(({ name }) => name) : undefined) : (tiled ? moveTile : moveOn)(at, button as Way, keys.length, grid);
    if (next !== undefined) select(next);
    return true;
  };
  const handlers = useButtons(press);
  const swipe = useSwipe(root, {
    pitch: tiled ? MOSAIC_PITCH : listed ? LIST.pitch : ROW_PITCH,
    paged: tiled,
    vertical: !tiled,
    move: (by) => {
      if (launching || !onLibraryPage()) return false;
      const next = tiled ? turnTiles(indexNow(), by, keys.length) : moveOn(indexNow(), by > 0 ? "down" : "up", keys.length, grid);
      if (next === undefined) return false;
      // The wall follows the finger, so the selection keeps its place on screen.
      first += by;
      select(next);
      return true;
    },
  });

  // One at a time in every style, also where touch goes by rows or pages.
  useWheel(root, settings.trackpadWheel && visible && !launching, onLibraryPage, (by) => {
    const next = indexNow() + by;
    if (launching || !onLibraryPage() || !(next in keys)) return false;
    swipe.current?.stop();
    select(next);
    return true;
  });

  const latestTap = useRef<(key: string) => void>(() => {});
  latestTap.current = (key) => {
    const index = keys.indexOf(key);
    if (index < 0) return;
    if (groups) open(groups[index]), change({ focus: { ...remembered.focus, collections: key } });
    else if (index === selected) activate(games[index]);
    else select(index);
  };
  const tap = useCallback((key: string) => latestTap.current(key), []);

  const verb = groups ? "Open" : !game ? "Select" : starting === game.appid ? "Starting…" : !settings.instantLaunch ? "View game" : game.installed ? "Play" : "Install";
  const [from, to] = coverRange(first, keys.length, grid);
  /** The selected game, or the first of the selected collection: whose art is behind. */
  const shown = game ?? groups?.[selected]?.games[0];
  const background = tiled ? tilesBackground(settings, theme) : undefined;
  const earned = game && achievementsOf(game);
  const order = SORTS.find(({ data }) => data === sort)?.label;
  const tabBar = <>
    <span className="lb-key" role="button" aria-label="Previous list" onClick={() => turn(-1)}>L1</span>
    {tabs.map(({ id, label }) => <div key={id} className="lb-tab" role="button" data-current={id === tab} onClick={() => show(id)}>{label}</div>)}
    <span className="lb-key" role="button" aria-label="Next list" onClick={() => turn(1)}>R1</span>
  </>;
  const status = <div className="sh-status">
    {battery && <span className="sh-battery">{battery.charging ? "⚡ " : ""}{battery.percent}%</span>}
    <span>{format.clock(now, settings.clock24)}</span>
  </div>;
  return (
    <div className="sh-root" data-slim-home="" data-gradient={palette.stops && "library"} ref={root} style={paletteVars(palette)}>
      <style>{CSS + LIBRARY_CSS + (listed ? LIST_CSS : tiled ? MOSAIC_CSS + TILES_CSS : "") + GRADIENT_CSS}</style>
      <Focusable
        {...handlers}
        autoFocus
        noFocusRing
        className="sh-stage"
        data-footer={settings.footer}
        data-theme={theme}
        data-finish={tiled && look === "mosaic" ? settings.mosaicFinish : undefined}
        data-style={libraryStyle}
        data-covered={background === "blurred"}
        data-launching={launching}
        style={{ outline: "none" }}
        onOKActionDescription={verb}
        onSecondaryActionDescription={groups ? undefined : "Sort"}
        onOptionsActionDescription="Options"
      >
        {(launching || (background && background !== "plain")) && <Backdrop game={shown} wait={ART_WAIT_MS} />}
        <div className="sh-shade" />
        {background ? <TilesBack background={background} game={shown} /> : <div className="lb-back">{listed ? <ListArt game={shown} /> : !theme && <Backdrop game={shown} soft wait={ART_WAIT_MS} />}</div>}
        {tiled ? <Tiles list={list} items={items} groups={groups} selected={selected} onPress={tap} /> : listed ? <List list={list} rows={rows} selected={selected} first={first} onPress={tap} /> : <div className="lb-wall">
          {groups?.slice(from, to).map((group, i) => {
            const index = from + i;
            return <WallGroup key={group.id} group={group} {...coverSpot(index, selected, first, false, GROUPS)} gone={rowOf(index, GROUPS) < first} selected={index === selected} onPress={tap} />;
          })}
          {games.slice(from, to).map((item, i) => {
            const index = from + i, key = `${list}:${item.appid}`;
            return <WallCover key={key} game={item} {...coverSpot(index, selected, first, wide === here)} gone={rowOf(index) < first} selected={index === selected} wide={wide !== key ? undefined : wide === here ? "open" : "closing"} onPress={tap} />;
          })}
        </div>}
        {told >= 0 && <ListInfo game={games[told]} group={groups?.[told]} note={groups && count(groups[told].games.length, "game")} />}
        {tiled ? <>
          <div className="sh-top">
            <div className="ms-side">{keys.length > 0 && (groups || opened || (game && (game.playtime > 0 || earned))) && <div className="ms-chip ms-facts">
              {opened && <span className="tl-opened">{opened.name}</span>}
              {groups && <span>{count(groups[selected].games.length, "game")}</span>}
              {!opened && game && game.playtime > 0 && <span>{format.playtime(game.playtime)}</span>}
              {!opened && earned && <span><Icon name="trophy" />{Math.floor((earned.unlocked / earned.total) * 100)}%</span>}
            </div>}</div>
            <div className="ms-title"><span key={here}>{game?.name ?? groups?.[selected]?.name}</span></div>
            <div className="ms-side" data-end="true"><div className="ms-chip">{status}</div></div>
          </div>
          <TilesFoot order={groups ? undefined : SHORT[sort]} selected={selected} count={keys.length} onPage={page} onOrder={groups ? undefined : chooseOrder}>{tabBar}</TilesFoot>
        </> : <div className="lb-bar">
          {tabBar}
          <div className="sh-space" />
          {status}
        </div>}
        {!tiled && keys.length > 0 && <div className="lb-foot">
          {!listed && <div key={here} className="lb-name"><b>{game?.name ?? groups?.[selected]?.name}</b><span>{game ? facts(game) : groups && count(groups[selected].games.length, "game")}</span></div>}
          <div className="lb-order" role={groups ? undefined : "button"} onClick={groups ? undefined : chooseOrder}>{opened ? `${opened.name}  ·  ` : ""}{groups ? count(groups.length, "collection") : count(games.length, "game")}{!groups && `  ·  ${order}`}</div>
        </div>}
        {shelves && !keys.length && <div className="lb-note">{TABS.find(({ id }) => id === tab)?.empty}</div>}
        {launching && game && <div className="xb-launch">
          <div className="sh-logo"><Logo key={game.appid} game={game} /></div>
          <div className="sh-meta"><Starting /></div>
        </div>}
      </Focusable>
    </div>
  );
}
