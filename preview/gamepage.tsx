// A rough copy of Steam's game page: the same nesting and class names, with Steam's usual short header.
import { appActionButtonClasses as a, appDetailsClasses as d, appDetailsHeaderClasses as h, basicAppDetailsSectionStylerClasses as b, playSectionClasses as p } from "./decky-ui";
import { navigate } from "./steam";

const g = globalThis as any;
export function GamePage({ appid }: { appid: number }) {
  const app = g.collectionStore.allAppsCollection.allApps.find((x: any) => x.appid === appid);
  const [hero] = g.appStore.GetCustomHeroImageURLs(app), [logo] = g.appStore.GetCustomLogoImageURLs(app);
  return (
    <div className={d.ScrollContainer} style={{ position: "fixed", inset: 0, zIndex: 4, overflowY: "auto", background: "#23262e" }}>
      <div className={d.InnerContainer ?? "renamed"} style={{ position: "relative" }}>
        <div className={d.Header} style={{ position: "relative", height: 250 }}>
          <div className={h.TopCapsule} style={{ height: 250 }}>
            <div className={h.HeaderBackgroundImage} style={{ position: "relative", height: 250 }}>
              <div className={h.ImgContainer} style={{ height: 250 }}><img className={h.ImgSrc} src={hero} style={{ width: "100%", height: 250, objectFit: "cover", display: "block" }} /></div>
            </div>
            <div className={h.BoxSizerContainer} style={{ position: "absolute", inset: "16px 26px" }}><div className={h.BoxSizerValidRegion}><div className={h.BoxSizer}><div className={h.TitleImageContainer}>
              {logo && <img className={h.TitleLogo} src={logo} style={{ height: 120 }} />}
            </div></div></div></div>
          </div>
        </div>
        <div className={d.AppDetailsOverviewPanel}><div style={{ position: "relative" }}>
          <div style={{ position: "absolute", top: 0, width: "100%", height: 450, background: "#333a" }} />
          <div className={b.AppDetailsRoot}>
            <div className={`${b.PlaySection} gpfocuswithin`} style={{ height: 80, padding: "16px 24px", boxSizing: "border-box", display: "flex", gap: 20 }}>
              <div className={`${b.AppActionButton} ${a.Green}`} style={{ width: 210, height: 48 }}><div className={`${a.PlayButton} ${a.ButtonChild} gpfocus`} onClick={() => g.SteamClient.Apps.RunGame(app.m_gameid)} style={{ height: 48, background: "#59bf40", display: "grid", placeItems: "center" }}><div className={a.ButtonText} style={{ color: "#fff" }}>Play</div></div></div>
              <div style={{ flex: 1 }}>Last Played<br />Today</div>
              <div className={b.AppButtons}><button className={p.MenuButton} style={{ width: 48, height: 48 }} onClick={() => navigate("/library/home")}>Back</button></div>
            </div>
            <div className={p.CloudStatusRow} style={{ display: "flex", justifyContent: "center", height: 30 }}>Steam Cloud: Up to date</div>
            <div style={{ padding: 24 }}>{["Store", "Achievements", "Activity"].map((t) => <div key={t} style={{ height: 300, margin: "0 0 12px", padding: 16, background: "#0e141b" }}>{t}</div>)}</div>
          </div>
        </div></div>
      </div>
    </div>
  );
}
