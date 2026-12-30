// Steam's UI keeps its data in global objects that are not a public API and can change in any
// Steam update. All of them are reached through here and every read is guarded.

export type Loose = any;
const root = globalThis as Loose;

export const steam = {
  get client(): Loose { return root.SteamClient; },
  get collections(): Loose { return root.collectionStore; },
  get apps(): Loose { return root.appStore; },
  get ui(): Loose { return root.SteamUIStore; },
  get friends(): Loose { return root.friendStore; },
  get downloads(): Loose { return root.downloadsStore; },
  get words(): Loose { return root.LocalizationManager; },
  get network(): Loose { return root.SystemNetworkStore; },
  get achievements(): Loose { return root.appAchievementProgressCache; },
};

/** Run a read that may throw because Steam changed, returning undefined instead. */
export function attempt<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

/** Steam's own word for something, in the user's language, or the English one given. */
export function word(token: string, english: string): string {
  const found = attempt(() => steam.words?.LocalizeString?.(token));
  return typeof found === "string" && found && !found.startsWith("#") ? found : english;
}
