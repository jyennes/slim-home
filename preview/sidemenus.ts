// Rough copies of the Steam menu and Quick Access, each in a window of its own as in Steam. sideMenu(1) and sideMenu(2) show them.
const g = globalThis as any;
const base = `<style>* { box-sizing: border-box } html, body { margin: 0; height: 100%; background: #0e141b; color: #dcdedf; font: 15px Arial; overflow: hidden }
  .s-Menu { width: 240px; height: 100%; background: #171d25; display: flex; flex-direction: column; justify-content: center } .s-Active { background: #3d4450 }
  .s-Menu > div > div { height: 44px; padding: 0 24px; display: flex; align-items: center; gap: 16px } i { width: 20px; height: 20px; border-radius: 5px; background: currentColor }
  .q-QuickAccessMenu { width: 700px; height: 100%; display: flex; background: #171d25 } .q-Tabs { width: 56px; background: #0e141b; display: flex; flex-direction: column } .q-Tab { height: 50px; display: grid; place-items: center }
  .q-Selected { background: #3d4450 } .q-PanelOuterNav { width: 292px; background: #23262e; padding: 16px } .q-Title { font-size: 20px; font-weight: 700; padding: 4px 0 12px; background: #23262e }
  .dialog-Field { padding: 12px; margin: 0 -8px } .dialog-Field.gpfocus { background: #3d4450 } button { width: 100%; height: 40px; border: 0; background: #3d4450; color: #fff }</style>`;
const item = (label: string, state = "") => `<div class="s-ItemOuter"><div class="${state}">${state.includes("Active") ? '<b class="s-ActiveDot">•</b>' : ""}<i></i><span>${label}</span></div></div>`;
const steam = `<div id="MainNavMenuContainer" style="height:100%"><div class="s-Menu">${item("Home", "s-Active")}${item("Library", "gpfocus")}${["Store", "Friends & Chat", "Media", "Downloads", "Settings", "Power"].map((l) => item(l)).join("")}</div></div>`;
const quick = `<div id="QuickAccess-NA" style="height:100%"><div id="QuickAccess-Menu" class="q-QuickAccessMenu"><div class="q-Tabs">${["", "", "q-Selected", "gpfocus", "", ""].map((s) => `<div class="q-Tab ${s}"><i></i></div>`).join("")}</div>
  <div class="q-PanelOuterNav"><div class="q-Title">Quick Settings</div>${["Brightness", "Wi-Fi", "Bluetooth"].map((l, n) => `<div class="dialog-Field dialog-HighlightOnFocus ${n === 1 ? "gpfocus" : ""}">${l}</div>`).join("")}<button class="DialogButton">Check for updates</button></div></div></div>`;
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
