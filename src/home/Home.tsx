import { Focusable, GamepadButton } from "@decky/ui";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { floating, useSettings } from "../settings";
import { go, play, playSound } from "../steam/actions";
import { openGameMenu, openMenu } from "../steam/gameMenu";
import { useBattery, useClock, useLibrary } from "../steam/hooks";
import { achievementsOf, Game } from "../steam/library";
import { useProfile } from "../steam/profile";
import { onHomePage, useHiddenFooter, useHiddenTopBar, useSideMenuOpen, useVisible } from "../steam/shell";
import { closeCover, showCover } from "./cover";
import * as format from "./format";
import { Icon } from "./icons";
import { Button, focusedIndex, LOOP_LEAST, NavContext, NavState, placesAround, scrollRow, step, Tab, TABS, turnTo, wrap } from "./nav";
import { Backdrop, GameFacts, Logo, PS5_PITCH, ps5Spot, Tile, TileItem, TopItem } from "./parts";
import { paletteKey, paletteOf, paletteVars } from "./palettes";
import { CSS } from "./styles";
import { createSwipe } from "./swipe";
import { CINEMA_CSS, CinemaInfo, CinemaProgress, CINEMA_PITCH, cinemaRange, cinemaSpot } from "./cinema";
import { Dock, DOCK_CSS, DockCaption, DockName, DOCK_PITCH, DOCK_SHOWN, dockSpot } from "./dock";
import { neighbourOf, turnPage } from "./grid";
import { MOSAIC_CSS, MOSAIC_PITCH, MosaicFoot, mosaicRange, mosaicSpot, MosaicTop, Wells } from "./mosaic";
import { FLOAT_BAR_CSS, FLOAT_DOCK_CSS } from "./floating";
import { GALLERY_CSS, GalleryInfo, galleryPitch, galleryShown, gallerySpot, GalleryTop, PillTop, SHELF_REACH } from "./gallery";
import { SHOWN, TileStats, TOP_CSS, XBOX_CSS, XBOX_PITCH, xboxSpot, XboxTop } from "./xbox";

const BUTTONS: Partial<Record<GamepadButton, Button>> = {
  [GamepadButton.DIR_UP]: "up",
  [GamepadButton.DIR_DOWN]: "down",
  [GamepadButton.DIR_LEFT]: "left",
  [GamepadButton.DIR_RIGHT]: "right",
  [GamepadButton.CANCEL]: "b",
  [GamepadButton.BUMPER_LEFT]: "l1",
  [GamepadButton.BUMPER_RIGHT]: "r1",
};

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

/** The Gallery look has the least on screen. */
const GALLERY_TOP: TopItem[] = [...SHORTCUTS, ...TOP_ICONS];

/** As words there is only room for a few. The rest are in Steam's own menu. */
const TEXT_TOP = FULL_TOP.filter(({ icon }) => ["library", "store", "settings", "power"].includes(icon));

interface Card {
  label: string;
  title: string;
  detail: string;
  progress?: number;
  open: () => void;
}

function cardsFor(game: Game, xbox: boolean): Card[] {
  const earned = achievementsOf(game);
  const page = () => go.game(game);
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

export function Home({ onShowSteamHome }: { onShowSteamHome: () => void }) {
  const settings = useSettings();
  const xbox = settings.look === "xbox";
  const cinema = settings.look === "cinema";
  const dock = settings.look === "dock";
  const mosaic = settings.look === "mosaic";
  const gallery = settings.look === "gallery";
  const layout = settings.galleryLayout;
  const shelf = gallery && layout === "shelf";
  const ps5 = !xbox && !cinema && !dock && !mosaic && !gallery;
  /** Steam's places are in a dock under the games. */
  const docked = dock || mosaic;
  /** Tiles that fit, in the looks where the row stands still while the selection moves along it. */
  const shown = xbox ? SHOWN : dock ? DOCK_SHOWN : gallery ? galleryShown(layout) : 0;
  const floats = floating(settings);
  const ownBar = ps5 ? "ps5" : xbox ? settings.xboxBar : docked ? "dock" : gallery ? "gallery" : settings.cinemaBar;
  /** One pill at the right in place of the look's own bar. With tabs, they stay at the left. The dock stays where it is. */
  const float = floats.floatBar && !gallery && ownBar !== "none";
  const bar = float && (ownBar === "xbox" || ownBar === "text") ? "pill" : ownBar;
  /** The Xbox bar, with buttons or words. */
  const xboxBar = bar === "xbox" || bar === "text";
  // The PS5 look can hide parts of its bar. In the Cinema look the bar is whole.
  const media = bar === "ps5" && (!ps5 || settings.media);
  const shortcuts = ps5 ? settings.shortcuts : bar !== "none";
  const showCards = xbox ? settings.xboxBottom === "cards" : ps5 && settings.cards;
  const root = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  useEffect(() => setDoc(root.current?.ownerDocument ?? null), []);

  const visible = useVisible(doc);
  // Steam's bars come back while a side menu is open, or there would be gaps above and below it. A floating one is meant to have them.
  const menuOpen = useSideMenuOpen() && !floats.floatSides;
  useHiddenTopBar(doc, visible && !menuOpen);
  useHiddenFooter(doc, visible && !menuOpen && !settings.footer);
  const now = useClock(visible);
  const battery = useBattery();
  const library = useLibrary(settings, visible);
  const profile = useProfile((xboxBar || docked || gallery || float) && visible);

  const [saved, setNav] = useState(remembered);
  const tabs = bar !== "ps5" ? NO_TABS : media ? TABS : ONLY_GAMES;
  const topItems = bar === "none" ? NO_ITEMS : bar === "text" ? TEXT_TOP : xboxBar || docked ? FULL_TOP : bar === "gallery" || bar === "pill" ? GALLERY_TOP : shortcuts ? [...SHORTCUTS, ...TOP_ICONS] : TOP_ICONS;
  const topCount = tabs.length + topItems.length;
  // Settings can take away the part of the screen that was selected.
  const nav: NavState = {
    ...saved,
    tab: tabs.includes(saved.tab) ? saved.tab : "games",
    zone: (!ps5 && saved.zone === "actions") || ((cinema || docked || gallery) && saved.zone === "cards") || (saved.zone === "top" && !topCount) ? "row" : saved.zone,
    top: Math.max(0, Math.min(saved.top, topCount - 1)),
  };
  remembered = nav;

  // ───── what is on screen ─────
  const rows = useMemo((): Record<Tab, TileItem[]> => {
    const tile = (game: Game): TileItem => ({ key: String(game.appid), label: game.name, game });
    return {
      games: [
        ...(library?.games ?? []).map(tile),
        ...(bar !== "ps5" ? library?.apps ?? [] : []).map(tile),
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
  }, [library, shortcuts, bar]);
  const keys = useMemo(() => ({ games: rows.games.map((t) => t.key), media: rows.media.map((t) => t.key) }), [rows]);

  const tiles = rows[nav.tab];
  const selected = focusedIndex(nav, keys);
  const item = tiles[selected];
  if (shown) firstShown = scrollRow(firstShown, selected, tiles.length, shown);
  const loop = shelf && tiles.length >= LOOP_LEAST;
  if (loop) shelfAt = turnTo(shelfAt, selected, tiles.length);
  const game = item.game;
  const bottom = xbox ? settings.xboxBottom : !cinema || (settings.cinemaBottom === "progress" && tiles.length < 2) ? "none" : settings.cinemaBottom;
  const cards = useMemo(() => (game && showCards ? cardsFor(game, xbox) : []), [game, showCards, xbox]);

  // ───── what buttons do ─────
  const [starting, setStarting] = useState<number>();
  useEffect(() => {
    if (starting === undefined) return;
    // Once Steam has left for its own pages, get Home ready for coming back. If it never comes, the launch failed or was cancelled.
    const timer = setTimeout(() => setStarting(undefined), visible ? 5000 : 2000);
    return () => clearTimeout(timer);
  }, [starting, visible]);
  /** Only the art and the name are on screen. Games that are not installed open Steam's install dialog instead. */
  const launching = !!game?.installed && starting === game.appid;
  // Steam opens its game page and then a loading circle at once, so keep this picture above them.
  useLayoutEffect(() => {
    if (launching && root.current) showCover(root.current, game.gameid);
  }, [launching]);

  const launch = (target: Game) => {
    if (starting === target.appid) return; // already on its way
    setStarting(target.appid);
    playSound("launch");
    void play(target).then((asked) => asked || closeCover());
  };

  const activate = (target: TileItem) => {
    if (!target.game) return playSound("select"), target.open?.();
    if (!settings.instantLaunch) return playSound("select"), go.game(target.game);
    launch(target.game);
  };

  const options = () => {
    playSound("select");
    const anchor = root.current ?? undefined;
    const steamHome = { label: "Show Steam's home", run: onShowSteamHome };
    if (!game) return openMenu(item.label, [steamHome], anchor);
    const extra = [{ label: "Game page", run: () => go.game(game) }];
    if (achievementsOf(game)) extra.push({ label: "Achievements", run: () => go.achievements(game) });
    openGameMenu(game, { label: game.installed ? "Play" : "Install", run: () => launch(game) }, [...extra, steamHome], anchor);
  };

  const context: NavContext = {
    keys,
    tabs,
    topCount,
    dock: docked,
    loop,
    grid: mosaic ? { move: (index, way) => neighbourOf(index, way, tiles.length), page: (index, by) => turnPage(index, by, tiles.length) } : undefined,
    actionCount: !ps5 || !settings.buttons ? 0 : game ? 2 : 1,
    cardCount: cards.length,
  };

  const press = (button: Button): boolean => {
    if (!library || !onHomePage()) return false;
    swipe.current?.stop();
    if (launching) {
      if (button === "a") return true; // already on its way
      setStarting(undefined);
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

  // Steam's Focusable may hold on to its first handlers, so give it ones that never change.
  const latest = useRef(press);
  latest.current = press;
  const handlers = useMemo(() => {
    const on = (find: (event: any) => Button | undefined) => (event: any) => {
      const button = find(event);
      if (!button || !latest.current(button)) return;
      event?.preventDefault?.();
      event?.stopPropagation?.();
    };
    const mapped = on((event) => BUTTONS[event?.detail?.button as GamepadButton]);
    return {
      onGamepadDirection: mapped,
      onButtonDown: mapped,
      onOKButton: on(() => "a"),
      onOptionsButton: on(() => "y"),
      onMenuButton: on(() => "menu"),
    };
  }, []);

  // ───── touch ─────
  const swipe = useRef<ReturnType<typeof createSwipe>>(undefined);
  const pitch = cinema ? CINEMA_PITCH : xbox ? XBOX_PITCH : dock ? DOCK_PITCH : mosaic ? MOSAIC_PITCH : gallery ? galleryPitch(layout) : PS5_PITCH;
  const latestSwipe = useRef({ pitch, paged: mosaic, move: (_by: 1 | -1) => false as boolean });
  latestSwipe.current = {
    pitch,
    paged: mosaic,
    move: (by) => {
      if (!library || launching || !onHomePage()) return false;
      const list = keys[remembered.tab];
      const at = focusedIndex(remembered, keys);
      const next = list[mosaic ? turnPage(at, by, list.length) ?? -1 : loop ? wrap(at + by, list.length) : at + by];
      if (next === undefined) return false;
      // This row normally stands still. Under a finger it moves, and the selection keeps its place on screen.
      if (shown) firstShown += by;
      playSound("move");
      tap({ zone: "row", focus: { ...remembered.focus, [remembered.tab]: next }, action: 0, card: 0 });
      return true;
    },
  };
  // On our own element, because Steam's Focusable may not pass these on.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const control = (swipe.current = createSwipe({
      pitch: () => (latestSwipe.current.pitch * el.clientWidth) / 1280,
      move: (by) => latestSwipe.current.move(by),
      paged: () => latestSwipe.current.paged,
    }));
    const point = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY, time: event.timeStamp });
    const on = <K extends keyof HTMLElementEventMap>(name: K, run: (event: HTMLElementEventMap[K]) => void, capture = false) => {
      el.addEventListener(name, run, capture);
      return () => el.removeEventListener(name, run, capture);
    };
    const off = [
      on("pointerdown", (event) => event.isPrimary && event.button === 0 && control.down(point(event))),
      // Holding the pointer keeps the swipe going when the tile it began on leaves the page.
      on("pointermove", (event) => event.isPrimary && control.drag(point(event)) && !el.hasPointerCapture(event.pointerId) && el.setPointerCapture(event.pointerId)),
      on("pointerup", (event) => event.isPrimary && control.up(point(event))),
      on("pointercancel", () => control.cancel()),
      on("click", (event) => control.takesClick() && (event.stopPropagation(), event.preventDefault()), true),
    ];
    return () => {
      control.stop();
      off.forEach((remove) => remove());
    };
  }, []);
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
  const background = dock ? settings.dockBackground : mosaic ? settings.mosaicBackground : "art";
  const art = !["plain", "dark", "light"].includes(background);
  const empty = library && !library.games.length && nav.tab === "games" ? "No games to show. Change which games appear in Quick Access → Slim Home." : "";
  // Only tiles near the selection exist, however large the library is.
  const [from, to] = cinema ? cinemaRange(selected) : mosaic ? mosaicRange(selected) : shelf ? [selected - SHELF_REACH, selected + SHELF_REACH] : shown ? [firstShown - 2, firstShown + shown + 1] : [selected - 2, selected + 13];
  const places = loop ? placesAround(shelfAt, tiles.length, SHELF_REACH) : tiles.map((_, i) => i).filter((i) => i >= from && i <= to);
  return (
    <div className="sh-root" data-slim-home="" ref={root} style={paletteVars(paletteOf(settings[paletteKey(settings.look)]))}>
      <style>{cinema ? CSS + (xboxBar ? TOP_CSS : "") + CINEMA_CSS : xbox ? CSS + XBOX_CSS : dock ? CSS + DOCK_CSS : mosaic ? CSS + MOSAIC_CSS : gallery ? CSS + GALLERY_CSS : CSS}{float && (docked ? FLOAT_DOCK_CSS : FLOAT_BAR_CSS)}</style>
      <Focusable
        {...handlers}
        autoFocus
        noFocusRing
        className="sh-stage"
        data-footer={settings.footer}
        data-bottom={bottom}
        data-background={background}
        data-theme={mosaic ? settings.mosaicTheme : undefined}
        data-layout={gallery ? layout : undefined}
        data-launching={launching}
        style={{ outline: "none" }}
        onOKActionDescription={nav.zone === "row" ? verb : "Select"}
        onOptionsActionDescription="Options"
      >
        {(art || launching) && <Backdrop game={game} />}
        <div className="sh-shade" />
        {!art && <div className="dk-plain" />}
        {mosaic && art && <div className="ms-over">{background === "blurred" && <Backdrop game={game} soft />}</div>}
        {shelf && settings.galleryBackground === "blurred" && <div className="gl-soft"><Backdrop game={game} soft /></div>}

        {bar === "none" ? null : bar === "gallery" ? <GalleryTop profile={profile} items={topItems} focused={nav.zone === "top" ? nav.top : -1} clock={format.clock(now, settings.clock24)} battery={battery} /> : bar === "pill" || (float && bar === "ps5") ? <>
          {tabs.length > 0 && <div className="sh-top fl-tabs">{tabList}</div>}
          <PillTop profile={profile} items={topItems} focused={nav.zone === "top" ? nav.top - tabs.length : -1}>{status}</PillTop>
        </> : mosaic ? <MosaicTop profile={profile} title={nav.zone === "top" ? topItems[nav.top].label : item.label} note={nav.zone === "top" ? "" : empty || ""}>{status}</MosaicTop> : dock ? <XboxTop profile={profile} items={NO_ITEMS} text={false} focused={-1}>{status}</XboxTop> : xboxBar ? <XboxTop profile={profile} items={topItems} text={bar === "text"} focused={nav.zone === "top" ? nav.top : -1}>{status}</XboxTop> : <div className="sh-top">
          {tabList}
          {shortcuts && SHORTCUTS.map(({ icon, label, open }, i) => (
            <div key={icon} className="sh-tab sh-shortcut" role="button" data-focus={nav.zone === "top" && nav.top === i + tabs.length} onClick={open}>
              <Icon name={icon} />
              {label}
            </div>
          ))}
          <div className="sh-space" />
          {TOP_ICONS.map(({ icon, label, open }, i) => (
            <div key={icon} className="sh-icon" role="button" aria-label={label} data-focus={nav.zone === "top" && nav.top === i + topCount - TOP_ICONS.length} onClick={open}>
              <Icon name={icon} />
            </div>
          ))}
          {status}
        </div>}

        <div className="sh-row" data-away={nav.zone === "actions" || nav.zone === "cards"}>
        {library && places.map((place) => {
          const i = wrap(place, tiles.length);
          const tile = tiles[i];
          return (
            <Tile
              // Going round, a tile that changes sides is a new one, or it would fly across the screen.
              key={`${nav.tab}:${tile.key}:${Math.floor(place / tiles.length)}`}
              item={tile}
              {...(cinema ? cinemaSpot(i, selected) : xbox ? xboxSpot(i, selected, firstShown) : dock ? dockSpot(i, selected, firstShown) : mosaic ? mosaicSpot(i, selected, i === selected && nav.zone === "row") : gallery ? gallerySpot(layout, place, loop ? shelfAt : selected, firstShown, settings.galleryAngled) : ps5Spot(i, selected))}
              selected={i === selected}
              caption={i !== selected ? undefined : xbox && bottom !== "details" ? <b>{name}</b> : dock && tile.game ? <DockCaption game={tile.game} verb={verb} /> : undefined}
              focused={i === selected && nav.zone === "row"}
              onPress={tapTile}
            />
          );
        })}
        {library && bottom === "stats" && tiles.map((tile, i) =>
          i < from || i > to || !tile.game ? null : <TileStats key={tile.key} game={tile.game} x={xboxSpot(i, selected, firstShown).x} selected={i === selected} />,
        )}
        {library && mosaic && <Wells selected={selected} count={tiles.length} />}
        {library && ps5 && <div className="sh-label">{item.label}</div>}
        {library && dock && <DockName key={item.key} name={item.label} x={dockSpot(selected, selected, firstShown).x} />}
        </div>

        {library && mosaic && <MosaicFoot game={game} selected={selected} count={tiles.length} onPage={(by) => latestSwipe.current.move(by)} />}
        {docked && <Dock items={topItems} focused={nav.zone === "top" ? nav.top : -1} />}
        {dock && empty && <div className="dk-note">{empty}</div>}
        {library && gallery && <GalleryInfo game={game} title={item.label} note={empty} />}
        {xbox && cards.length > 0 && <div className="sh-cards">{cardList}</div>}
        {xbox && library && bottom === "details" && <div className="xb-details"><div key={item.key}>
          <b>{name}</b>
          {game && <GameFacts game={game} lastPlayed />}
        </div></div>}
        {xbox && empty && <div className="xb-note">{empty}</div>}
        {library && cinema && <>
          {empty && <div className="cn-note">{empty}</div>}
          <CinemaInfo game={game} title={item.label} icon={item.icon} short={bottom === "details"} verb={verb} launching={launching} onPlay={() => activate(item)} />
          {bottom === "details" && game && <div className="cn-facts"><GameFacts game={game} /></div>}
          {bottom === "progress" && <CinemaProgress index={selected} count={tiles.length} onMove={(by) => tiles[selected + by] && tapTile(tiles[selected + by].key)} />}
        </>}
        {(xbox || docked || gallery) && launching && <div className="xb-launch">
          <div className="sh-logo"><Logo key={game.appid} game={game} /></div>
          <div className="sh-meta">Starting…</div>
        </div>}
        {library && ps5 && <div className="sh-hub">
          <div className="sh-logo">{game ? <Logo key={game.appid} game={game} /> : <div className="sh-title">{item.label}</div>}</div>
          <div className="sh-meta">
            {launching ? "Starting…" : game
              ? [format.lastPlayed(game.lastPlayed), game.installed && game.sizeOnDisk ? format.gigabytes(game.sizeOnDisk) : ""].filter(Boolean).join("  ·  ")
              : empty}
          </div>
          {settings.buttons && <div className="sh-actions">
            <div className="sh-button" role="button" data-focus={nav.zone === "actions" && nav.action === 0} onClick={() => activate(item)}>{verb}</div>
            {game && (
              <div className="sh-button" role="button" aria-label="Options" data-round="true" data-focus={nav.zone === "actions" && nav.action === 1} onClick={options}>
                <Icon name="more" />
              </div>
            )}
          </div>}
          {settings.cards && <div className="sh-cards">{cardList}</div>}
        </div>}
      </Focusable>
    </div>
  );
}
