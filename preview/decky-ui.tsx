// Stand-ins for Steam's components, driven by the keyboard. Only used by the browser preview.
import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import { service } from "./screensaver";
import { log, navigate } from "./steam";

export const GamepadButton = { OK: 1, CANCEL: 2, SECONDARY: 3, OPTIONS: 4, BUMPER_LEFT: 5, BUMPER_RIGHT: 6, TRIGGER_LEFT: 7, TRIGGER_RIGHT: 8, DIR_UP: 9, DIR_DOWN: 10, DIR_LEFT: 11, DIR_RIGHT: 12, START: 14, LPAD_TOUCH: 19, LPAD_CLICK: 20, RPAD_TOUCH: 21, RPAD_CLICK: 22, REAR_LEFT_UPPER: 23, REAR_LEFT_LOWER: 24, REAR_RIGHT_UPPER: 25, REAR_RIGHT_LOWER: 26 };
const KEYS: Record<string, [string, number]> = {
  ArrowUp: ["onGamepadDirection", 9], ArrowDown: ["onGamepadDirection", 10], ArrowLeft: ["onGamepadDirection", 11], ArrowRight: ["onGamepadDirection", 12],
  Enter: ["onOKButton", 1], Escape: ["onButtonDown", 2], q: ["onButtonDown", 5], e: ["onButtonDown", 6], z: ["onButtonDown", 7], c: ["onButtonDown", 8], "1": ["onButtonDown", 23], "2": ["onButtonDown", 25],
  x: ["onSecondaryButton", 3], y: ["onOptionsButton", 4], m: ["onMenuButton", 14],
};

export function Focusable({ children, autoFocus, noFocusRing, onGamepadDirection, onButtonDown, onButtonUp, onOKButton, onSecondaryButton, onOptionsButton, onMenuButton, onOKActionDescription, onOptionsActionDescription, onSecondaryActionDescription, actionDescriptionMap, ...rest }: any) {
  const el = useRef<HTMLDivElement>(null);
  // Like Steam, keep the first render's handlers.
  const first = useRef<any>({ onGamepadDirection, onButtonDown, onOKButton, onSecondaryButton, onOptionsButton, onMenuButton });
  useEffect(() => {
    const pad = (e: any) => { first.current.onButtonDown?.(e); if (!e.defaultPrevented) log(`Steam handles button ${e.detail.button}`); };
    el.current?.addEventListener("vgp_onbuttondown", pad);
    return () => el.current?.removeEventListener("vgp_onbuttondown", pad);
  }, []);
  useEffect(() => { if (autoFocus) el.current?.focus(); }, []);
  useEffect(() => { if (onOKActionDescription) document.querySelector("#hints")!.textContent = `${actionDescriptionMap ? `L2 ${actionDescriptionMap[7]}   R2 ${actionDescriptionMap[8]}   ` : ""}Ⓐ ${onOKActionDescription}   ${onSecondaryActionDescription ? `Ⓧ ${onSecondaryActionDescription}   ` : ""}Ⓨ ${onOptionsActionDescription}`; });
  return (
    <div {...rest} ref={el} tabIndex={0} onKeyDown={(e) => {
      const [name, button] = KEYS[e.key] ?? [];
      if (!name || e.metaKey || e.ctrlKey) return;
      let handled = false;
      first.current[name]?.({ detail: { button }, preventDefault: () => (handled = true), stopPropagation() {} });
      if (handled) e.preventDefault();
      else log(`Steam handles button ${button}`);
    }}>{children}</div>
  );
}

export const Navigation = {
  Navigate: navigate,
  NavigateToLibraryTab: () => navigate("/library"),
  NavigateToSteamWeb: (url: string) => navigate(url),
  NavigateToExternalWeb: (url: string) => navigate(url),
  CloseSideMenus: () => (globalThis as any).sideMenu(0),
  NavigateToChat: () => navigate("/chat"),
  OpenPowerMenu: () => log("power menu"),
};

export const Menu = ({ label, children }: any) => <div className="menu m-contextMenuContents"><b className="m-BasicContextMenuHeader">{label}</b>{children}</div>;
export const MenuItem = ({ onClick, children }: any) => <button className="m-contextMenuItem" onFocus={(e) => e.currentTarget.classList.add("gpfocus")} onBlur={(e) => e.currentTarget.classList.remove("gpfocus")} onClick={onClick}>{children}</button>;
export function showContextMenu(menu: any) {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const back = document.activeElement as HTMLElement;
  const close = () => { root.unmount(); host.remove(); if (back?.isConnected) back.focus(); };
  root.render(<div className="menu-back" onClick={() => setTimeout(close)} onKeyDown={(e) => {
    const all = [...host.querySelectorAll("button")];
    const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (by) all[(all.indexOf(document.activeElement as any) + by + all.length) % all.length].focus();
    if (e.key === "Escape") close();
  }}>{menu}</div>);
  setTimeout(() => host.querySelector("button")?.focus(), 30);
}

// ?steammenu stands in for Steam's full game menu, ?menucrash for one that breaks after a Steam update.
const mode = new URLSearchParams(location.search);
class LibraryContextMenu { AddToFavorites() {} AddToNewCollection() {} BuildManageSubmenu() {} }
function FullMenu({ overview, additionalActions }: any) {
  if (mode.has("menucrash")) throw new Error("menu changed");
  return <Menu label={overview.display_name}><MenuItem>Play</MenuItem>{additionalActions}<MenuItem>Add to Favorites</MenuItem><MenuItem>Add to</MenuItem><MenuItem>Manage</MenuItem><MenuItem>Properties…</MenuItem></Menu>;
}
const SteamMenu = (props: any) => <FullMenu {...{ navigator: 0, instance: 0, ...props }} />;
export const findModuleExport = (test: any) => [service].find(test);
export const findVar = (test: any) => mode.has("steammenu") || mode.has("menucrash") ? [LibraryContextMenu, SteamMenu].find(test) : undefined;
export const Router = { get MainRunningApp() { return (globalThis as any).runningGame; } };
export const ButtonItem = ({ description, disabled, onClick, children }: any) => <div><button className="wide" disabled={disabled} onClick={onClick}>{children}</button><p>{description}</p></div>;
export const DialogButton = ({ onOKActionDescription, className = "", ...rest }: any) => <button {...rest} className={`DialogButton ${className}`} />;
export const Field = ({ children }: any) => <div>{children}</div>;
export const ModalRoot = ({ children }: any) => <div className="menu">{children}</div>;
export const ConfirmModal = ({ strTitle, strDescription, strOKButtonText, onOK }: any) => <div className="menu"><b>{strTitle}</b><p>{strDescription}</p><button onClick={onOK}>{strOKButtonText}</button><button>Cancel</button></div>;
export const showModal = (modal: any) => showContextMenu(modal);
export const PanelSection = ({ title, children }: any) => <section><h4>{title}</h4>{children}</section>;
export const PanelSectionRow = ({ children }: any) => <div className="row">{children}</div>;
export const ToggleField = ({ label, description, checked, onChange }: any) => <label title={description}>{label}<input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /></label>;
// Like Steam's: the button shows the chosen label, which can hold more than text, and the list opens over the page.
export const DropdownItem = ({ layout, label, rgOptions, selectedOption, onChange }: any) => (
  <label className={layout}>{label}<button className="select" aria-label={label} onClick={() => showContextMenu(<Menu label={label}>{rgOptions.map((o: any, i: number) => o.bIsSeparator ? <hr key={i} /> : <MenuItem key={o.data} onClick={() => onChange(o)}>{o.label}</MenuItem>)}</Menu>)}>{rgOptions.find((o: any) => o.data === selectedOption)?.label}<i>▾</i></button></label>
);

// Steam's generated class names, as Decky lists them. ?renamed drops one, as a Steam update might.
const names = (prefix: string, ...list: string[]) => Object.fromEntries(list.map((n) => [n, `${prefix}-${n}`]));
export const appDetailsClasses = names("d", mode.has("renamed") ? "x" : "InnerContainer", "Header", "ScrollContainer", "AppDetailsOverviewPanel");
export const appDetailsHeaderClasses = names("h", "TopCapsule", "HeaderBackgroundImage", "ImgContainer", "ImgSrc", "ImgBlur", "BoxSizerContainer", "BoxSizerValidRegion", "BoxSizer", "TitleImageContainer", "TitleLogo");
export const playSectionClasses = names("p", "CloudStatusRow", "MenuButton", "GameStatsSection", "GameStat", "GameStatRight");
export const basicAppDetailsSectionStylerClasses = names("b", "AppDetailsRoot", "PlaySection", "ActionRow", "ActionButtonAndStatusPanel", "AppActionButton", "AppButtons");
export const gamepadDialogClasses = names("dialog", "ModalPosition", "Field", "HighlightOnFocus", "Toggle", "On", "Disabled", "ToggleRail", "ToggleSwitch");
export const appActionButtonClasses = names("a", "ButtonChild", "Green", "PlayButton", "ButtonText");

// Steam's menus. ?renamedmenus drops a name from each.
const menuNames = (prefix: string, last: string, ...list: string[]) => names(prefix, ...list, ...(mode.has("renamedmenus") ? [] : [last]));
export const footerClasses = menuNames("f", "Spacer", "BasicFooter", "QuickAccessFooter", "FooterLegend");
export const gamepadContextMenuClasses = menuNames("m", "contextMenuItem", "contextMenuContents", "BasicContextMenuHeader", "Focused", "active", "Destructive");
export const mainMenuAppRunningClasses = names("r", "NavigationColumn", "AppColumn", "NavigationMenuItem", "Active");
export const quickAccessMenuClasses = menuNames("q", "Tab", "QuickAccessMenu", "PanelSection", "PanelSectionRow", "PanelSectionTitle");
export const pagedClasses = names("paged", "PagedSettingsDialog", "PagedSettingsDialog_PageListColumn", "PagedSettingsDialog_PageList", "PagedSettingsDialog_PageListItem", "Active");
export const findClassModule = (test: any) => [pagedClasses].find(test);
export const getGamepadNavigationTrees = () => (globalThis as any).navTrees;
