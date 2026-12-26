import { ButtonItem, ConfirmModal, DropdownItem, PanelSection, PanelSectionRow, showModal, ToggleField } from "@decky/ui";
import { useState } from "react";
import { Icon } from "./home/icons";
import { paletteKey, PALETTES, paletteOf } from "./home/palettes";
import { lastError } from "./HomeSwitch";
import { allDefaults, lookDefaults, Settings, SORTS, updateSettings, useSettings } from "./settings";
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
  { data: "gallery", label: "Spotlight" },
  { data: "curtain", label: "Panorama" },
  { data: "frame", label: "Frame" },
];

const XBOX_BARS: { data: Settings["xboxBar"]; label: string }[] = [
  { data: "xbox", label: "Icons" },
  { data: "text", label: "Text" },
];
const CINEMA_STYLES: { data: Settings["cinemaStyle"]; label: string }[] = [
  { data: "classic", label: "Classic" },
  { data: "noir", label: "Noir" },
  { data: "premiere", label: "Premiere" },
];
const CINEMA_BARS: { data: Settings["cinemaBar"]; label: string }[] = [
  ...XBOX_BARS,
  { data: "ps5", label: "PS5" },
  { data: "none", label: "None" },
];
const LIBRARY_STYLES = [{ data: "wall", label: "Wall" }, { data: "tiles", label: "Tiles" }, { data: "list", label: "List" }];
const CURTAIN_STYLES: { data: Settings["curtainStyle"]; label: string }[] = [
  { data: "curtain", label: "Curtain" },
  { data: "stack", label: "Stack" },
  { data: "tilt", label: "Tilt" },
  { data: "reel", label: "Reel" },
];
const CURTAIN_BARS: { data: Settings["curtainBar"]; label: string }[] = [
  ...XBOX_BARS,
  { data: "none", label: "None" },
];
const XBOX_BOTTOMS: { data: Settings["xboxBottom"]; label: string }[] = [
  { data: "cards", label: "Info cards" },
  { data: "details", label: "Name and details" },
  { data: "stats", label: "Stats under games" },
  { data: "none", label: "None" },
];
const CINEMA_BOTTOMS: { data: Settings["cinemaBottom"]; label: string }[] = [
  { data: "progress", label: "Progress bar" },
  { data: "none", label: "None" },
];

const FRAME_BORDERS: { data: Settings["frameBorder"]; label: string }[] = [
  { data: "art", label: "From art" },
  { data: "color", label: "Look color" },
];

/** For the Switch Dock and Tiile U looks. */
const THEMES: { data: Settings["dockTheme"]; label: string }[] = [
  { data: "light", label: "Light" },
  { data: "dark", label: "Dark" },
  { data: "oled", label: "OLED black" },
];
const BACKGROUNDS: { data: Settings["dockBackground"]; label: string }[] = [
  { data: "plain", label: "Plain" },
  { data: "blurred", label: "Blurred art" },
  { data: "sharp", label: "Sharp art" },
];

const GALLERY_LAYOUTS: { data: Settings["galleryLayout"]; label: string }[] = [
  { data: "shelf", label: "Shelf" },
  { data: "banner", label: "Banner" },
];

const GALLERY_BACKGROUNDS: { data: Settings["galleryBackground"]; label: string }[] = [
  { data: "blurred", label: "Blurred art" },
  { data: "sharp", label: "Sharp art" },
];

const COLOURS = PALETTES.map(({ id, name }) => ({ data: id, label: name }));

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

export function Panel() {
  const settings = useSettings();
  const colour = paletteKey(settings.look);
  const ps5 = settings.look === "ps5";
  const xbox = settings.look === "xbox";
  const cinema = settings.look === "cinema";
  const dock = settings.look === "dock";
  const mosaic = settings.look === "mosaic";
  const gallery = settings.look === "gallery";
  const curtain = settings.look === "curtain";
  const lookName = LOOKS.find((look) => look.data === settings.look)?.label;
  // Decided when the panel opens, so nothing above moves while the controller is on it.
  const { update } = useUpdate();
  const [updateFirst] = useState(!!update);
  const toggle = (key: "enabled" | "library" | "libraryWide" | "instantLaunch" | "clock24" | "cards" | "media" | "shortcuts" | "buttons" | "footer" | "thinBars" | "floatMenus" | "floatSides" | "floatOptions" | "gamePage" | "galleryAngled" | "autoUpdate", label: string) => (
    <PanelSectionRow>
      <ToggleField label={label} checked={settings[key]} onChange={(on: boolean) => updateSettings({ [key]: on })} />
    </PanelSectionRow>
  );
  const choice = (key: "libraryStyle" | "xboxBar" | "xboxBottom" | "cinemaStyle" | "cinemaBar" | "cinemaBottom" | "dockTheme" | "dockBackground" | "mosaicTheme" | "mosaicBackground" | "galleryLayout" | "galleryBackground" | "curtainStyle" | "curtainBar" | "frameBorder", label: string, choices: { data: string; label: string }[]) => (
    <PanelSectionRow>
      <DropdownItem label={label} rgOptions={choices} selectedOption={settings[key]} onChange={(o) => updateSettings({ [key]: o.data })} />
    </PanelSectionRow>
  );
  return (
    <>
    <PanelSection>
      {toggle("enabled", "Use Slim Home")}
      {lastError.home && <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>Showing Steam's home because Slim Home failed: {lastError.home}</div></PanelSectionRow>}
      {/* A waiting update is worth seeing first. It is under Updates too, where a check finds it. */}
      {updateFirst && <InstallUpdate />}
    </PanelSection>
    {/* Nothing in these sections does anything while Slim Home is off. */}
    {settings.enabled && <>
    <PanelSection title="Look">
      <PanelSectionRow>
        <DropdownItem label="Look" rgOptions={LOOKS} selectedOption={settings.look} onChange={(o) => updateSettings({ look: o.data })} />
      </PanelSectionRow>
      {dock && choice("dockTheme", "Theme", THEMES)}
      {mosaic && choice("mosaicTheme", "Theme", THEMES)}
      <PanelSectionRow>
        <DropdownItem label="Color" rgOptions={COLOURS} selectedOption={paletteOf(settings[colour]).id} onChange={(o) => updateSettings({ [colour]: o.data })} />
      </PanelSectionRow>
      {/* Options for this look only. Each look has just a few, so they are always shown. */}
      {xbox && choice("xboxBar", "Top bar", XBOX_BARS)}
      {xbox && choice("xboxBottom", "Bottom", XBOX_BOTTOMS)}
      {cinema && choice("cinemaStyle", "Style", CINEMA_STYLES)}
      {cinema && choice("cinemaBar", "Top bar", CINEMA_BARS)}
      {cinema && choice("cinemaBottom", "Bottom", CINEMA_BOTTOMS)}
      {dock && choice("dockBackground", "Background", BACKGROUNDS)}
      {mosaic && choice("mosaicBackground", "Background", BACKGROUNDS)}
      {gallery && choice("galleryLayout", "Layout", GALLERY_LAYOUTS)}
      {gallery && settings.galleryLayout === "shelf" && choice("galleryBackground", "Background", GALLERY_BACKGROUNDS)}
      {gallery && toggle("galleryAngled", "Angled covers")}
      {curtain && choice("curtainStyle", "Style", CURTAIN_STYLES)}
      {curtain && choice("curtainBar", "Top bar", CURTAIN_BARS)}
      {settings.look === "frame" && choice("frameBorder", "Border", FRAME_BORDERS)}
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
        <DropdownItem label="Games shown" rgOptions={SOURCES} selectedOption={settings.source} onChange={(o) => updateSettings({ source: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Sort by" rgOptions={SORTS} selectedOption={settings.sort} onChange={(o) => updateSettings({ sort: o.data })} />
      </PanelSectionRow>
    </PanelSection>
    <PanelSection title="Library">
      {toggle("library", "Slim Home library")}
      {settings.library && lastError.library && <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>Showing Steam's Library because ours failed: {lastError.library}</div></PanelSectionRow>}
      {settings.library && <>
        {choice("libraryStyle", "Style", LIBRARY_STYLES)}
        <PanelSectionRow>
          <DropdownItem label="Sort by" rgOptions={SORTS} selectedOption={settings.librarySort ?? settings.sort} onChange={(o) => updateSettings({ librarySort: o.data })} />
        </PanelSectionRow>
        {settings.libraryStyle === "wall" && toggle("libraryWide", "Widen selected game")}
      </>}
    </PanelSection>
    <PanelSection title="Playing games">
      {toggle("instantLaunch", "Launch games instantly")}
      {toggle("gamePage", "Full-art game page")}
    </PanelSection>
    <PanelSection title="Bars and menus">
      {toggle("footer", "Steam footer")}
      {toggle("thinBars", "Thin top and bottom bars")}
      {toggle("clock24", "24-hour clock")}
      {toggle("floatMenus", "Floating menus")}
      {settings.floatMenus && <>
        {toggle("floatSides", "Sidebars")}
        {toggle("floatOptions", "Options menu")}
      </>}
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
