// "Open cover": our Library, in place of Steam's. A wall of covers with Steam and non-Steam games together, where the selected
// one opens into wide art. It takes the colours of the chosen look. Where covers go is in wall.ts.
import { Focusable } from "@decky/ui";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useButtons, useLaunch, useSwipe } from "../home/controls";
import * as format from "../home/format";
import { type Button } from "../home/nav";
import { Backdrop, Cover, Logo, Starting } from "../home/parts";
import { paletteKey, paletteOf, paletteVars } from "../home/palettes";
import { CSS, u } from "../home/styles";
import { type Settings, useSettings } from "../settings";
import { go, playSound } from "../steam/actions";
import { openGameMenu, openMenu } from "../steam/gameMenu";
import { useBattery, useClock, useLibrary } from "../steam/hooks";
import { achievementsOf, type Game } from "../steam/library";
import { onLibraryPage, useHiddenFooter, useHiddenTopBar, useSideMenuOpen, useVisible } from "../steam/shell";
import { LIBRARY_CSS } from "./css";
import { coverRange, coverSpot, firstRow, moveOn, ROW_PITCH, rowOf, type Way } from "./wall";

type Filter = Settings["source"];
const FILTERS: { id: Filter; label: string; empty: string }[] = [
  { id: "installed", label: "Installed", empty: "No games are installed." },
  { id: "all", label: "All", empty: "There are no games in this library." },
  { id: "favorites", label: "Favorites", empty: "No favorites yet. Add one from a game's options." },
];

// Kept outside the component so the place survives a visit to a game's page.
let remembered: { filter: Filter; focus: Record<Filter, string> } = { filter: "installed", focus: { installed: "", all: "", favorites: "" } };
let first = 0;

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
  /** Under the name of the selected game. */
  detail?: string;
  onPress: (key: string) => void;
}

const WallCover = memo(function WallCover({ game, x, y, gone, selected, detail, onPress }: WallCoverProps) {
  return (
    <div
      className="lb-cover"
      role="button"
      aria-label={game.name}
      data-gone={gone}
      data-selected={selected}
      data-installed={game.installed || selected}
      style={{ transform: `translate3d(${u(x)}, ${u(y)}, 0)` }}
      onClick={() => onPress(String(game.appid))}
    >
      <div className="sh-art"><Cover game={game} /></div>
      {selected && <div className="lb-open"><div className="lb-clip"><div className="lb-slide"><div className="lb-still">
        <Cover game={game} art="banner" />
        <div className="lb-info"><b>{game.name}</b><div>{detail}</div></div>
      </div></div></div></div>}
    </div>
  );
});

export function Library({ onShowSteamLibrary }: { onShowSteamLibrary: () => void }) {
  const settings = useSettings();
  const { look } = settings;
  /** The looks that can have a plain background keep it here. */
  const theme = look === "mosaic" ? settings.mosaicTheme : look === "dock" && settings.dockBackground !== "art" ? settings.dockBackground : undefined;
  const root = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  useEffect(() => setDoc(root.current?.ownerDocument ?? null), []);
  const visible = useVisible(doc, onLibraryPage);
  const menuOpen = useSideMenuOpen() && !(settings.floatMenus && settings.floatSides);
  useHiddenTopBar(doc, visible && !menuOpen);
  useHiddenFooter(doc, visible && !menuOpen && !settings.footer);
  const now = useClock(visible);
  const battery = useBattery();

  const [place, setPlace] = useState(remembered);
  const { filter } = place;
  const library = useLibrary({ source: filter, sort: settings.sort }, visible);
  const games = useMemo(() => (!library ? [] : filter === "favorites" ? library.games : [...library.games, ...library.apps]), [library, filter]);
  const keys = useMemo(() => games.map((game) => String(game.appid)), [games]);
  const indexNow = () => Math.max(0, keys.indexOf(remembered.focus[remembered.filter]));
  const selected = Math.max(0, keys.indexOf(place.focus[filter]));
  if (library) first = firstRow(first, selected, games.length);
  const game = games[selected] as Game | undefined;

  const { starting, launching, launch, cancel } = useLaunch(root, game, visible, onLibraryPage);

  const change = (next: typeof remembered) => setPlace((remembered = next));
  const select = (index: number) => {
    playSound("move");
    change({ ...remembered, focus: { ...remembered.focus, [remembered.filter]: keys[index] } });
  };
  const show = (next: Filter) => {
    if (next === remembered.filter) return;
    playSound("tab");
    change({ ...remembered, filter: next });
  };
  const turn = (by: 1 | -1) => {
    const next = FILTERS[FILTERS.findIndex(({ id }) => id === remembered.filter) + by];
    if (next) show(next.id);
  };
  const activate = (target: Game) => {
    if (settings.instantLaunch) return launch(target);
    playSound("select");
    go.game(target);
  };
  const options = (target?: Game) => {
    playSound("select");
    const anchor = root.current ?? undefined;
    const steams = { label: "Show Steam's Library", run: onShowSteamLibrary };
    if (!target) return openMenu("Library", [steams], anchor);
    const extra = [{ label: "Game page", run: () => go.game(target) }];
    if (achievementsOf(target)) extra.push({ label: "Achievements", run: () => go.achievements(target) });
    openGameMenu(target, { label: target.installed ? "Play" : "Install", run: () => launch(target) }, [...extra, steams], anchor);
  };

  const press = (button: Button): boolean => {
    if (!onLibraryPage()) return false;
    swipe.current?.stop();
    if (launching) {
      if (button === "a") return true; // already on its way
      cancel();
      if (button === "b") return true;
    }
    if (button === "b") return false; // Steam goes back
    if (button === "l1" || button === "r1") return turn(button === "l1" ? -1 : 1), true;
    const at = indexNow(); // the newest, even if two presses arrive before a render
    if (button === "y" || button === "menu") return options(games[at]), true;
    if (button === "a") return games[at] && activate(games[at]), true;
    const next = moveOn(at, button as Way, games.length);
    if (next !== undefined) select(next);
    return true;
  };
  const handlers = useButtons(press);
  const swipe = useSwipe(root, {
    pitch: ROW_PITCH,
    vertical: true,
    move: (by) => {
      if (launching || !onLibraryPage()) return false;
      const next = moveOn(indexNow(), by > 0 ? "down" : "up", games.length);
      if (next === undefined) return false;
      // The wall follows the finger, so the selection keeps its place on screen.
      first += by;
      select(next);
      return true;
    },
  });

  const latestTap = useRef<(key: string) => void>(() => {});
  latestTap.current = (key) => {
    const index = keys.indexOf(key);
    if (index < 0) return;
    if (index === selected) activate(games[index]);
    else select(index);
  };
  const tap = useCallback((key: string) => latestTap.current(key), []);

  const verb = !game ? "Select" : starting === game.appid ? "Starting…" : !settings.instantLaunch ? "View game" : game.installed ? "Play" : "Install";
  const [from, to] = coverRange(first, games.length);
  return (
    <div className="sh-root" data-slim-home="" ref={root} style={paletteVars(paletteOf(settings[paletteKey(look)]))}>
      <style>{CSS + LIBRARY_CSS}</style>
      <Focusable
        {...handlers}
        autoFocus
        noFocusRing
        className="sh-stage"
        data-footer={settings.footer}
        data-theme={theme}
        data-launching={launching}
        style={{ outline: "none" }}
        onOKActionDescription={verb}
        onOptionsActionDescription="Options"
      >
        {launching && <Backdrop game={game} />}
        <div className="sh-shade" />
        <div className="lb-back">{!theme && <Backdrop game={game} soft />}</div>
        <div className="lb-wall">
          {games.slice(from, to).map((item, i) => {
            const index = from + i;
            return <WallCover key={`${filter}:${item.appid}`} game={item} {...coverSpot(index, selected, first)} gone={rowOf(index) < first} selected={index === selected} detail={index === selected ? facts(item) : undefined} onPress={tap} />;
          })}
        </div>
        <div className="lb-bar">
          <span className="lb-key" role="button" aria-label="Previous list" onClick={() => turn(-1)}>L1</span>
          {FILTERS.map(({ id, label }) => <div key={id} className="lb-tab" role="button" data-current={id === filter} onClick={() => show(id)}>{label}</div>)}
          <span className="lb-key" role="button" aria-label="Next list" onClick={() => turn(1)}>R1</span>
          {library && games.length > 0 && <span className="lb-count">{games.length.toLocaleString("en-US")}</span>}
          <div className="sh-space" />
          <div className="sh-status">
            {battery && <span className="sh-battery">{battery.charging ? "⚡ " : ""}{battery.percent}%</span>}
            <span>{format.clock(now, settings.clock24)}</span>
          </div>
        </div>
        {library && !games.length && <div className="lb-note">{FILTERS.find(({ id }) => id === filter)!.empty}</div>}
        {launching && game && <div className="xb-launch">
          <div className="sh-logo"><Logo key={game.appid} game={game} /></div>
          <div className="sh-meta"><Starting /></div>
        </div>}
      </Focusable>
    </div>
  );
}
