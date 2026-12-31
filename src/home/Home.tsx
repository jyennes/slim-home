import { Focusable, GamepadButton } from "@decky/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasBackground, hasBottom } from "../choices";
import { floating, getSettings, updateSettings, useSettings } from "../settings";
import { go, playSound } from "../steam/actions";
import { openGameMenu, openMenu } from "../steam/gameMenu";
import { useBattery, useClock, useLibrary, useNeighbourArt, useStatusChanges } from "../steam/hooks";
import { useNetwork } from "../steam/network";
import { achievementsOf, Game } from "../steam/library";
import { useProfile } from "../steam/profile";
import { statusOf } from "../steam/status";
import { gameRunning, onHomePage, useHiddenFooter, useHiddenTopBar, useSideMenuOpen, useVisible } from "../steam/shell";
import { useButtons, useLaunch, useSwipe, useWheel } from "./controls";
import * as format from "./format";
import { Icon } from "./icons";
import { type Button, focusedIndex, LOOP_LEAST, NavContext, NavState, placesAround, scrollRow, step, Tab, TABS, turnTo, wrap } from "./nav";
import { useRest } from "./moving";
import { openPage, useReturn } from "./opening";
import { Backdrop, GameFacts, Logo, PS5_PITCH, ps5Spot, Starting, Tile, TileItem, TopItem } from "./parts";
import { paletteKey, paletteOf, paletteVars } from "./palettes";
import { ChapterName, CinemaInfo, CinemaProgress, cinemaPitch, cinemaRange, cinemaShown, cinemaSpot, type CinemaStyle } from "./cinema";
import { CurtainInfo, curtainVars, Slice, WIDE_REACH } from "./curtain";
import { Dock, DockCaption, DockName, dockPitch, DOCK_SHOWN, dockSpot, DockStatus } from "./dock";
import { FRAME_PITCH, FrameBorder, frameRange, frameSpot, FrameStats } from "./frame";
import { neighbourOf, pageOf, pageRange, pageStyle, turnPage, zoomBy } from "./grid";
import { lookCSS, styleOf } from "./looks";
import { MOSAIC_PITCH, MosaicFoot, mosaicSpot, MosaicTop, Pages, Preview } from "./mosaic";
import { DECK_REACH, DeckCaption, GalleryInfo, galleryPitch, galleryShown, gallerySpot, GalleryTop, isGallery, SHELF_REACH } from "./gallery";
import { Card, cardSpot, panoramaPitch, reelStyle, wallStyle } from "./panorama";
import { jump, openAt, openWidth, reelMove, sliceAt, sliceRange, sliceShift, stackPlaces, wallLeap, wallMove, wallRange } from "./slices";
import { switchesOf } from "./switches";
import { SHOWN, TileStats, XBOX_PITCH, xboxSpot, XboxTop } from "./xbox";

const SHORTCUTS: TopItem[] = [
  { icon: "library", label: "Library", open: go.library },
  { icon: "store", label: "Store", open: go.store },
];
const TOP_ICONS: TopItem[] = [
  { icon: "search", label: "Search", open: go.search },
  { icon: "settings", label: "Settings", open: go.settings },
  { icon: "power", label: "Power", open: go.power },
];

/** The Xbox top bar has no tabs, so it holds what is in Steam's own menu. */
const FULL_TOP: TopItem[] = [
  ...SHORTCUTS,
  { icon: "friends", label: "Friends", open: go.friends },
  { icon: "screenshots", label: "Media", open: go.screenshots },
  { icon: "downloads", label: "Downloads", open: go.downloads },
  ...TOP_ICONS,
];

/** For the simple bar. */
const SIMPLE_TOP: TopItem[] = [...SHORTCUTS, ...TOP_ICONS];

/** As words there is only room for a few. The rest are in Steam's own menu. */
const TEXT_TOP = FULL_TOP.filter(({ icon }) => ["library", "store", "settings", "power"].includes(icon));

interface Card {
  label: string;
  title: string;
  detail: string;
  progress?: number;
  open: () => void;
}

function cardsFor(game: Game, xbox: boolean, page: () => void): Card[] {
  const earned = achievementsOf(game);
  const cards: Card[] = [
    { label: "Time played", title: format.playtime(game.playtime), detail: game.recentPlaytime ? `${format.playtime(game.recentPlaytime)} in the last 2 weeks` : "In total", open: page },
  ];
  if (earned) {
    const progress = earned.unlocked / earned.total;
    cards.push({ label: "Achievements", title: `${earned.unlocked} of ${earned.total}`, detail: `${Math.floor(progress * 100)}% complete`, progress, open: () => go.achievements(game) });
  }
  // Nothing to add for non-Steam games: Steam only knows how long they were played.
  if (game.reviewPercent) cards.push({ label: "Steam reviews", title: `${game.reviewPercent}% positive`, detail: "See game page", open: page });
  // The PS5 look says this under the logo.
  if (xbox) cards.push({ label: "Last played", title: format.lastPlayedShort(game.lastPlayed), detail: !game.installed ? "Not installed" : game.sizeOnDisk ? `${format.gigabytes(game.sizeOnDisk)} on this device` : "Installed", open: page });
  return cards;
}

const ONLY_GAMES: Tab[] = ["games"];
const NO_TABS: Tab[] = [];
const NO_ITEMS: TopItem[] = [];

// Kept outside the component so focus survives leaving the home and coming back.
let remembered: NavState = { zone: "row", tab: "games", focus: { games: "", media: "" }, top: 0, action: 0, card: 0 };
let firstShown = 0;
/** The selected tile's place on a shelf that goes round. */
let shelfAt = 0;
/** What was last drawn: in which look and list, and the selected place. */
let drawn = { list: "", at: 0 };
/** A row slides this many tiles at most. Further, there would be nothing to see on the way, as only tiles near the selection are drawn. */
const SLIDE_MOST = 5;
/** Without the crumbs of adding fractions, which would make a tile that stays put look moved. */
/** In Steam's footer. The four buttons on the back do the same, where Steam passes them on. */
const ZOOM_HINTS = { [GamepadButton.TRIGGER_LEFT]: "More games", [GamepadButton.TRIGGER_RIGHT]: "Larger tiles" };

const tidy = (n: number) => Math.round(n * 100) / 100;

export function Home({ onShowSteamHome }: { onShowSteamHome: () => void }) {
  const settings = useSettings();
  const xbox = settings.look === "xbox";
  const dock = settings.look === "dock";
  /** Every game is large, and only the ring tells which is selected. */
  const even = dock && settings.dockStyle === "switch2";
  const mosaic = settings.look === "mosaic";
  const curtain = settings.look === "curtain";
  /** Up and down: Frame or Chapter. */
  const listed = settings.look === "list";
  /** Which of its styles the look is in: "" in looks without any. */
  const style = styleOf(settings);
  /** The Cinema look has styles of two kinds, and Chapter is made as those of the first. */
  const gallery = isGallery(style) && style;
  const cinema = (settings.look === "cinema" && !gallery) || style === "chapter" ? (style as CinemaStyle) : false;
  /** The size of the tiles can be changed with the controller. */
  const zooms = mosaic && style === "grid";
  const stack = style === "stack", tilt = style === "tilt", reel = style === "reel";
  const premiere = style === "premiere", chapter = style === "chapter", logos = style === "logos", slant = style === "slant";
  const frame = style === "frame";
  const shelf = style === "shelf";
  const ps5 = !xbox && !cinema && !dock && !mosaic && !gallery && !curtain && !frame;
  /** Steam's places are in a dock under the games. */
  const docked = dock || mosaic;
  /** The style of the pages, in looks where tiles are in pages. */
  const pages = mosaic ? pageStyle(settings) : undefined;
  /** Tiles that fit, in the looks where the row stands still while the selection moves along it. */
  const shown = xbox ? SHOWN : dock ? DOCK_SHOWN : gallery ? galleryShown(gallery) : cinema ? cinemaShown(cinema) : 0;
  const bar = ps5 ? "ps5" : xbox ? settings.xboxBar : docked ? "dock" : curtain ? settings.curtainBar : listed ? settings.listBar : settings.cinemaBar;
  /** The Xbox bar, with buttons or words. */
  const xboxBar = bar === "xbox" || bar === "text";
  // Only the PS5 look has the Media tab, and can hide parts of its bar. In the other looks the same bar never has Media.
  const media = ps5 && settings.media;
  const shortcuts = ps5 ? settings.shortcuts : bar !== "none";
  const showCards = xbox ? settings.xboxBottom === "cards" : ps5 && settings.cards;
  const root = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  useEffect(() => setDoc(root.current?.ownerDocument ?? null), []);

  const visible = useVisible(doc, onHomePage);
  // Steam's bars come back while a side menu is open, or there would be gaps above and below it. A floating one is meant to have them.
  const menuOpen = useSideMenuOpen() && !floating(settings).floatSides;
  useHiddenTopBar(doc, visible && !menuOpen);
  useHiddenFooter(doc, visible && !menuOpen && !settings.footer);
  const now = useClock(visible);
  const battery = useBattery();
  const network = useNetwork(dock && visible);
  const library = useLibrary(settings, visible);
  const profile = useProfile((xboxBar || docked || bar === "simple") && visible);

  const [saved, setNav] = useState(remembered);
  const tabs = bar !== "ps5" ? NO_TABS : media ? TABS : ONLY_GAMES;
  const switches = useMemo(() => (bar === "none" ? NO_ITEMS : switchesOf(settings)), [bar, settings]);
  const steamItems = bar === "none" ? NO_ITEMS : bar === "text" ? TEXT_TOP : xboxBar || docked ? FULL_TOP : bar === "simple" ? SIMPLE_TOP : shortcuts ? [...SHORTCUTS, ...TOP_ICONS] : TOP_ICONS;
  /** Last, so that the others keep their places and colours without them. */
  const topItems = [...steamItems, ...switches];
  const topCount = tabs.length + topItems.length;
  // Settings can take away the part of the screen that was selected.
  const nav: NavState = {
    ...saved,
    tab: tabs.includes(saved.tab) ? saved.tab : "games",
    zone: (!ps5 && !frame && saved.zone === "actions") || ((cinema || docked || gallery || curtain || frame) && saved.zone === "cards") || (saved.zone === "top" && !topCount) ? "row" : saved.zone,
    top: Math.max(0, Math.min(saved.top, topCount - 1)),
  };
  remembered = nav;

  // ───── what is on screen ─────
  const rows = useMemo((): Record<Tab, TileItem[]> => {
    const tile = (game: Game): TileItem => ({ key: String(game.appid), label: game.name, game });
    return {
      games: [
        ...(library?.games ?? []).map(tile),
        ...(ps5 ? [] : library?.apps ?? []).map(tile),
        // Always leaves something to select, and a way to the library when the shortcuts are hidden.
        ...(library?.games.length && shortcuts ? [] : [{ key: "library", label: "Game Library", icon: "library" as const, open: go.library }]),
      ],
      media: [
        { key: "screenshots", label: "Screenshots", icon: "screenshots", open: go.screenshots },
        { key: "downloads", label: "Downloads", icon: "downloads", open: go.downloads },
        { key: "friends", label: "Friends", icon: "friends", open: go.friends },
        ...(library?.apps ?? []).map(tile),
      ],
    };
  }, [library, shortcuts, ps5]);
  const keys = useMemo(() => ({ games: rows.games.map((t) => t.key), media: rows.media.map((t) => t.key) }), [rows]);

  const tiles = rows[nav.tab];
  const selected = focusedIndex(nav, keys);
  const item = tiles[selected];
  if (shown) firstShown = scrollRow(firstShown, selected, tiles.length, shown);
  const open = { at: openAt(selected, tiles.length), width: openWidth(tiles.length) };
  const loop = (shelf && tiles.length >= LOOP_LEAST) || ((premiere || chapter || slant) && tiles.length >= LOOP_LEAST) || (stack && tiles.length > 1);
  if (loop) shelfAt = turnTo(shelfAt, selected, tiles.length);
  /** The selected place, which in a row that goes round is counted without wrapping. */
  const at = loop ? shelfAt : selected;
  const list = [settings.look, style, nav.tab].join();
  /** Too far to slide, or not the same row at all. */
  const leap = drawn.list !== list || (tilt ? wallLeap(drawn.at, at) : pages ? Math.abs(pageOf(drawn.at, pages) - pageOf(at, pages)) > 1 : Math.abs(drawn.at - at) > SLIDE_MOST);
  drawn = { list, at };
  const game = item.game;
  const bottom = xbox ? settings.xboxBottom : !(cinema || gallery) || !hasBottom(style) || tiles.length < 2 ? "none" : listed ? settings.listBottom : settings.cinemaBottom;
  const cards = useMemo(() => (game && showCards ? cardsFor(game, xbox, () => openPage(root.current, game)) : []), [game, showCards, xbox]);

  /** Moving in the looks that are not one row. */
  const grid: NavContext["grid"] = pages ? { move: (index, way) => neighbourOf(index, way, tiles.length, pages), page: (index, by) => turnPage(index, by, tiles.length, pages) }
    : tilt ? { move: (index, way) => wallMove(index, way, tiles.length), page: (index, by) => jump(index, by * 8, tiles.length) }
    : chapter && loop ? { move: (index, way) => (way === "down" ? wrap(index + 1, tiles.length) : way === "up" ? wrap(index - 1, tiles.length) : undefined), page: (index, by) => jump(index, by * 5, tiles.length) }
    : reel || frame || chapter ? { move: (index, way) => reelMove(index, way, tiles.length), page: (index, by) => jump(index, by * 5, tiles.length) }
    : undefined;

  // ───── what buttons do ─────
  const { starting, launching, launch, cancel } = useLaunch(root, game, visible, onHomePage);

  useReturn(root, game, visible && !!library);

  const background = dock ? settings.dockBackground : mosaic ? settings.mosaicBackground : "sharp";
  const art = background !== "plain";
  const soft = !!(cinema || gallery) && hasBackground(style) && (listed ? settings.listBackground : settings.cinemaBackground) === "blurred";
  /** Blurred art is over the sharp art. */
  const covered = (docked && background === "blurred") || soft || (curtain && style !== "curtain");
  // Panorama's covers move enough, and Curtain's art has to stay in line with its open slice.
  const moves = settings.movingBackground && art && !curtain;
  const moving = moves && visible && !launching && !gameRunning();
  const palette = paletteOf(settings[paletteKey(settings)]);
  /** Colours travel round the ring of a gradient set. Not where covers are slanted: turning inside one costs too much. */
  const tints = !!palette.stops && style !== "curtain" && !tilt && !slant;
  const tinting = tints && visible && !launching && !gameRunning();
  const wake = useRest(root, moving || tinting);

  const beside = grid ? (["right", "left", "down", "up"] as const).map((way) => grid.move(selected, way)) : [1, -1].map((by) => (loop ? wrap(selected + by, tiles.length) : selected + by));
  useNeighbourArt(beside.flatMap((at) => (at === undefined ? [] : tiles[at]?.game ?? [])), art || style === "showcase", visible && !launching && !gameRunning());

  const activate = (target: TileItem) => {
    if (!target.game) return playSound("select"), target.open?.();
    if (!settings.instantLaunch) return playSound("select"), openPage(root.current, target.game);
    launch(target.game);
  };

  const options = () => {
    playSound("select");
    const anchor = root.current ?? undefined;
    const steamHome = { label: "Show Steam's home", run: onShowSteamHome };
    if (!game) return openMenu(item.label, [steamHome], anchor);
    const extra = [{ label: "Game page", run: () => openPage(root.current, game) }];
    if (achievementsOf(game)) extra.push({ label: "Achievements", run: () => go.achievements(game) });
    openGameMenu(game, { label: game.installed ? "Play" : "Install", run: () => launch(game) }, [...extra, steamHome], anchor);
  };

  const context: NavContext = {
    keys,
    tabs,
    topCount,
    dock: docked,
    loop,
    grid,
    side: frame || chapter,
    actionCount: !(frame || (ps5 && settings.buttons)) ? 0 : game ? 2 : 1,
    cardCount: cards.length,
  };

  const press = (button: Button): boolean => {
    wake();
    if (zooms && !launching && library && onHomePage() && ["l2", "r2", "backLeft", "backRight"].includes(button)) {
      // From the newest settings, as two presses can arrive before a render.
      const next = zoomBy(getSettings().mosaicZoom, button === "l2" || button === "backLeft" ? -1 : 1);
      if (next) swipe.current?.stop(), playSound("move"), updateSettings({ mosaicZoom: next });
      return true;
    }
    if (button === "x" || button === "l2" || button === "r2" || button === "backLeft" || button === "backRight" || !library || !onHomePage()) return false;
    swipe.current?.stop();
    if (launching) {
      if (button === "a") return true; // already on its way
      cancel();
      if (button === "b") return true;
    }
    const current = remembered; // newest state even if two presses arrive before a render
    const result = step(current, button, context);
    remembered = result.state;
    setNav(result.state);
    if (result.sound) playSound(result.sound);
    const target = tiles[focusedIndex(result.state, keys)] ?? item;
    if (result.event === "tile") activate(target);
    else if (result.event === "action") current.action === 0 ? activate(target) : options();
    else if (result.event === "card") playSound("select"), cards[current.card]?.open();
    else if (result.event === "top") playSound("select"), topItems[current.top - tabs.length]?.open();
    else if (result.event === "options") options();
    return result.handled;
  };

  const handlers = useButtons(press);

  // ───── touch ─────
  const pitch = cinema ? cinemaPitch(cinema) : frame ? FRAME_PITCH : xbox ? XBOX_PITCH : dock ? dockPitch(even) : mosaic ? MOSAIC_PITCH : gallery ? galleryPitch(gallery) : curtain ? panoramaPitch(settings.curtainStyle) : PS5_PITCH;
  const move = (by: 1 | -1): boolean => {
    if (!library || launching || !onHomePage()) return false;
    const list = keys[remembered.tab];
    const at = focusedIndex(remembered, keys);
    const next = list[pages ? turnPage(at, by, list.length, pages) ?? -1 : tilt ? wallMove(at, by > 0 ? "right" : "left", list.length) ?? -1 : loop ? wrap(at + by, list.length) : at + by];
    if (next === undefined) return false;
    // This row normally stands still. Under a finger it moves, and the selection keeps its place on screen.
    if (shown) firstShown += by;
    showTile(next);
    return true;
  };
  const showTile = (key: string) => {
    playSound("move");
    tap({ zone: "row", focus: { ...remembered.focus, [remembered.tab]: key }, action: 0, card: 0 });
  };
  /** The trackpad wheel goes through every game in order, also where touch turns whole pages. */
  const roll = (by: 1 | -1): boolean => {
    if (!library || launching || !onHomePage()) return false;
    const list = keys[remembered.tab];
    const at = focusedIndex(remembered, keys) + by;
    const next = list[loop ? wrap(at, list.length) : at];
    if (next === undefined) return false;
    wake();
    swipe.current?.stop();
    showTile(next);
    return true;
  };
  useWheel(root, settings.trackpadWheel && visible && !launching, onHomePage, roll);
  const swipe = useSwipe(root, { pitch, paged: !!pages, vertical: reel || frame || chapter, move });
  const tap = (patch: Partial<NavState>) => {
    remembered = { ...remembered, ...patch };
    setNav(remembered);
  };
  const latestTap = useRef<(key: string) => void>(() => {});
  latestTap.current = (key) => {
    if (key === item.key) return activate(item);
    playSound("move");
    tap({ zone: "row", focus: { ...nav.focus, [nav.tab]: key }, action: 0, card: 0 });
  };
  const tapTile = useCallback((key: string) => latestTap.current(key), []);

  const verb = !game ? "Open" : starting === game.appid ? "Starting…" : !settings.instantLaunch ? "View game" : game.installed ? "Play" : "Install";
  /** For the Xbox look, which has no Play button to say this on. */
  const name = game && starting === game.appid ? "Starting…" : item.label;
  const status = (
    <div className="sh-status">
      {battery && <span className="sh-battery">{battery.charging ? "⚡ " : ""}{battery.percent}%</span>}
      <span>{format.clock(now, settings.clock24)}</span>
    </div>
  );
  const cardList = cards.map((card, i) => (
    <div key={card.label} className="sh-card" role="button" data-focus={nav.zone === "cards" && nav.card === i} onClick={card.open}>
      <small>{card.label}</small>
      <strong>{card.title}</strong>
      <small>{card.detail}</small>
      {card.progress !== undefined && <div className="sh-bar"><i style={{ transform: `scaleX(${card.progress})` }} /></div>}
    </div>
  ));
  const tabList = tabs.map((tab, i) => (
      <div key={tab} className="sh-tab" data-current={nav.tab === tab} data-focus={nav.zone === "top" && nav.top === i} onClick={() => tap({ tab, zone: "row", action: 0, card: 0 })}>
        {tab === "games" ? "Games" : "Media"}
      </div>
  ));
  const empty = library && !library.games.length && nav.tab === "games" ? "No games to show. Change which games appear in Quick Access → Slim Home." : "";
  // Only tiles near the selection exist, however large the library is.
  const [from, to] = cinema && !shown ? cinemaRange(cinema, selected) : frame ? frameRange(selected) : pages ? pageRange(pages, selected) : style === "curtain" ? sliceRange(selected, tiles.length) : tilt ? wallRange(selected, tiles.length) : reel ? [selected - 2, selected + 2] : shelf ? [selected - SHELF_REACH, selected + SHELF_REACH] : style === "deck" ? [selected - DECK_REACH, selected + DECK_REACH] : shown ? [firstShown - 2, firstShown + shown + 1] : [selected - 2, selected + 13];
  const start = Math.max(0, from);
  const places = stack ? stackPlaces(at, tiles.length) : loop ? placesAround(shelfAt, tiles.length, SHELF_REACH) : Array.from({ length: Math.max(0, Math.min(tiles.length - 1, to) - start + 1) }, (_, i) => start + i);
  /** Where a tile is on the screen. */
  const spotOf = (place: number) => cinema ? cinemaSpot(cinema, place, at, firstShown, settings.cinemaAngled) : frame ? frameSpot(place, selected) : xbox ? xboxSpot(place, selected, firstShown) : dock ? dockSpot(place, selected, firstShown, even) : gallery ? gallerySpot(gallery, place, at, firstShown, settings.cinemaAngled) : ps5Spot(place, selected);
  // The row moves, and tiles have fixed places on it but for those that the selection comes to or leaves. The tile after the selected one shows how far it is.
  const shift = tidy(style === "curtain" ? sliceShift(selected, tiles.length) : curtain || mosaic ? 0 : ((next) => (frame ? next.y ?? 0 : next.x) - (at + 1) * pitch)(spotOf(at + 1)));
  /** Stack, Tilt, Chapter and the pages of Mosaic move in ways of their own. */
  const slides = !mosaic && !stack && !tilt && !chapter;
  const rowStyle = tilt ? wallStyle(selected, tiles.length, leap) : !slides ? undefined
    : { transform: reel ? reelStyle(selected, tiles.length) : frame ? `translateY(calc(var(--u) * ${shift}))` : `translateX(calc(var(--u) * ${shift}))`, ...(leap && { transition: "none" }) };
  const away = nav.zone === "actions" || nav.zone === "cards";
  useStatusChanges(places.flatMap((place) => tiles[wrap(place, tiles.length)].game ?? []), visible);
  return (
    <div className="sh-root" data-slim-home="" data-gradient={palette.stops && settings.look} ref={root} style={paletteVars(palette)}>
      <style>{lookCSS(settings, bar, tints)}</style>
      <Focusable
        {...handlers}
        autoFocus
        noFocusRing
        className="sh-stage"
        data-footer={settings.footer}
        data-bottom={bottom}
        data-switches={switches.length || undefined}
        data-background={background}
        data-theme={dock ? settings.dockTheme : mosaic ? settings.mosaicTheme : undefined}
        data-style={style || undefined}
        data-zoom={zooms ? settings.mosaicZoom : undefined}
        data-bar={dock ? settings.dockBar : undefined}
        data-finish={mosaic ? settings.mosaicFinish : undefined}
        data-end={reel && tiles.length > 1 && selected === tiles.length - 1}
        data-covered={covered}
        data-launching={launching}
        data-color={tints ? (tinting ? "moving" : "paused") : undefined}
        data-moving={moves ? (moving ? "on" : "paused") : undefined}
        style={{ outline: "none", ...(style === "curtain" && curtainVars(open.at, open.width)) }}
        onOKActionDescription={nav.zone === "row" ? verb : "Select"}
        onOptionsActionDescription="Options"
        actionDescriptionMap={zooms ? ZOOM_HINTS : undefined}
      >
        {frame && <FrameBorder game={game} art={settings.frameBorder === "art"} />}
        {(art || launching) && <Backdrop game={game} />}
        {soft && <div className="cn-soft"><Backdrop game={game} soft flow={moves} /></div>}
        <div className="sh-shade" />
        {!art && <div className="dk-plain" />}
        {docked && art && <div className="dk-over">{background === "blurred" ? <Backdrop game={game} soft flow={moves} /> : background === "edges" && <Backdrop game={game} soft="edges" />}</div>}

        {curtain && covered && <div className="pn-soft"><Backdrop game={game} soft /></div>}

        {bar === "none" ? null : bar === "simple" ? <GalleryTop profile={profile} items={topItems} focused={nav.zone === "top" ? nav.top : -1} clock={format.clock(now, settings.clock24)} battery={battery} /> : mosaic ? <MosaicTop profile={profile} title={nav.zone === "top" ? topItems[nav.top].label : item.label} note={nav.zone === "top" ? "" : empty || ""}>{status}</MosaicTop> : dock ? <XboxTop profile={profile} items={NO_ITEMS} text={false} focused={-1}><DockStatus clock={format.clock(now, settings.clock24)} network={network} battery={battery} /></XboxTop> : xboxBar ? <XboxTop profile={profile} items={topItems} text={bar === "text"} focused={nav.zone === "top" ? nav.top : -1}>{status}</XboxTop> : <div className="sh-top">
          {tabList}
          {shortcuts && SHORTCUTS.map(({ icon, label, open }, i) => (
            <div key={icon} className="sh-tab sh-shortcut" role="button" data-focus={nav.zone === "top" && nav.top === i + tabs.length} onClick={open}>
              <Icon name={icon} />
              {label}
            </div>
          ))}
          <div className="sh-space" />
          {[...TOP_ICONS, ...switches].map(({ icon, label, open }, i) => (
            <div key={icon} className="sh-icon" role="button" aria-label={label} data-focus={nav.zone === "top" && nav.top === i + topCount - TOP_ICONS.length - switches.length} onClick={open}>
              <Icon name={icon} />
              {i >= TOP_ICONS.length && <span>{label}</span>}
            </div>
          ))}
          {status}
        </div>}

        <div className={slides ? "sh-row sh-slide" : "sh-row"} data-away={away} style={rowStyle}>
        {library && mosaic && <Pages style={pageStyle(settings)} selected={selected} count={tiles.length}>{(i) => {
          const tile = tiles[i], focused = i === selected && nav.zone === "row";
          return <Tile key={tile.key} item={tile} {...mosaicSpot(pageStyle(settings), i, focused)} selected={i === selected} badge={tile.game && statusOf(tile.game)} focused={focused} onPress={tapTile} />;
        }}</Pages>}
        {library && !mosaic && places.map((place) => {
          const i = wrap(place, tiles.length);
          const tile = tiles[i];
          if (stack || tilt || reel) {
            return <Card key={`${nav.tab}:${tile.key}:${Math.floor(place / tiles.length)}`} item={tile} {...cardSpot(settings.curtainStyle, place, at)} wide={!tilt} after={place > at} selected={place === at} focused={place === at && nav.zone === "row"} onPress={tapTile} />;
          }
          if (chapter) return <ChapterName key={`${nav.tab}:${tile.key}:${Math.floor(place / tiles.length)}`} item={tile} far={place - at} badge={tile.game && statusOf(tile.game)} onPress={tapTile} />;
          if (curtain) return <Slice key={`${nav.tab}:${tile.key}`} item={tile} x={sliceAt(i, selected, tiles.length) - shift} width={open.width} first={!i} selected={i === selected} near={Math.abs(i - selected) <= WIDE_REACH} focused={i === selected && nav.zone === "row"} onPress={tapTile} />;
          const spot = spotOf(place);
          return (
            <Tile
              // Going round, a tile that changes sides is a new one, or it would fly across the screen.
              key={`${nav.tab}:${tile.key}:${Math.floor(place / tiles.length)}`}
              item={tile}
              {...spot}
              {...(frame ? { y: tidy((spot.y ?? 0) - shift) } : { x: tidy(spot.x - shift) })}
              selected={i === selected}
              caption={i !== selected ? undefined : style === "deck" && tile.game ? <DeckCaption game={tile.game} /> : xbox && bottom !== "details" ? <b>{name}</b> : dock && !even && tile.game ? <DockCaption game={tile.game} verb={verb} /> : undefined}
              badge={tile.game && !(logos && i === selected) ? statusOf(tile.game) : undefined}
              focused={i === selected && nav.zone === "row"}
              onPress={tapTile}
            />
          );
        })}
        {library && bottom === "stats" && places.map((i) => {
          const { key, game } = tiles[i];
          return game && <TileStats key={key} game={game} x={tidy(spotOf(i).x - shift)} selected={i === selected} />;
        })}
        </div>
        {/* What stands still while the row moves. */}
        <div className="sh-row" data-away={away}>
        {library && style === "showcase" && <Preview item={item} onPress={tapTile} />}
        {library && ps5 && <div className="sh-label">{item.label}</div>}
        {library && dock && <DockName key={item.key} name={even ? name : item.label} x={dockSpot(selected, selected, firstShown, even).x} />}
        </div>

        {library && mosaic && <MosaicFoot style={pageStyle(settings)} game={game} selected={selected} count={tiles.length} onPage={move} />}
        {docked && <Dock items={topItems} ring={even} focused={nav.zone === "top" ? nav.top : -1} />}
        {dock && empty && <div className="dk-note">{empty}</div>}
        {library && gallery && <GalleryInfo game={game} title={item.label} note={empty} logo={style === "deck"} />}
        {tilt && <div className="pn-floor" />}
        {library && curtain && <CurtainInfo game={game} status={game && statusOf(game)} title={item.label} note={empty} />}
        {xbox && cards.length > 0 && <div className="sh-cards">{cardList}</div>}
        {xbox && library && bottom === "details" && <div className="xb-details"><div key={item.key}>
          <b>{name}</b>
          {game && <GameFacts game={game} />}
        </div></div>}
        {xbox && empty && <div className="xb-note">{empty}</div>}
        {library && cinema && <>
          {empty && <div className="cn-note">{empty}</div>}
          <CinemaInfo style={cinema} game={game} title={item.label} icon={item.icon} verb={verb} status={(chapter || logos) && game ? statusOf(game) : undefined} focused={nav.zone === "row"} launching={launching} onPlay={() => activate(item)} />
        </>}
        {library && bottom === "progress" && <CinemaProgress index={selected} count={tiles.length} loop={loop} onMove={(by) => { const next = tiles[loop ? wrap(selected + by, tiles.length) : selected + by]; if (next) tapTile(next.key); }} />}
        {(xbox || docked || gallery || curtain) && launching && game && <div className="xb-launch">
          <div className="sh-logo"><Logo key={game.appid} game={game} /></div>
          <div className="sh-meta"><Starting /></div>
        </div>}
        {library && frame && game && <FrameStats game={game} />}
        {library && (ps5 || frame) && <div className="sh-hub">
          <div className="sh-logo">{game ? <Logo key={game.appid} game={game} /> : <div className="sh-title">{item.label}</div>}</div>
          <div className="sh-meta">
            {launching ? <Starting /> : game
              ? [format.lastPlayed(game.lastPlayed), ps5 && game.installed && game.sizeOnDisk ? format.gigabytes(game.sizeOnDisk) : ""].filter(Boolean).join("  ·  ")
              : empty}
          </div>
          {(frame || settings.buttons) && <div className="sh-actions">
            <div className="sh-button" role="button" data-focus={nav.zone === "actions" && nav.action === 0} onClick={() => activate(item)}>{frame && game && <Icon name="play" />}{verb}</div>
            {game && (
              <div className="sh-button" role="button" aria-label="Options" data-round="true" data-focus={nav.zone === "actions" && nav.action === 1} onClick={options}>
                <Icon name="more" />
              </div>
            )}
          </div>}
          {ps5 && settings.cards && <div className="sh-cards">{cardList}</div>}
        </div>}
      </Focusable>
    </div>
  );
}
