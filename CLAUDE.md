# Slim Home

A Decky Loader plugin that replaces Steam's Home on a Steam Deck with a small console-style screen (PS5, Xbox, Cinema, Switch Dock, Tiile U or Spotlight look; in code and saved settings the last three are `dock`, `mosaic` and `gallery`), and restyles Steam's game page to match. Speed and simplicity come first: no feature that slows the home, no bundled console logos, sounds or fonts.

## Commands
- `npm run preview`: the real plugin code in a browser at http://127.0.0.1:5178 with a pretend Steam (`preview/`). Options: `?games=2000`, `?games=0`, `?broken`, `?brokenlibrary`, `?nofavorites`, `?nocollections`, `?update`, `?testupdate`, `?offline`, `?steammenu`, `?menucrash`, `?renamed`, `?renamedmenus`, `?launch` (Steam opens its own pages on launch, as a Deck does; also `=cancel`, `=ask`, `=slow`, `=silent`). In the console, `sideMenu(1)`, `sideMenu(2)` and `sideMenu(0)` open and close Steam's menus.
- `npm test`, `npm run typecheck`
- `npm run package`: checks, builds and zips to `out/`.

## Where things are
- `src/steam/`: everything that touches Steam. These are undocumented globals that any Steam update can change, so guard every read (`attempt`) and keep Steam access out of other folders.
- `src/home/nav.ts`: controller navigation as a pure function. Change it together with `tests/nav.test.ts`.
- `src/home/swipe.ts`: touch scrolling for every look, without React. Change it together with `tests/swipe.test.ts`. The listeners are on our own root element, not on Steam's `Focusable`.
- `src/home/Home.tsx`, `styles.ts`: layout. Sizes are in `u()` units, 1/1280 of the screen width.
- `src/home/xbox.tsx`: the Xbox look's layout and styles, added after `styles.ts`. All looks share `Home.tsx` and `nav.ts`.
- `src/home/cinema.tsx`: the Cinema look. The selected game is the background and the first card, and the next games follow it.
- `src/home/dock.tsx`: the Dock look. The top bar's items are in a dock under the row (`dock` in `nav.ts`). Its background is game art, or plain dark or light; the art is loaded only when a game starts if it is plain.
- `src/home/mosaic.tsx`: the Mosaic look. Pages of tiles in different sizes, with the dock from `dock.tsx` under them. Its theme (light, dark, OLED) and background (plain, blurred or sharp art) are separate, so check every pair. `src/home/grid.ts` has the places of tiles and moving between them (`grid` in `nav.ts`); change it together with `tests/grid.test.ts`.
- `src/home/gallery.tsx`: the Gallery look, inspired by the Float theme (which has no licence: copy nothing from it). Two layouts: `shelf` keeps the selected game in the middle and loops (`loop`, `turnTo` and `placesAround` in `nav.ts`), so neither side is empty; `banner` stands still. The shelf's art is blurred or sharp. Its top bar is its own; `PillTop` is the bar other looks get from `floating.ts`. The blur is a tiny canvas drawn once (`SoftArt`), never a CSS `filter` or `backdrop-filter`.
- `src/home/cover.ts`: keeps a copy of Home's launch art above Steam's game page and loading circle. `src/steam/launch.ts` decides when it goes; change it together with `tests/launch.test.ts`. A press while it is up must only remove it, never reach Steam, because a question may be behind it. `src/home/SteamLaunch.tsx` puts up the same cover for games that Steam's own buttons start: Play on its game page (as when "Launch games instantly" is off), Play in its game menu, and its own Library. The cover loads missing art itself, because our Library is closed as soon as Steam changes the page.
- `src/library/`: our Library ("Wall library", off by default), in place of Steam's. A wall of covers under Steam's own tabs (`readShelves` in `src/steam/library.ts`). It opens on everything installed, Steam and non-Steam together; empty tabs are left out. Opening the selected cover into wide art is a setting, off by default, and waits until the selection rests. `wall.ts` has the places of covers and moving between them; change it together with `tests/wall.test.ts`. `src/LibrarySwitch.tsx` falls back to Steam's own Library if ours fails, and shows it when asked for in a game's options. Keep that working.
- `src/home/controls.ts`: controller buttons, touch and starting a game, shared by Home and the Library.
- `src/home/palettes.ts`: colour sets. Each look remembers its own. Tests enforce contrast.
- `src/gamepage/`: CSS and L1 / R1 to switch games, over Steam's own game page, using Decky's list of Steam class names. If any name is missing it does nothing. Never rebuild that page.
- `src/menus/`: the "Floating menus" setting: Steam's sidebars (Steam menu, Quick Access, the list in Steam's settings) and options menu as rounded cards in the colour set, also inspired by Float (copy nothing from it). Read its parts with `floating` in `settings.ts`. Find parts by Steam's ids and roles (`#MainNavMenuContainer`, `[role=menu]`, `#QuickAccess-Menu`, `#Footer`), because newer Steam no longer lists most class names; the options menu and settings list still need names, and keep Steam's style without them. Style Steam's real layout: the space around a card is a clear border, so the outside size that Steam sets and animates stays the same. Never cut cards out with `clip-path`, which cuts into what is inside. Check against Steam's real CSS (`SteamDatabase/SteamTracking`, `ClientExtracted/steamui`), but never copy it into this repository. The running game's panels copy the Steam menu's class names, so tell the two apart (`AppRunningControls`). The Steam menu and Quick Access are in windows of their own (`src/steam/windows.ts`). "Thin top and bottom bars" (`thinBarsCSS`) is separate: Steam measures its footer, and `--basicui-header-height` moves pages under the top bar. While a game runs, Quick Access has a `#header` and `#Footer` of its own, which the floating card hides. `src/home/floating.ts` puts Gallery's bar in the other looks.
- `src/update/`: finds GitHub releases and opens Decky's update prompt.
- `src/handover.ts`: lets a new version take over the screen, and settings that are open, straight after an update. The route patch is added once and never removed, because Steam can redraw between the old version stopping and the new one starting. The Library route is patched only while our Library is on, because other plugins (such as TabMaster) patch it too. Keep the registry shape.
- `src/HomeSwitch.tsx`: falls back to Steam's own home if ours fails. Keep that working.

## Rules learned on a real Deck
- Steam's window is 854x534 CSS pixels there, so its button bar covers the bottom 60 units. Check 1280x800 and 1280x720.
- Steam keeps the home mounted under other pages; use `useVisible` / `onHomePage` before doing work or handling input.
- Animate only `transform` and `opacity`, and draw only tiles near the selection.
- Settings: titled sections, no tabs. Colour sits under Look, and each look keeps its own. Toggles for one look only go in that look's options; anything the looks share goes in Home (which games), Playing games (starting one, and its page) or Bars and menus. The Library page has its own section. While Slim Home is off, only its switch, Updates and Support show.
- Steam no longer uses webpack, so older plugin lookups fail. `src/steam/gameMenu.tsx` finds the game menu with Decky's `findVar`.
- Steam's footer bar is `#Footer` in Steam's window; hide it with `visibility` so Steam's keyboard can still measure it.
- Steam sizes the Steam menu and Quick Access to fit between its top bar and footer, so show both while either menu is open (`useSideMenuOpen`), except with floating sidebars, which are meant to have gaps.
- Steam's `Focusable` can keep its first handlers, so pass stable ones that read a ref.

## Releasing
Raise `version` in `package.json` (and run `npm install --package-lock-only`), then push to `main`. GitHub Actions tests, builds and publishes the release. The Deck checks every 6 hours and offers it once, only on Home with no game running. The zip name, `SlimHome-v<version>.zip`, and GitHub's checksum are required by `src/update/release.ts`; do not change them separately. Each release also carries the same file as `SlimHome.zip`, which the install link in the README uses.

Test versions: on the `beta` branch, set `version` to `<next>-beta.<n>` and push. That publishes a GitHub pre-release, offered only to Decks with "Get test versions" on (`testVersions`); installing any test version turns it on. The README link skips them. To finish, set the plain version and merge into `main`; everyone is then offered it, test Decks included.
