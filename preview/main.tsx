import "./steam";
import "./sidemenus";
import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { createRoot } from "react-dom/client";
import plugin from "../src/index";
import { globals, patches } from "./decky-api";
import { GamePage } from "./gamepage";
import { SteamScreensaver } from "./screensaver";
import { navigate, onNavigate, page } from "./steam";

let instance = (plugin as any)();
// What Decky does for an update: stop the old plugin, then start the new one. Steam may or may not
// redraw in between, so call redraw() there to try both.
(globalThis as any).stopPlugin = () => instance.onDismount();
(globalThis as any).startPlugin = () => void (instance = (plugin as any)());
const steamLibrary = <div className="page"><h2>Steam's own Library</h2><button autoFocus onClick={() => navigate("/library/home")}>Back to home</button></div>;
const route = (path: string, children: any) => (patches.get(path) ?? []).reduce((r, patch) => patch(r), { children } as any).children;
const steamHome = <div className="native">Steam's own home</div>;

// How Steam goes from page to page: the old one shrinks and fades in 200 ms, and only when that animation ends does the new one get
// the controller. The new one waits as long, then grows and fades in for 600 ms.
const arrived = () => { (globalThis as any).steamArrived = true; dispatchEvent(new Event("steam-arrived")); };
function Swap({ away, children }: any) {
  const el = useRef<HTMLElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) return void (first.current = false);
    (globalThis as any).steamArrived = false;
    const main = el.current!;
    if (away) { main.className = "exit"; main.ontransitionend = (e) => { if (e.target === main && e.propertyName === "opacity") main.ontransitionend = null, (main.className = "gone"), arrived(); }; }
    else { main.ontransitionend = null; main.className = "enter"; void main.offsetWidth; main.className = "entering"; setTimeout(() => { if (main.className === "entering") main.className = ""; }, 800); }
  }, [away]);
  return <main ref={el}>{children}</main>;
}
function Entering({ children }: any) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const box = el.current!; box.className = "enter"; void box.offsetWidth; box.className = "entering"; const timer = setTimeout(() => (box.className = ""), 800); return () => clearTimeout(timer); }, []);
  return <div ref={el} style={{ position: "fixed", inset: 0, zIndex: 4 }}>{children}</div>;
}

function Steam() {
  const [, render] = useReducer((n: number) => n + 1, 0);
  (globalThis as any).redraw = render;
  useEffect(() => onNavigate(render), []);
  return (
    <>
      <div id="header" className="steam-top"><span>82%</span><span>10:26 PM</span></div>
      <Swap away={page() !== "/library/home"}>{route("/library/home", steamHome)}</Swap>
      {page() === "/library" && <div className="library">{route("/library", steamLibrary)}</div>}
      {[...globals].map(([name, Component]) => <Component key={name} />)}
      {/^\/library\/app\/\d+$/.test(page()) ? <Entering><GamePage appid={Number(page().split("/")[3])} /></Entering> : page() === "/settings" ? <div className="page" style={{ display: "block", background: "#23262e" }}>
        <div className="paged-PagedSettingsDialog" style={{ position: "absolute", inset: "40px 0 60px" }}><div className="paged-PagedSettingsDialog_PageListColumn" style={{ width: 260, height: "100%", background: "#2b2d33", display: "flex", flexDirection: "column" }}><div className="paged-PagedSettingsDialog_PageList" style={{ flex: 1, padding: "16px 0", font: "15px Arial", overflow: "hidden" }}>
          {["System", "Internet", "Storage", "Bluetooth", "Display", "Power", "Audio"].map((label, i) => <div key={label} className={`paged-PagedSettingsDialog_PageListItem ${i === 1 ? "gpfocus" : i === 0 ? "paged-Active" : ""}`} style={{ padding: "10px 24px" }}>{label}</div>)}
        </div></div></div></div> : !["/library/home", "/library"].includes(page()) && <div className="page"><h2>{page()}</h2><button autoFocus onClick={() => { navigate("/library/home"); setTimeout(() => document.querySelector<HTMLElement>(".sh-stage")?.focus()); }}>Back to home</button></div>}
      <SteamScreensaver />
      <div id="Footer"><div className="legend"><div><b>≡</b><span>Menu</span></div><div className="space" /><div id="hints" /></div></div>
    </>
  );
}
createRoot(document.querySelector("#screen")!).render(<Steam />);
createRoot(document.querySelector("#panel")!).render(<><h3>Quick Access settings</h3>{instance.content}</>);
