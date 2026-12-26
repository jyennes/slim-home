import { Navigation } from "@decky/ui";
import { attempt, steam } from "./globals";
import type { Game } from "./library";
import { replacePage } from "./shell";

export const KOFI = "https://ko-fi.com/checkpointdb";

export const go = {
  store: () => Navigation.NavigateToSteamWeb("https://store.steampowered.com/"),
  library: () => Navigation.NavigateToLibraryTab(),
  screenshots: () => Navigation.Navigate("/media"),
  downloads: () => Navigation.Navigate("/downloads"),
  friends: () => Navigation.NavigateToChat(),
  search: () => Navigation.Navigate("/search"),
  settings: () => Navigation.Navigate("/settings"),
  /** Opens in Steam's browser. Quick Access would otherwise stay open over the page. */
  support: () => {
    Navigation.CloseSideMenus();
    Navigation.NavigateToExternalWeb(KOFI);
  },
  power: () => Navigation.OpenPowerMenu(),
  game: (game: Game) => Navigation.Navigate(`/library/app/${game.appid}`),
  achievements: (game: Game) => Navigation.Navigate(`/library/app/${game.appid}/achievements/my/individual`),
};

/** From one game page to another, so B still leads back to where the user came from. */
export function showGameInstead(game: Game) {
  try {
    replacePage(`/library/app/${game.appid}`);
  } catch {
    go.game(game);
  }
}

/** Start the game, or Steam's install dialog if it is not installed. False if Steam could not be asked. */
export async function play(game: Game): Promise<boolean> {
  try {
    const { Apps } = steam.client;
    await Apps.RunGame(game.gameid, "", -1, 100);
    return true;
  } catch (error) {
    console.error("[Slim Home] could not start the game, opening its page", error);
    go.game(game);
    return false;
  }
}

const SOUNDS = {
  move: "deck_ui_navigation.wav",
  tab: "deck_ui_tab_transition_01.wav",
  select: "deck_ui_default_activation.wav",
  launch: "deck_ui_launch_game.wav",
};

/** Steam's own interface sounds; nothing is bundled. */
export function playSound(name: keyof typeof SOUNDS) {
  attempt(() => {
    const result = steam.ui?.m_GamepadUIAudioStore?.PlayAudioURL?.(`/sounds/${SOUNDS[name]}`);
    void Promise.resolve(result).catch(() => {});
  });
}
