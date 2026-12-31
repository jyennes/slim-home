// A pretend Steam screensaver: screensaver() starts it, and any key or click ends it. Like Steam's, the slideshow is drawn
// through a React portal in a window of its own (a frame here). ?webscreensaver is one of Steam's others, a web page.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const g = globalThis as any;
const heard = new Set<(message: any) => void>();
let on = false;
const message = () => ({ Body: () => ({ active: () => on }) });
const set = (next: boolean) => void ((on = next), heard.forEach((f) => f(message())));
g.screensaver = () => set(true);

export const service = {
  GetActiveState: async () => message(),
  ForceScreensaver: async ({ enabled }: { enabled: boolean }) => set(enabled),
  RegisterForNotifyActiveStateChanged: (f: any) => (heard.add(f), { unregister: () => heard.delete(f) }),
};

export function SteamScreensaver() {
  const [active, setActive] = useState(false);
  useEffect(() => void heard.add(() => setActive(on)), []);
  return active ? <Popup /> : null;
}

function Popup() {
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement>();
  const web = new URLSearchParams(location.search).has("webscreensaver");
  useEffect(() => {
    const tree = { m_ID: web ? "ScreensaverBrowser" : "ScreensaverPopup", Root: { Element: box.current } };
    g.navTrees = [...(g.navTrees ?? []), tree];
    const doc = frame.current!.contentDocument!;
    const target = doc.body.appendChild(doc.createElement("div"));
    target.id = "browserview_target";
    // A moment later, as Steam does.
    const timer = setTimeout(() => setBody(target), 200);
    const end = () => set(false);
    for (const at of [doc, document]) at.addEventListener("keydown", end), at.addEventListener("pointerdown", end);
    return () => {
      clearTimeout(timer);
      g.navTrees = g.navTrees.filter((t: any) => t !== tree);
      for (const at of [document]) at.removeEventListener("keydown", end), at.removeEventListener("pointerdown", end);
    };
  }, []);
  return (
    <div ref={box} data-steam-screensaver="" style={{ position: "fixed", inset: 0, zIndex: 2147483600 }}>
      <iframe ref={frame} style={{ width: "100%", height: "100%", border: 0, background: "#000" }} />
      {body && createPortal(<div className="steam-slideshow" style={{ position: "fixed", inset: 0, background: "#234", color: "#fff" }}>Steam's own slideshow</div>, body)}
    </div>
  );
}
