// The color of a look: a swatch for each, plain ones and gradients apart. In a list, this many would all be names.
import { DialogButton, Focusable, PanelSectionRow } from "@decky/ui";
import { useState } from "react";
import { fill } from "./home/gradient";
import { type Palette, PALETTES } from "./home/palettes";

const GROUPS = [
  { label: "Solid", colours: PALETTES.filter((p) => !p.stops) },
  { label: "Gradient", colours: PALETTES.filter((p) => p.stops) },
];

/** The button is only the ring around the swatch, so that Steam's own style for a selected button, and ours in floating menus, never cover the color. */
const CSS = `
.slim-home-swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; margin: 0 -4px; }
.slim-home-swatches .slim-home-swatch { box-sizing: border-box; min-width: 0; width: 100%; height: 40px; margin: 0; padding: 4px; border: 0; border-radius: 11px !important; background: none !important; }
.slim-home-swatches .slim-home-swatch:is(.gpfocus, :focus-visible) { background: #fff !important; outline: none; }
.slim-home-swatch > span { box-sizing: border-box; display: grid; place-items: center; width: 100%; height: 100%; border-radius: 8px; border: 1px solid rgba(255, 255, 255, .16); }
.slim-home-swatch:is(.gpfocus, :focus-visible) > span { border: 2px solid #0e141b; }
.slim-home-swatch svg { width: 18px; height: 18px; }
`;

const small = { fontSize: 12, lineHeight: "16px", opacity: 0.6 };

export function Colors({ selected, onChange }: { selected: Palette; onChange: (id: string) => void }) {
  // The name of the one the controller is on, or else of the chosen one.
  const [at, setAt] = useState<string>();
  const swatch = ({ id, name, stops, swatch, ...palette }: Palette) => {
    const chosen = id === selected.id, light = id === "midnight" ? "#fff" : `rgb(${palette.onAccent})`;
    return (
      <DialogButton key={id} className="slim-home-swatch" aria-label={name} aria-pressed={chosen} onOKActionDescription={`Use ${name}`} onClick={() => onChange(id)}>
        <span style={{ background: swatch ? `rgb(${swatch})` : fill({ id, name, stops, ...palette }) }}>
          {chosen && <svg viewBox="0 0 24 24" fill="none" stroke={light} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.4" /></svg>}
        </span>
      </DialogButton>
    );
  };
  return (
    <PanelSectionRow>
      <style>{CSS}</style>
      <div style={{ padding: "10px 0 12px" }} onFocus={(e) => setAt((e.target as HTMLElement).closest("[aria-label]")?.getAttribute("aria-label") ?? undefined)} onBlur={() => setAt(undefined)}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span>Color</span>
          <span style={{ opacity: 0.7 }}>{at ?? selected.name}</span>
        </div>
        {GROUPS.map(({ label, colours }) => (
          <div key={label} style={{ marginTop: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <span style={small}>{label}</span>
              <span style={{ flex: 1, height: 1, background: "rgba(255, 255, 255, .14)" }} />
            </div>
            <Focusable className="slim-home-swatches" flow-children="grid">{colours.map(swatch)}</Focusable>
          </div>
        ))}
      </div>
    </PanelSectionRow>
  );
}
