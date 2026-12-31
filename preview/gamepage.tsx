// A rough copy of Steam's game page: the same nesting and class names, with Steam's usual short header.
import { appActionButtonClasses as a, appDetailsClasses as d, appDetailsHeaderClasses as h, basicAppDetailsSectionStylerClasses as b, playSectionClasses as p } from "./decky-ui";
import { useEffect, useRef, useState } from "react";
import { navigate } from "./steam";

const g = globalThis as any;
// ?install: a game that is not installed. ?stream: one that can also be played from another device.
const mode = new URLSearchParams(location.search);
const round = { width: 48, height: 48, padding: 7, border: 0, background: "#acb2c924", color: "#fff", display: "flex", justifyContent: "center", alignItems: "center", position: "relative" } as const;
const focus = { onFocus: (e: any) => e.currentTarget.classList.add("gpfocus"), onBlur: (e: any) => e.currentTarget.classList.remove("gpfocus") };
export function GamePage({ appid }: { appid: number }) {
  const app = g.collectionStore.allAppsCollection.allApps.find((x: any) => x.appid === appid);
  const [hero] = g.appStore.GetCustomHeroImageURLs(app), [logo] = g.appStore.GetCustomLogoImageURLs(app);
  const [art, setArt] = useState(!mode.has("slowart")), [words, setWords] = useState(!mode.has("slowart"));
  // ?slowart: Steam's art takes a second, and its logo half of one.
  useEffect(() => { if (art) return; const a = setTimeout(setArt, 1000, true), b = setTimeout(setWords, 500, true); return () => (clearTimeout(a), clearTimeout(b)); }, []);
  const installed = !mode.has("install");
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const focus = () => row.current!.querySelector("button")!.focus();
    if (g.steamArrived !== false) return focus();
    addEventListener("steam-arrived", focus, { once: true });
    return () => removeEventListener("steam-arrived", focus);
  }, [appid]);
  // Like Steam: which arrows move between the buttons comes from the direction their row is drawn in.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const all = [...row.current!.querySelectorAll("button")], at = all.indexOf(document.activeElement as HTMLButtonElement);
      const down = getComputedStyle(row.current!).flexDirection === "column";
      const by = e.key === (down ? "ArrowDown" : "ArrowRight") ? 1 : e.key === (down ? "ArrowUp" : "ArrowLeft") ? -1 : 0;
      if (by && at >= 0) { all[at + by]?.focus(); e.preventDefault(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className={d.ScrollContainer} style={{ position: "fixed", inset: 0, zIndex: 4, overflowY: "auto", background: "#23262e" }}>
      <div className={d.InnerContainer ?? "renamed"} style={{ position: "relative" }}>
        <div className={d.Header} style={{ position: "relative", height: 250 }}>
          <div className={h.TopCapsule} style={{ height: 250 }}>
            <div className={h.HeaderBackgroundImage} style={{ position: "relative", height: 250 }}>
              {/* First a blurred copy with the same class, as Steam has it. */}<canvas className={`${h.ImgSrc} ${h.ImgBlur}`} width={192} height={62} style={{ position: "absolute", inset: 0 }} /><div className={h.ImgContainer} style={{ height: 250 }}><img className={h.ImgSrc} src={art ? hero : undefined} style={{ width: "100%", height: 250, objectFit: "cover", display: "block" }} /></div>
            </div>
            <div className={h.BoxSizerContainer} style={{ position: "absolute", inset: "16px 26px" }}><div className={h.BoxSizerValidRegion}><div className={h.BoxSizer}><div className={h.TitleImageContainer}>
              {logo && words && <img className={h.TitleLogo} src={logo} style={{ height: 120 }} />}
            </div></div></div></div>
          </div>
        </div>
        <div className={d.AppDetailsOverviewPanel}><div style={{ position: "relative" }}>
          <div style={{ position: "absolute", top: 0, width: "100%", height: 450, background: "#333a" }} />
          <div className={b.AppDetailsRoot}>
            {/* The row's display and direction are Steam's own: that direction is also how it moves the controller. */}
            <div className={`${b.PlaySection} gpfocuswithin`} style={{ padding: "16px 2.8vw" }}><div ref={row} className={b.ActionRow} style={{ display: "flex", flexFlow: "row", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
              <div className={b.ActionButtonAndStatusPanel} style={{ display: "flex", flexFlow: "column" }}><div className={`${b.AppActionButton} ${installed ? a.Green : ""}`} style={{ display: "flex", minWidth: 210, height: 48, background: "#dcdedf2b" }}>
                <button {...focus} className={`${a.PlayButton} ${a.ButtonChild}`} onClick={() => g.SteamClient.Apps.RunGame(app.m_gameid)} style={{ flex: 1, height: 48, padding: "0 20px", border: 0, background: installed ? "#59bf40" : "#1a9fff", display: "flex", alignItems: "center", gap: 20 }}><svg width="18" height="20"><path d="M0 0L18 10L0 20Z" fill="#fff" /></svg><div className={a.ButtonText} style={{ color: "#fff", fontSize: 16 }}>{installed ? "Play" : "Install"}</div></button>
                {mode.has("stream") && <button {...focus} className={a.ButtonChild} style={{ width: 40, border: 0 }}>▾</button>}
              </div></div>
              <div style={{ flex: "auto", display: "flex", flexWrap: "wrap", maxHeight: 46, overflow: "hidden", position: "relative" }}><div className={p.GameStatsSection} style={{ display: "flex", gap: 20, width: "100%" }}>
                {[["Last Played", "Jul 12"], ["Play Time", "36.7 hours"]].map(([label, value]) => <div key={label} className={p.GameStat}><div className={p.GameStatRight} style={{ display: "flex", flexFlow: "column" }}><div style={{ fontSize: 12, fontWeight: 700, lineHeight: "22px", letterSpacing: .5, textTransform: "uppercase", color: "#ffffffb3" }}>{label}</div><div style={{ fontSize: 16 }}>{value}</div></div></div>)}
              </div></div>
              <div className={b.AppButtons} style={{ display: "flex", flexFlow: "row" }}>
                <div><button {...focus} className={p.MenuButton} style={round} onClick={() => navigate("/controller")}><svg width="24" height="24"><rect y="6" width="24" height="13" rx="6" fill="currentColor" /></svg></button></div>
                <div style={{ marginInlineStart: 10 }}><button {...focus} className={p.MenuButton} style={round} onClick={() => navigate("/library/home")}><svg width="24" height="24"><circle cx="12" cy="12" r="9" fill="currentColor" /></svg></button></div>
              </div>
            </div></div>
            <div className={p.CloudStatusRow} style={{ display: "flex", justifyContent: "center", height: 30 }}>Steam Cloud: Up to date</div>
            <div style={{ padding: 24 }}>{["Store", "Achievements", "Activity"].map((t) => <div key={t} style={{ height: 300, margin: "0 0 12px", padding: 16, background: "#0e141b" }}>{t}</div>)}</div>
          </div>
        </div></div>
      </div>
    </div>
  );
}
