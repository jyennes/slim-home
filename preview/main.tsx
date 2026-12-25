import "./steam";
import { useReducer, useEffect } from "react";
import { createRoot } from "react-dom/client";
import plugin from "../src/index";
import { patches } from "./decky-api";
import { navigate, onNavigate, page } from "./steam";

let instance = (plugin as any)();
// What Decky does for an update: stop the old plugin, start the new one, and redraw nothing.
(globalThis as any).stopPlugin = () => instance.onDismount();
(globalThis as any).startPlugin = () => void (instance = (plugin as any)());
const steamHome = <div className="native">Steam's own home</div>;

function Steam() {
  const [, render] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onNavigate(render), []);
  const route = patches.reduce((r, patch) => patch(r), { children: steamHome } as any);
  return (
    <>
      <div className="steam-top">Steam's top bar</div>
      <main>{route.children}</main>
      {page() !== "/library/home" && <div className="page"><h2>{page()}</h2><button autoFocus onClick={() => { navigate("/library/home"); setTimeout(() => document.querySelector<HTMLElement>(".sh-stage")?.focus()); }}>Back to home</button></div>}
      <div className="steam-foot"><b>STEAM</b> Menu <span id="hints" /></div>
    </>
  );
}
createRoot(document.querySelector("#screen")!).render(<Steam />);
createRoot(document.querySelector("#panel")!).render(<><h3>Quick Access settings</h3>{instance.content}</>);
