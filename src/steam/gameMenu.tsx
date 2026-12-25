import * as DFL from "@decky/ui";
import { Menu, MenuItem, showContextMenu } from "@decky/ui";
import { Component, ComponentType, ReactNode } from "react";
import { attempt } from "./globals";
import type { Game } from "./library";

export interface MenuAction {
  label: string;
  run: () => void;
}

type SteamMenu = ComponentType<Record<string, unknown>>;
let found: SteamMenu | null | undefined;

/** Steam's own game menu (favorites, collections, manage, properties), if this Steam version has it. */
function steamGameMenu(): SteamMenu | null {
  if (found !== undefined) return found;
  // Decky's search over Steam's internals. Newer than the typed API, so it may be missing.
  const findVar = (DFL as any).findVar as ((test: (value: any) => boolean) => any) | undefined;
  const menu = attempt(() => findVar?.((v) => !!(v?.prototype?.AddToFavorites && v.prototype.AddToNewCollection && v.prototype.BuildManageSubmenu)));
  // A small function that supplies the menu with Steam's navigation. Useless without the menu itself.
  const wrapper = menu && attempt(() => findVar?.((v) => {
    if (typeof v !== "function" || v === menu) return false;
    const source = String(v);
    return source.length < 400 && source.includes("navigator:") && source.includes("instance:");
  }));
  return (found = wrapper ?? null);
}

class Fallback extends Component<{ to: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[Slim Home] Steam's game menu failed, showing the short one", error);
  }
  render() {
    return this.state.failed ? this.props.to : this.props.children;
  }
}

const items = (actions: MenuAction[]) => actions.map(({ label, run }) => <MenuItem key={label} onClick={run}>{label}</MenuItem>);

export function openMenu(title: string, actions: MenuAction[], anchor?: EventTarget) {
  showContextMenu(<Menu label={title}>{items(actions)}</Menu>, anchor);
}

/** Steam's full menu with our actions added near the top, or a short menu when it cannot be used. */
export function openGameMenu(game: Game, play: MenuAction, extra: MenuAction[], anchor?: HTMLElement) {
  const SteamMenu = steamGameMenu();
  if (!SteamMenu) return openMenu(game.name, [play, ...extra], anchor);
  showContextMenu(
    <Fallback to={<Menu label={game.name}>{items([play, ...extra])}</Menu>}>
      <SteamMenu overview={game.overview} client="mostavailable" launchSource={100} bInGamepadUI ownerWindow={anchor?.ownerDocument.defaultView} additionalActions={items(extra)} />
    </Fallback>,
    anchor,
  );
}
