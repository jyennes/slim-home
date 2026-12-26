import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useState } from "react";
import { paletteKey, PALETTES, paletteOf } from "./home/palettes";
import { lastError } from "./HomeSwitch";
import { Settings, updateSettings, useSettings } from "./settings";
import { Support } from "./Support";
import { check, CURRENT, offer, setTestVersions, useUpdate } from "./update/updater";

const SOURCES: { data: Settings["source"]; label: string }[] = [
  { data: "installed", label: "Installed" },
  { data: "all", label: "All games" },
  { data: "favorites", label: "Favorites" },
];
const SORTS: { data: Settings["sort"]; label: string }[] = [
  { data: "recent", label: "Recently played" },
  { data: "name", label: "Name" },
  { data: "playtime", label: "Most played" },
];

const LOOKS: { data: Settings["look"]; label: string }[] = [
  { data: "ps5", label: "PS5" },
  { data: "xbox", label: "Xbox" },
  { data: "cinema", label: "Cinema" },
];

const XBOX_BARS: { data: Settings["xboxBar"]; label: string }[] = [
  { data: "xbox", label: "Icons" },
  { data: "text", label: "Text" },
];
const CINEMA_BARS: { data: Settings["cinemaBar"]; label: string }[] = [
  ...XBOX_BARS,
  { data: "ps5", label: "PS5 tabs" },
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
  { data: "details", label: "Game details" },
  { data: "none", label: "None" },
];

const COLOURS = PALETTES.map(({ id, name }) => ({ data: id, label: name }));

function UpdateButton() {
  const { status, update } = useUpdate();
  const note = { idle: "", checking: "Checking…", current: "You have the latest version.", available: "", failed: "Could not reach GitHub. Try again later." }[status];
  return (
    <PanelSectionRow>
      <ButtonItem layout="below" description={`Version ${CURRENT}. ${note}`} disabled={status === "checking"} onClick={() => void (update ? offer(update) : check())}>
        {update ? `Update to ${update.version}` : "Check for updates"}
      </ButtonItem>
    </PanelSectionRow>
  );
}

export function Panel() {
  const settings = useSettings();
  const colour = paletteKey(settings.look);
  const ps5 = settings.look === "ps5";
  const xbox = settings.look === "xbox";
  const cinema = settings.look === "cinema";
  const optionsName = `${LOOKS.find((look) => look.data === settings.look)?.label} options`;
  const [options, setOptions] = useState(false);
  // Decided when the panel opens, so the button never moves while the controller is on it.
  const { update } = useUpdate();
  const [updateFirst] = useState(!!update);
  const toggle = (key: "enabled" | "instantLaunch" | "clock24" | "cards" | "media" | "shortcuts" | "buttons" | "footer" | "gamePage" | "autoUpdate", label: string) => (
    <PanelSectionRow>
      <ToggleField label={label} checked={settings[key]} onChange={(on: boolean) => updateSettings({ [key]: on })} />
    </PanelSectionRow>
  );
  const choice = (key: "xboxBar" | "xboxBottom" | "cinemaBar" | "cinemaBottom", label: string, choices: { data: string; label: string }[]) => (
    <PanelSectionRow>
      <DropdownItem label={label} rgOptions={choices} selectedOption={settings[key]} onChange={(o) => updateSettings({ [key]: o.data })} />
    </PanelSectionRow>
  );
  return (
    <>
    <PanelSection>
      {toggle("enabled", "Use Slim Home")}
      {lastError && <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>Showing Steam's home because Slim Home failed: {lastError}</div></PanelSectionRow>}
      {/* A waiting update is worth seeing first. Otherwise the button is under Updates. */}
      {updateFirst && <UpdateButton />}
    </PanelSection>
    <PanelSection title="Look">
      <PanelSectionRow>
        <DropdownItem label="Look" rgOptions={LOOKS} selectedOption={settings.look} onChange={(o) => updateSettings({ look: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Colour" rgOptions={COLOURS} selectedOption={paletteOf(settings[colour]).id} onChange={(o) => updateSettings({ [colour]: o.data })} />
      </PanelSectionRow>
      {/* Options for this look only. Opens in place, so the
          controller's focus stays on this button. */}
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setOptions(!options)}>{options ? `Hide ${optionsName}` : optionsName}</ButtonItem>
      </PanelSectionRow>
      {options && <>
        {xbox && choice("xboxBar", "Top bar", XBOX_BARS)}
        {xbox && choice("xboxBottom", "Bottom", XBOX_BOTTOMS)}
        {cinema && choice("cinemaBar", "Top bar", CINEMA_BARS)}
        {cinema && choice("cinemaBottom", "Bottom", CINEMA_BOTTOMS)}
        {ps5 && toggle("media", "Media tab")}
        {ps5 && toggle("shortcuts", "Library and Store buttons")}
        {ps5 && toggle("buttons", "Play and options buttons")}
        {ps5 && toggle("cards", "Game info cards")}
      </>}
    </PanelSection>
    <PanelSection title="Games">
      <PanelSectionRow>
        <DropdownItem label="Games shown" rgOptions={SOURCES} selectedOption={settings.source} onChange={(o) => updateSettings({ source: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Sort by" rgOptions={SORTS} selectedOption={settings.sort} onChange={(o) => updateSettings({ sort: o.data })} />
      </PanelSectionRow>
      {toggle("instantLaunch", "Launch games instantly")}
    </PanelSection>
    <PanelSection title="Display">
      {toggle("gamePage", "Full-art game page")}
      {toggle("footer", "Steam footer")}
      {toggle("clock24", "24-hour clock")}
    </PanelSection>
    <PanelSection title="Updates">
      {!updateFirst && <UpdateButton />}
      {toggle("autoUpdate", "Offer updates automatically")}
      <PanelSectionRow>
        <ToggleField label="Get test versions" description="New features early, with more bugs." checked={!!settings.testVersions} onChange={setTestVersions} />
      </PanelSectionRow>
    </PanelSection>
    <Support />
    </>
  );
}
