import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useState } from "react";
import { paletteKey, PALETTES, paletteOf } from "./home/palettes";
import { lastError } from "./HomeSwitch";
import { Settings, updateSettings, useSettings } from "./settings";
import { go } from "./steam/actions";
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

const LOOKS: { data: Settings["look"]; label: string }[] = [
  { data: "ps5", label: "PS5" },
  { data: "xbox", label: "Xbox" },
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
  const colour = paletteKey(settings.look);
  const ps5 = settings.look === "ps5";
  const extrasName = ps5 ? "PS5 extras" : "Xbox extras";
  const [extras, setExtras] = useState(false);
  const toggle = (key: "enabled" | "instantLaunch" | "xboxCards" | "tileStats" | "clock24" | "cards" | "media" | "shortcuts" | "buttons" | "footer" | "gamePage" | "autoUpdate", label: string) => (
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
        <DropdownItem label="Look" rgOptions={LOOKS} selectedOption={settings.look} onChange={(o) => updateSettings({ look: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Games shown" rgOptions={SOURCES} selectedOption={settings.source} onChange={(o) => updateSettings({ source: o.data })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <DropdownItem label="Order" rgOptions={SORTS} selectedOption={settings.sort} onChange={(o) => updateSettings({ sort: o.data })} />
      </PanelSectionRow>
      {toggle("instantLaunch", "Launch games instantly")}
      {toggle("footer", "Steam footer")}
      {toggle("clock24", "24-hour clock")}
      {/* Options for this look only. Opens in place, so the
          controller's focus stays on this button. */}
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setExtras(!extras)}>{extras ? `Hide ${extrasName}` : extrasName}</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    {extras && <PanelSection title={extrasName}>
      <PanelSectionRow>
        <DropdownItem label="Colour" rgOptions={COLOURS} selectedOption={paletteOf(settings[colour]).id} onChange={(o) => updateSettings({ [colour]: o.data })} />
      </PanelSectionRow>
      {toggle("gamePage", "Full-art game page")}
      {!ps5 && toggle("xboxCards", "Game info cards")}
      {/* The cards show the same numbers in the same place. */}
      {!ps5 && !settings.xboxCards && toggle("tileStats", "Stats under games")}
      {ps5 && toggle("media", "Media tab")}
      {ps5 && toggle("shortcuts", "Library and Store")}
      {ps5 && toggle("buttons", "Play and options buttons")}
      {ps5 && toggle("cards", "Game info cards")}
    </PanelSection>}
    <PanelSection title="Updates">
      {toggle("autoUpdate", "Offer updates automatically")}
      <Updates />
    </PanelSection>
    <PanelSection title="Support">
      <PanelSectionRow>
        <ButtonItem layout="below" description="Slim Home is free. Tips help keep it going." onClick={go.support}>Support on Ko-fi</ButtonItem>
      </PanelSectionRow>
    </PanelSection>
    </>
  );
}
