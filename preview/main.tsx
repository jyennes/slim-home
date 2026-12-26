import "./steam";
import "./sidemenus";
import { useReducer, useEffect } from "react";
import { createRoot } from "react-dom/client";
import plugin from "../src/index";
import { globals, patches } from "./decky-api";
import { GamePage } from "./gamepage";
import { navigate, onNavigate, page } from "./steam";

let instance = (plugin as any)();
// What Decky does for an update: stop the old plugin, then start the new one. Steam may or may not
// redraw in between, so call redraw() there to try both.
(globalThis as any).stopPlugin = () => instance.onDismount();
(globalThis as any).startPlugin = () => void (instance = (plugin as any)());
const steamHome = <div className="native">Steam's own home</div>;

function Steam() {
  const [, render] = useReducer((n: number) => n + 1, 0);
  (globalThis as any).redraw = render;
  useEffect(() => onNavigate(render), []);
  const route = patches.reduce((r, patch) => patch(r), { children: steamHome } as any);
  return (
    <>
      <div className="steam-top">Steam's top bar</div>
      <main>{route.children}</main>
      {[...globals].map(([name, Component]) => <Component key={name} />)}
      {/^\/library\/app\/\d+$/.test(page()) ? <GamePage appid={Number(page().split("/")[3])} /> : page() !== "/library/home" && <div className="page"><h2>{page()}</h2><button autoFocus onClick={() => { navigate("/library/home"); setTimeout(() => document.querySelector<HTMLElement>(".sh-stage")?.focus()); }}>Back to home</button></div>}
      <div id="Footer" className="f-BasicFooter"><div className="f-FooterLegend"><b>STEAM</b> Menu</div><div className="f-Spacer" /><div className="f-FooterLegend" id="hints" /></div>
    </>
  );
}
createRoot(document.querySelector("#screen")!).render(<Steam />);
createRoot(document.querySelector("#panel")!).render(<><h3>Quick Access settings</h3>{instance.content}</>);
