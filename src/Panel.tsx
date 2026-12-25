import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useState } from "react";
import { PALETTES, paletteOf } from "./home/palettes";
import { lastError } from "./HomeSwitch";
import { Settings, updateSettings, useSettings } from "./settings";
import { check, CURRENT, offer, useUpdate } from "./update/updater";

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

const COLOURS = PALETTES.map(({ id, name }) => ({ data: id, label: name }));

function Updates() {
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
  const [extras, setExtras] = useState(false);
  const toggle = (key: "enabled" | "instantLaunch" | "sounds" | "clock24" | "cards" | "media" | "shortcuts" | "buttons" | "footer" | "gamePage" | "autoUpdate", label: string) => (
    <PanelSectionRow>
      <ToggleField label={label} checked={settings[key]} onChange={(on: boolean) => updateSettings({ [key]: on })} />
    </PanelSectionRow>
  );
  return (
    <>
    <PanelSection>
      {toggle("enabled", "Use Slim Home")}
      {lastError && <PanelSectionRow><div style={{ fontSize: 12, color: "#ffb4a8" }}>Showing Steam's home because Slim Home failed: {lastError}</div></PanelSectionRow>}
      <PanelSectionRow>
        <DropdownItem label="Games shown" rgOptions={SOURCES} selectedOption={settings.source} onChange={(o) => updateSettings({ source: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Order" rgOptions={SORTS} selectedOption={settings.sort} onChange={(o) => updateSettings({ sort: o.data })} />
      </PanelSectionRow>
      {toggle("instantLaunch", "Launch games instantly")}
      {toggle("footer", "Steam footer")}
      {toggle("sounds", "Sounds")}
      {toggle("clock24", "24-hour clock")}
      {/* Options for this look only, so another theme can bring its own. Opens in place, so the
          controller's focus stays on this button. */}
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setExtras(!extras)}>{extras ? "Hide PS5 extras" : "PS5 extras"}</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    {extras && <PanelSection title="PS5 extras">
      <PanelSectionRow>
        <DropdownItem label="Colour" rgOptions={COLOURS} selectedOption={paletteOf(settings.palette).id} onChange={(o) => updateSettings({ palette: o.data })} />
      </PanelSectionRow>
      {toggle("gamePage", "Full-art game page")}
      {toggle("media", "Media tab")}
      {toggle("shortcuts", "Library and Store")}
      {toggle("buttons", "Play and options buttons")}
      {toggle("cards", "Game info cards")}
    </PanelSection>}
    <PanelSection title="Updates">
      {toggle("autoUpdate", "Offer updates automatically")}
      <Updates />
    </PanelSection>
    </>
  );
}
