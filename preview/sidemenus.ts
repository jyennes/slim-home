// Rough copies of the Steam menu and Quick Access, with the ids, roles and sizes of Steam's own, each in a window of its own as in Steam. sideMenu(1) and sideMenu(2) show them.
const g = globalThis as any;
const icon = '<svg viewBox="0 0 24 24"><path d="M12 3 3 11v10h6v-6h6v6h6V11z"/></svg>';
const base = `<style>html, body { margin: 0; height: 100%; background: #0e141b; color: #dcdedf; font: 16px Arial; overflow: hidden; --basicui-header-height: 0px } svg { width: 20px; height: 20px; fill: currentColor; display: block }
  #MainNavMenuContainer { position: absolute; inset: 0; display: flex; overflow: hidden } .list { width: 240px; height: 100%; flex-shrink: 0; background: #0e141b; display: flex; flex-direction: column; justify-content: center; position: relative; overflow: hidden }
  .list > :not(:empty) { width: 240px; display: flex } .list > div > div { width: 100%; height: 48px; padding: 0 16px 0 24px; box-sizing: border-box; display: flex; align-items: center } .list span { margin-left: 16px; font-size: 18px } .dot { width: 10px; height: 50%; background: #1a9fff; position: absolute; left: -3px }
  #QuickAccess-NA { position: absolute; inset: 0; width: 854px } #QuickAccess-Menu { width: 100%; height: 100%; background: #0e141b; display: flex; flex-direction: column; overflow: hidden } .columns { display: flex; flex: 1; min-height: 0 }
  .tabs { display: flex; position: relative } .tabs::after { content: ""; position: absolute; right: 0; width: 1px; height: 100%; background: #ffffff1a } [role=tablist] { margin: auto 0 } [role=tab] { width: 48px; height: 64px; display: flex; place-content: center; color: #8b929a } [role=tab] svg { width: 24px; height: 24px; margin: auto } [aria-selected=true] { background: #fff3 } [role=tab].gpfocus { background: #fff; color: #0e141b }
  .page { flex: 1; padding-top: 14px; max-width: 806px } .title { font-size: 22px; font-weight: 700; line-height: 28px; padding: 6px 0 0 16px; background: #0e141b; position: relative } [role=tabpanel] { max-width: 300px; padding-top: 16px } .q-PanelSection { padding: 0 16px } .q-PanelSectionTitle { text-transform: uppercase; font-weight: 600; padding-bottom: 8px }
  .q-PanelSectionRow > :first-child { --field-negative-horizontal-margin: 16px } .dialog-Field { display: flex; justify-content: space-between; margin: 0 calc(-1 * var(--field-negative-horizontal-margin)); padding: 10px var(--field-negative-horizontal-margin) } .dialog-Field.gpfocuswithin { background: #3d4450 }
  .dialog-Toggle { position: relative; width: 38px; height: 22px } .dialog-ToggleRail { position: absolute; inset: 0; border-radius: 11px; background: #ffffff26; overflow: hidden } .dialog-ToggleRail::before { content: ""; position: absolute; inset: 0; background: #1a9fff; transform: translate(-27px) } .dialog-On .dialog-ToggleRail::before { transform: translate(-11px) } .dialog-ToggleSwitch { position: absolute; top: 0; bottom: 0; left: 0; width: 22px; border-radius: 11px; background: #fff } .dialog-On .dialog-ToggleSwitch { transform: translate(16px) }
  .slider-SliderTrack { --left-track-color: #1a9fff; width: 100%; height: 6px; margin: 14px 0; border-radius: 3px; background-color: #ffffff26; position: relative; overflow: hidden } .slider-SliderTrack::before { content: ""; position: absolute; inset: 0 auto 0 0; width: calc(100% * var(--normalized-slider-value)); border-radius: 3px; background-color: var(--left-track-color) }
  button { width: 100%; height: 40px; margin-top: 10px; border: 0; background: #ffffff26; color: #dcdedf; font: inherit }</style>`;
const item = (label: string, state = "") => `<div><div role="menuitem" class="${state}">${state === "current" ? '<div class="dot"></div>' : ""}<div>${icon}</div><span>${label}</span></div></div>`;
const steam = `<div id="MainNavMenuContainer"><div role="menu" class="list">${item("Home", "current")}${item("Library", "gpfocus")}${["Store", "Friends & Chat", "Media", "Downloads", "Settings", "Power"].map((l) => item(l)).join("")}<div></div></div></div>`;
const tabs = ["", "", "current", "gpfocus", "", ""].map((s, n) => `<div role="tab" id="quickaccess_tab_${n}" aria-selected="${s === "current"}" class="${s}">${icon}</div>`).join("");
const toggles = ["Wi-Fi", "Bluetooth", "Airplane mode"].map((l, n) => `<div class="q-PanelSectionRow"><div class="dialog-Field dialog-HighlightOnFocus ${n === 1 ? "gpfocuswithin" : ""}">${l}<div class="dialog-Toggle ${n < 2 ? "dialog-On" : ""}"><div class="dialog-ToggleRail"></div><div class="dialog-ToggleSwitch"></div></div></div></div>`).join("");
const sliders = [0.35, 0.9].map((value) => `<div class="slider-SliderTrack" style="--normalized-slider-value: ${value}"></div>`).join("");
const quick = `<div id="QuickAccess-NA"><div id="QuickAccess-Menu"><div class="columns"><div class="tabs"><div role="tablist">${tabs}</div></div><div class="page"><div class="title">Quick Settings</div><div role="tabpanel"><div class="q-PanelSection"><div class="q-PanelSectionTitle">Common</div>${toggles}${sliders}<button class="DialogButton">Check for updates</button><button class="DialogButton gpfocus">Restart</button></div></div></div></div></div></div>`;
const make = (id: string, html: string, place: string) => {
  const frame = document.body.appendChild(document.createElement("iframe"));
  frame.className = "side-window";
  frame.setAttribute("style", place);
  frame.contentDocument!.write(`<!doctype html><html><head>${base}</head><body>${html}</body></html>`);
  frame.contentDocument!.close();
  return { frame, tree: { m_ID: id, Root: { Element: frame.contentDocument!.getElementById(id) } } };
};
const menus = [make("MainNavMenuContainer", steam, "left:0;width:240px"), make("QuickAccess-NA", quick, "right:0;width:348px")];
g.navTrees = menus.map((m) => m.tree);
const open = g.sideMenu;
g.sideMenu = (n: number) => { open(n); menus.forEach((m, i) => m.frame.classList.toggle("open", n === i + 1)); };
