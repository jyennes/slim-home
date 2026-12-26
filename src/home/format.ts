export function playtime(minutes: number): string {
  if (minutes <= 0) return "Not played yet";
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${hours < 10 ? hours.toFixed(1).replace(/\.0$/, "") : Math.round(hours).toLocaleString("en-US")} hr`;
}

export function lastPlayed(seconds: number, now = new Date()): string {
  if (!seconds) return "Never played";
  const then = new Date(seconds * 1000);
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(then)) / 86_400_000);
  if (days <= 0) return "Played today";
  if (days === 1) return "Played yesterday";
  if (days < 30) return `Played ${days} days ago`;
  return `Played ${then.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** The same, to go under a "Last played" heading. */
export const lastPlayedShort = (seconds: number) => lastPlayed(seconds).replace(/^Played (.)/, (_, first) => first.toUpperCase());

export function clock(date: Date, h24: boolean): string {
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const hours = date.getHours();
  return h24 ? `${String(hours).padStart(2, "0")}:${minutes}` : `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

export const gigabytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;

/** The largest title, in u() units, that fits the space: long names and long words get smaller. */
export function titleSize(name: string, width: number): number {
  const word = Math.max(1, ...name.split(/\s+/).map((part) => part.length));
  const size = name.length <= 14 ? 76 : name.length <= 30 ? 60 : 44;
  return Math.max(30, Math.min(size, Math.floor(width / (word * 0.74))));
}
