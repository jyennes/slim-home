// A pretend Steam: the same global objects the plugin reads on a Deck, filled with made-up games.
// ?brokenlibrary makes our Library page fail, but not Home. ?games=2000 for a big library, ?games=0 for an empty one, ?broken to remove Steam's library.
const query = new URLSearchParams(location.search);
const g = globalThis as any;
const day = 86400, now = Math.floor(Date.now() / 1000);

export const events: string[] = (g.events = []);
export const log = (text: string) => {
  events.push(text);
  const el = document.querySelector("#log");
  if (el) el.textContent = text;
};

const titles = ["Ember Hollow", "Tidebreaker", "Neon Courier", "The Long Orchard", "Starfall Garrison", "Paper Kingdoms", "Drift Circuit 88", "Moss & Machine", "Below the Ninth Bell", "Cloudherd", "Iron Lantern", "Saltwind", "A Very Long Game Title: The Definitive Anniversary Collection of Everything", "Glasshouse"];
const count = Number(query.get("games") ?? titles.length);
const svg = (w: number, h: number, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}`;
const scene = (i: number, w: number, h: number) => {
  const hue = (i * 47 + 18) % 360, s = Math.min(w, h);
  return svg(w, h, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="hsl(${hue} 65% 24%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 75% 58%)"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.68}" cy="${h * 0.36}" r="${s * 0.2}" fill="hsl(${(hue + 50) % 360} 90% 80%)"/><path d="M0 ${h * 0.8}L${w * 0.22} ${h * 0.5}L${w * 0.4} ${h * 0.74}L${w * 0.62} ${h * 0.44}L${w} ${h * 0.82}V${h}H0Z" fill="hsl(${hue} 50% 14%)"/><path d="M0 ${h * 0.92}L${w * 0.3} ${h * 0.72}L${w * 0.7} ${h * 0.88}L${w} ${h * 0.7}V${h}H0Z" fill="hsl(${hue} 55% 8%)"/>`);
};
const logo = (name: string) => svg(900, 260, `<text x="0" y="200" font-family="Avenir Next,Arial" font-weight="800" font-size="${Math.min(130, 1150 / name.length)}" fill="#fff" letter-spacing="-2">${name.toUpperCase()}</text>`);

const apps = Array.from({ length: count }, (_, i) => ({
  appid: 9000001 + i, m_gameid: i === 5 ? "15564440312192434176" : String(9000001 + i), app_type: i === 5 ? 1073741824 : 1,
  display_name: titles[i] ?? `Sample Game ${i + 1}`, installed: i % 7 !== 6 || i > titles.length,
  minutes_playtime_forever: i === 3 ? 0 : 3100 - (i % 14) * 217, rt_last_time_played: i === 3 ? 0 : now - i * i * day,
  minutes_playtime_last_two_weeks: i < 4 && i !== 3 ? 340 - i * 95 : 0, review_percentage: 96 - (i % 14) * 3, size_on_disk: (6 + (i % 14) * 4.3) * 1024 ** 3, i,
}));
// ?status: a game that is running, one downloading, one paused, one that needs an update, and one queued.
if (query.has("status")) {
  [4, 7, 22, 20, 19].forEach((display_status, i) => apps[i] && Object.assign(apps[i], { local_per_client_data: { display_status, status_percentage: 0 } }));
  const active = { update_appid: apps[1]?.appid, overall_percent_complete: 40 };
  g.downloadsStore = { LocalDownloadOverview: active, GetDownloadItem: () => undefined };
  setInterval(() => (active.overall_percent_complete = (active.overall_percent_complete + 1) % 101), 1500);
}
const software = { appid: 8000001, app_type: 2, display_name: "Pixel Editor", installed: true, i: 20 };
if (!query.has("broken")) {
  const favorites = query.has("nofavorites") ? [] : apps.slice(0, 3);
  g.collectionStore = { GetCollection: (id: string) => id === "type-games" ? { allApps: apps } : id === "favorite" ? { allApps: favorites } : id === "deck-games" ? { allApps: apps.filter((a) => a.i % 3 === 0) } : undefined,
    userCollections: query.has("nocollections") ? [] : ["Cozy evenings", "Co-op with friends", "Finish these first", "RPG", "Short games", "Roguelikes and other things to play again"].map((displayName, n) => ({ id: `uc-${n}`, displayName, allApps: apps.filter((a) => a.i % (n + 2) === 1) })),
    allAppsCollection: { allApps: [...apps, software] } };
}
if (query.has("brokenlibrary")) {
  const get = g.collectionStore;
  g.collectionStore = { get GetCollection() { if (history.location.pathname === "/library") throw new Error("changed"); return get.GetCollection; }, get allAppsCollection() { if (history.location.pathname === "/library") throw new Error("changed"); return get.allAppsCollection; } };
}
g.appStore = {
  // Only a few covers are the user's own, as those are never replaced by a logo on a small tile.
  GetCustomVerticalCapsuleURLs: (a: any) => a.i === 7 ? ["data:image/png;base64,broken"] : a.i === 3 ? [scene(a.i, 600, 900)] : [],
  GetVerticalCapsuleURLForApp: (a: any) => a.i === 7 ? undefined : scene(a.i, 600, 900),
  GetCustomLandscapeImageURLs: (a: any) => [scene(a.i, 460, 215)],
  GetCustomHeroImageURLs: (a: any) => [scene(a.i, 1920, 620)],
  GetCustomLogoImageURLs: (a: any) => a.i === 4 || a.i === 12 ? [] : [logo(a.display_name)],
};
g.appAchievementProgressCache = { m_achievementProgress: { mapCache: new Map(apps.filter((a) => a.i % 5 !== 4).map((a) => [a.appid, { unlocked: 31 - (a.i % 14) * 2, total: 42 }])) } };
g.friendStore = { currentUserSteamID: 1, GetFriendState: () => ({ persona: { m_strPlayerName: "DeckPlayer", avatar_url_medium: scene(9, 64, 64) } }) };
// ?launch makes Steam open its game page and loading screen, as a Deck does. ?launch=cancel, =ask, =slow and =silent stand in
// for a cancelled launch, one with a question, one stuck on a step, and a Steam that no longer reports its steps.
const watchers: Record<string, Set<(...args: any[]) => void>> = {};
const register = (name: string) => (f: any) => ((watchers[name] ??= new Set()).add(f), { unregister: () => watchers[name].delete(f) });
export const launchWatchers = () => Object.values(watchers).reduce((n, set) => n + set.size, 0);
g.launchWatchers = launchWatchers;
async function launch(id: string) {
  const mode = query.get("launch");
  if (mode === null) return;
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const tell = (name: string, ...args: unknown[]) => mode !== "silent" && [...(watchers[name] ?? [])].forEach((f) => f(...args));
  const task = (name: string) => tell("TaskChange", 7, id, "LaunchApp", name, "");
  await wait(30);
  tell("Start", 7, id, "LaunchApp", 100);
  navigate(`/library/app/${apps.find((a) => a.m_gameid === id)?.appid ?? id}`);
  await wait(500);
  task("ShowLaunchOption"), task("SynchronizingCloud");
  if (mode === "cancel") return task("Cancelled"), tell("End", 7);
  if (mode === "slow") return task("ProcessingShaderCache");
  if (mode === "ask") return void document.body.insertAdjacentHTML("beforeend", '<div class="dialog-ModalPosition menu-back">Which save?</div>');
  navigate("/apprunning");
  task("CreatingProcess");
  await wait(1000);
  task("WaitingGameWindow");
  tell("Lifetime", { bRunning: true });
  g.quitGame = () => (tell("Lifetime", { bRunning: false }), navigate("/library/home"));
}
// The trackpads. Steam tells of them only in its keyboard's mode, and drops that unless it is asked for again. circle(2) goes round the left one twice
// in two seconds, circle(-1, 1, "right") back round the right one. g.pads says how it is now.
g.pads = { mode: false, analog: false, at: 0, ticks: 0, log: [] as string[] };
const pads = g.pads;
g.circle = async (turns = 1, seconds = Math.abs(turns), side = "left") => {
  const tell = (x: number, y: number) => {
    if (pads.mode && performance.now() - pads.at > 2500) pads.mode = false;
    if (pads.mode && pads.analog) [...(watchers.Analog ?? [])].forEach((f: any) => f(0, side === "left" ? 48 : 49, true, x, y));
    return pads.mode && pads.analog;
  };
  const steps = Math.ceil(seconds * 120), start = performance.now();
  for (let i = 0; i <= steps; ) {
    const angle = -2 * Math.PI * turns * (i / steps);
    if (tell(Math.cos(angle) * 0.8, Math.sin(angle) * 0.8) && !i) document.activeElement?.dispatchEvent(new CustomEvent("vgp_onbuttondown", { bubbles: true, cancelable: true, detail: { button: side === "left" ? 19 : 21 } }));
    await new Promise((done) => setTimeout(done, 8));
    i = Math.max(i + 1, Math.min(steps, Math.round((performance.now() - start) * 0.12))) ;
  }
  tell(0, 0);
};
// ?wifi=1, 2 or 3 (bars), =wired, =off, or =unknown for a Steam that does not say.
const wifi = new URLSearchParams(location.search).get("wifi") ?? "3";
if (wifi !== "unknown") g.SystemNetworkStore = { isAwaitingInitialNetworkState: false, hasNetworkConnection: wifi !== "off", wirelessNetworkDevice: Number(wifi) ? { estate: 5, wireless: { aps: [{ is_active: false, estrength: 4 }, { is_active: true, estrength: Number(wifi) }] } } : null };
g.SteamClient = {
  Input: {
    RegisterForControllerAnalogInputMessages: register("Analog"),
    EnableControllerAnalogInputMessages: (on: boolean) => void (pads.analog = on),
    SetKeyboardActionset: (on: boolean) => { if (on !== pads.mode) pads.log.push(`${on ? "on" : "off"} ${page()}`); Object.assign(pads, { mode: on, at: performance.now() }); },
    TriggerSimpleHapticEvent: () => void pads.ticks++,
  },
  Apps: { RunGame: async (id: string) => (log(`RunGame ${id}`), launch(id)), ...Object.fromEntries(["Start", "TaskChange", "UserRequest", "ShowError", "End"].map((n) => [`RegisterForGameAction${n}`, register(n)])) },
  GameSessions: { RegisterForAppLifetimeNotifications: register("Lifetime") },
  System: { RegisterForBatteryStateChanges: (f: any) => (f({ bHasBattery: true, flLevel: 0.82, eACState: 1 }), { unregister() {} }) },
};

const listeners = new Set<() => void>();
const history = { location: { pathname: "/library/home" }, replace: (path: string) => navigate(path), listen: (f: () => void) => (listeners.add(f), () => listeners.delete(f)) };
export function navigate(path: string) {
  history.location = { pathname: path };
  log(`page ${path}`);
  listeners.forEach((f) => f());
}
export const onNavigate = (f: () => void) => void listeners.add(f);
export const page = () => history.location.pathname;
// Steam's menus. sideMenu(1) opens the Steam menu, sideMenu(2) Quick Access, sideMenu(0) closes them.
const menuListeners = new Set<() => void>();
const MenuStore = { m_eOpenSideMenu: 0, [Symbol("mobx administration")]: { observe_: (f: () => void) => (menuListeners.add(f), () => menuListeners.delete(f)) } };
g.sideMenu = (n: number) => { MenuStore.m_eOpenSideMenu = n; menuListeners.forEach((f) => f()); };
g.SteamUIStore = { WindowStore: { GamepadUIMainWindowInstance: { m_history: history, MenuStore } }, m_GamepadUIAudioStore: { PlayAudioURL: (url: string) => void (g.sounds ??= []).push(url) } };

// Updates never leave the preview: GitHub is faked. ?update makes a newer release appear, and ?testupdate a newer test version.
const release = (version: string, prerelease = false) => ({
  tag_name: `v${version}`, prerelease,
  assets: [{ name: `SlimHome-v${version}.zip`, digest: `sha256:${"a".repeat(64)}`, browser_download_url: `https://github.com/jyennes/slim-home/releases/download/v${version}/SlimHome-v${version}.zip` }],
});
g.fetch = async (url: string) => ({ ok: !query.has("offline"), status: 503, json: async () => {
  const latest = release(query.has("update") ? "9.0.0" : "0.0.1");
  return url.endsWith("/latest") ? latest : [...(query.has("testupdate") ? [release("9.1.0-beta.1", true)] : []), latest];
} });
g.DeckyBackend = { call: async (...args: unknown[]) => log(`Decky ${args.join(" ")}`) };

// Like Steam, whose outermost element lets no controller press reach the document.
document.documentElement.addEventListener("vgp_onbuttondown", (event) => event.stopPropagation());
