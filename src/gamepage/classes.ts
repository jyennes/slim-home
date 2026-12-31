// Steam's class names for its game page, as Decky lists them. On Steam versions built with Vite, Decky 4 brings a list of its own.
import { appActionButtonClasses, appDetailsClasses, appDetailsHeaderClasses, basicAppDetailsSectionStylerClasses, playSectionClasses } from "@decky/ui";
import type { SteamClasses } from "./css";

export const classes = { page: appDetailsClasses, header: appDetailsHeaderClasses, play: playSectionClasses, basic: basicAppDetailsSectionStylerClasses, action: appActionButtonClasses } as unknown as SteamClasses;
