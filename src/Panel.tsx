import { ButtonItem, ConfirmModal, DropdownItem, type DropdownOption, PanelSection, PanelSectionRow, showModal, ToggleField } from "@decky/ui";
import { useMemo, useState } from "react";
import { Icon } from "./home/icons";
import { sample } from "./home/gradient";
import { type Palette, paletteKey, PALETTES, paletteOf } from "./home/palettes";
import { BACKGROUNDS, CINEMA_BACKGROUNDS, CINEMA_BARS, CINEMA_BOTTOMS, CINEMA_STYLES, CURTAIN_BARS, CURTAIN_STYLES, DOCK_BACKGROUNDS, DOCK_BARS, DOCK_STYLES, FRAME_BORDERS, GAME_PAGE_STYLES, hasAngle, hasBackground, hasBottom, hasMotion, LIBRARY_STYLES, LIST_STYLES, MOSAIC_FINISHES, MOSAIC_STYLES, MOSAIC_ZOOMS, THEMES, XBOX_BARS, XBOX_BOTTOMS } from "./choices";
import { classes } from "./gamepage/classes";
import { missingNames } from "./gamepage/css";
import { lastError } from "./HomeSwitch";
import { showScreensaver } from "./steam/screensaver";
import { libraryStyleOf, allDefaults, lookDefaults, pageMotionOf, Settings, SORTS, updateSettings, useSettings } from "./settings";
import { Support } from "./Support";
import { check, CURRENT, offer, setTestVersions, useUpdate } from "./update/updater";

const SOURCES: { data: Settings["source"]; label: string }[] = [
  { data: "installed", label: "Installed" },
  { data: "all", label: "All games" },
  { data: "favorites", label: "Favorites" },
];

const LOOKS: { data: Settings["look"]; label: string }[] = [
  { data: "ps5", label: "PS5" },
  { data: "xbox", label: "Xbox" },
  { data: "cinema", label: "Cinema" },
  { data: "dock", label: "Switch Dock" },
  { data: "mosaic", label: "Tiile U" },
  { data: "curtain", label: "Panorama" },
  { data: "list", label: "List" },
];

const colour = (p: Palette): DropdownOption => ({
  data: p.id,
  label: (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span style={{ flex: "none", boxSizing: "border-box", width: 28, height: 16, borderRadius: 8, border: "1px solid rgba(128, 128, 128, .6)", background: sample(p) }} />
      {p.name}
    </span>
  ),
});
/** Solid ones, Steam's own divider (which Decky's types leave out), and gradients. */
const COLOURS = [...PALETTES.filter((p) => !p.stops).map(colour), { bIsSeparator: true } as unknown as DropdownOption, ...PALETTES.filter((p) => p.stops).map(colour)];

/** Asks first, because the old choices are gone afterwards. */
const restore = (title: string, description: string, defaults: () => Partial<Settings>) =>
  void showModal(<ConfirmModal strTitle={title} strDescription={description} strOKButtonText="Restore" onOK={() => updateSettings(defaults())} />, window);

/** Always in the same place and always checks. Installing has its own button. */
function CheckButton() {
  const { status, update } = useUpdate();
  const note = { idle: "", checking: "Checking…", current: "You have the latest version.", available: `Version ${update?.version} is available.`, failed: "Could not reach GitHub. Try again later." }[status];
  return (
    <PanelSectionRow>
      <ButtonItem layout="below" description={`Version ${CURRENT}. ${note}`} disabled={status === "checking"} onClick={() => void check()}>Check for updates</ButtonItem>
    </PanelSectionRow>
  );
}

/** Only there when an update is waiting. */
function InstallUpdate() {
  const { update } = useUpdate();
  if (!update) return null;
  return (
    <>
      <PanelSectionRow>
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "8px 0", padding: "10px 12px", borderRadius: 6, background: "#1a65c0", color: "#fff" }}>
          <span style={{ flex: "none", width: 24, height: 24 }}><Icon name="downloads" /></span>
          <div>
            <div style={{ fontWeight: 700 }}>Update available</div>
            <div style={{ fontSize: 12 }}>Version {update.version}</div>
          </div>
        </div>
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => void offer(update)}>Install update</ButtonItem>
      </PanelSectionRow>
    </>
  );
}

/** Says why Steam's own is showing, if a part of ours failed. */
const failure = (of: keyof typeof lastError, text: string) => lastError[of] && (
  <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>{text} {lastError[of]}</div></PanelSectionRow>
);

export function Panel() {
  const settings = useSettings();
  const ps5 = settings.look === "ps5";
  const xbox = settings.look === "xbox";
  const cinema = settings.look === "cinema";
  const dock = settings.look === "dock";
  const mosaic = settings.look === "mosaic";
  const curtain = settings.look === "curtain";
  const list = settings.look === "list";
  const lookName = LOOKS.find((look) => look.data === settings.look)?.label;
  const missing = useMemo(() => missingNames(classes, settings.gamePageStyle === "menu"), [settings.gamePageStyle]);
  // Decided when the panel opens, so nothing above moves while the controller is on it.
  const { update } = useUpdate();
  const [updateFirst] = useState(!!update);
  const toggle = (key: "enabled" | "library" | "libraryWide" | "instantLaunch" | "pageMotion" | "clock24" | "cards" | "media" | "shortcuts" | "buttons" | "footer" | "thinBars" | "floatMenus" | "floatSides" | "floatOptions" | "gamePage" | "screensaver" | "cinemaAngled" | "lookButtons" | "movingBackground" | "trackpadWheel" | "autoUpdate", label: string, description?: string) => (
    <PanelSectionRow>
      <ToggleField label={label} description={description} checked={key === "pageMotion" ? pageMotionOf(settings) : settings[key]} onChange={(on: boolean) => updateSettings({ [key]: on })} />
    </PanelSectionRow>
  );
  // Every dropdown is under its label, as wide as the buttons. Inline, Steam fits each to its text, so no two match.
  const choice = (key: "libraryStyle" | "xboxBar" | "xboxBottom" | "cinemaStyle" | "cinemaBar" | "cinemaBackground" | "cinemaBottom" | "dockStyle" | "dockTheme" | "dockBackground" | "dockBar" | "mosaicStyle" | "mosaicZoom" | "mosaicFinish" | "mosaicTheme" | "mosaicBackground" | "listStyle" | "listBar" | "listBackground" | "listBottom" | "curtainStyle" | "curtainBar" | "frameBorder" | "gamePageStyle", label: string, choices: { data: string; label: string }[]) => (
    <PanelSectionRow>
      <DropdownItem layout="below" label={label} rgOptions={choices} selectedOption={settings[key]} onChange={(o) => updateSettings({ [key]: o.data })} />
    </PanelSectionRow>
  );
  return (
    <>
    <PanelSection>
      {toggle("enabled", "Use Slim Home")}
      {failure("home", "Showing Steam's home because Slim Home failed:")}
      {/* A waiting update is worth seeing first. It is under Updates too, where a check finds it. */}
      {updateFirst && <InstallUpdate />}
    </PanelSection>
    {/* Nothing in these sections does anything while Slim Home is off. */}
    {settings.enabled && <>
    <PanelSection title="Look">
      <PanelSectionRow>
        <DropdownItem layout="below" label="Look" rgOptions={LOOKS} selectedOption={settings.look} onChange={(o) => updateSettings({ look: o.data })} />
      </PanelSectionRow>
      {dock && choice("dockTheme", "Theme", THEMES)}
      {mosaic && choice("mosaicTheme", "Theme", THEMES)}
      <PanelSectionRow>
        <DropdownItem layout="below" label="Color" rgOptions={COLOURS} selectedOption={paletteOf(settings[paletteKey(settings)]).id} onChange={(o) => updateSettings({ [paletteKey(settings)]: o.data })} />
      </PanelSectionRow>
      {/* Options for this look only. Each look has just a few, so they are always shown. */}
      {xbox && choice("xboxBar", "Top bar", XBOX_BARS)}
      {xbox && choice("xboxBottom", "Bottom", XBOX_BOTTOMS)}
      {cinema && choice("cinemaStyle", "Style", CINEMA_STYLES)}
      {cinema && choice("cinemaBar", "Top bar", CINEMA_BARS)}
      {cinema && hasBackground(settings.cinemaStyle) && choice("cinemaBackground", "Background", CINEMA_BACKGROUNDS)}
      {cinema && hasBottom(settings.cinemaStyle) && choice("cinemaBottom", "Bottom", CINEMA_BOTTOMS)}
      {cinema && hasAngle(settings.cinemaStyle) && toggle("cinemaAngled", "Angled covers")}
      {dock && choice("dockStyle", "Style", DOCK_STYLES)}
      {dock && choice("dockBackground", "Background", DOCK_BACKGROUNDS)}
      {dock && choice("dockBar", "Bottom bar", DOCK_BARS)}
      {mosaic && choice("mosaicStyle", "Style", MOSAIC_STYLES)}
      {mosaic && settings.mosaicStyle === "grid" && choice("mosaicZoom", "Tile size", MOSAIC_ZOOMS)}
      {mosaic && choice("mosaicBackground", "Background", BACKGROUNDS)}
      {mosaic && choice("mosaicFinish", "Finish", MOSAIC_FINISHES)}
      {curtain && choice("curtainStyle", "Style", CURTAIN_STYLES)}
      {curtain && choice("curtainBar", "Top bar", CURTAIN_BARS)}
      {list && choice("listStyle", "Style", LIST_STYLES)}
      {list && choice("listBar", "Top bar", CINEMA_BARS)}
      {list && settings.listStyle === "frame" && choice("frameBorder", "Border", FRAME_BORDERS)}
      {list && hasBackground(settings.listStyle) && choice("listBackground", "Background", CINEMA_BACKGROUNDS)}
      {list && hasBottom(settings.listStyle) && choice("listBottom", "Bottom", CINEMA_BOTTOMS)}
      {ps5 && toggle("media", "Media tab")}
      {ps5 && toggle("shortcuts", "Library and Store buttons")}
      {ps5 && toggle("buttons", "Play and options buttons")}
      {ps5 && toggle("cards", "Game info cards")}
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => restore(`Restore ${lookName} defaults?`, `This resets the ${dock || mosaic ? "theme, color" : "color"} and options of the ${lookName} look. Other looks and settings stay the same.`, () => lookDefaults(settings.look))}>Restore {lookName} defaults</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    <PanelSection title="Home">
      <PanelSectionRow>
        <DropdownItem layout="below" label="Games shown" rgOptions={SOURCES} selectedOption={settings.source} onChange={(o) => updateSettings({ source: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem layout="below" label="Sort by" rgOptions={SORTS} selectedOption={settings.sort} onChange={(o) => updateSettings({ sort: o.data })} />
      </PanelSectionRow>
      {toggle("trackpadWheel", "Trackpad wheel", "Circle your thumb on a trackpad to move through games.")}
    </PanelSection>
    <PanelSection title="Library">
      {toggle("library", "Slim Home library")}
      {settings.library && failure("library", "Showing Steam's Library because ours failed:")}
      {settings.library && <>
        {choice("libraryStyle", "Style", LIBRARY_STYLES)}
        <PanelSectionRow>
          <DropdownItem layout="below" label="Sort by" rgOptions={SORTS} selectedOption={settings.librarySort ?? settings.sort} onChange={(o) => updateSettings({ librarySort: o.data })} />
        </PanelSectionRow>
        {libraryStyleOf(settings) === "wall" && toggle("libraryWide", "Widen selected game")}
      </>}
    </PanelSection>
    <PanelSection title="Playing games">
      {toggle("instantLaunch", "Launch games instantly")}
      {toggle("gamePage", "Full-art game page")}
      {settings.gamePage && choice("gamePageStyle", "Game page style", GAME_PAGE_STYLES)}
      {settings.gamePage && hasMotion(settings.look) && toggle("pageMotion", "Game page animation")}
      {settings.gamePage && missing.length > 0 && <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>Showing Steam's game page because parts of it were not found: {missing.join(", ")}</div></PanelSectionRow>}
      {failure("gamePage", "Showing Steam's game page because ours failed:")}
      {failure("launch", "The launch art over Steam's pages is off because it failed:")}
    </PanelSection>
    <PanelSection title="Bars and menus">
      {toggle("lookButtons", "Style buttons on Home")}
      {toggle("movingBackground", "Moving background")}
      {toggle("footer", "Steam footer")}
      {toggle("thinBars", "Thin top and bottom bars")}
      {toggle("clock24", "24-hour clock")}
      {toggle("floatMenus", "Floating menus")}
      {settings.floatMenus && <>
        {toggle("floatSides", "Sidebars")}
        {toggle("floatOptions", "Options menu")}
      </>}
      {failure("menus", "Showing Steam's menus because ours failed:")}
    </PanelSection>
    <PanelSection title="Screensaver">
      {toggle("screensaver", "Slim Home slideshow", "Used when Game Slideshow is the screensaver in Steam's settings.")}
      {settings.screensaver && <PanelSectionRow><ButtonItem layout="below" onClick={showScreensaver}>Preview screensaver</ButtonItem></PanelSectionRow>}
      {failure("screensaver", "Showing Steam's slideshow because ours failed:")}
    </PanelSection>
    <PanelSection title="Defaults">
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => restore("Restore all defaults?", "This resets every Slim Home setting, for every look. Your choice about test versions stays.", allDefaults)}>Restore all defaults</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    </>}
    <PanelSection title="Updates">
      <CheckButton />
      <InstallUpdate />
      {toggle("autoUpdate", "Offer updates automatically")}
      <PanelSectionRow>
        <ToggleField label="Get test versions" description="New features early, with more bugs." checked={!!settings.testVersions} onChange={setTestVersions} />
      </PanelSectionRow>
    </PanelSection>
    <Support />
    </>
  );
}
