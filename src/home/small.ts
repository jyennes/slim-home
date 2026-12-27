// The art of the small tiles in the Tiile U look: the game's wide art with its logo in the middle, because a square cut out of a
// cover often loses the name. Each is drawn once at the size it is shown and kept, so moving between tiles costs nothing. Wide art is
// large, so one is loaded at a time, never while a page turns, and only the finished picture is held. No React.
import { type Artwork, firstUsable, markBroken } from "../steam/artwork.ts";
import { drawMark, squareMark } from "./marks.ts";

export interface SmallJob {
  art: Artwork;
  /** In real pixels. */
  size: number;
  /** The tile's document, which is not the plugin's own. */
  page: Document;
  /** Whether it is on the page being looked at, which goes first. */
  near: () => boolean;
  done: (picture: HTMLCanvasElement) => void;
}

/** Between two pictures, so that a press is never kept waiting by more than one. */
const GAP_MS = 40;
/** A slow connection must not hold up the rest. */
const GIVE_UP_MS = 5000;
/** Some more than three pages of the smallest tiles in the Grid style. Each is about 0.1 MB on a Deck. */
const KEPT = 120;

const kept = new Map<string, HTMLCanvasElement>();
let jobs: SmallJob[] = [];
let busy = false;
let restUntil = 0;

/** Changes when any of the art does. Home forgets its art each time it is opened, so the lists themselves are not compared. */
export const smallKey = ({ chosen, hero, logo }: Artwork) => [...chosen, "", ...hero, "", ...logo].join(" ");

/** A picture that is finished already, latest use last. */
export function keptSmall(art: Artwork): HTMLCanvasElement | undefined {
  const key = smallKey(art), picture = kept.get(key);
  if (picture) kept.delete(key), kept.set(key, picture);
  return picture;
}

/** Nothing is drawn for this long, such as while a page turns. */
export const restSmall = (ms: number) => void (restUntil = Date.now() + ms);

/** Draws it when its turn comes. Returns what cancels that. */
export function askSmall(job: SmallJob): () => void {
  jobs.push(job);
  if (!busy) (busy = true), setTimeout(next, GAP_MS);
  return () => void (jobs = jobs.filter((other) => other !== job));
}

async function next() {
  const rest = restUntil - Date.now();
  if (rest > 0) return void setTimeout(next, rest);
  const job = jobs.find((waiting) => waiting.near()) ?? jobs[0];
  if (!job) return void (busy = false);
  jobs = jobs.filter((other) => other !== job);
  try {
    const picture = await draw(job);
    if (picture) {
      kept.set(smallKey(job.art), picture);
      if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
      job.done(picture);
    }
  } catch {
    // The tile keeps its cover.
  }
  setTimeout(next, GAP_MS);
}

async function draw({ art, size, page }: SmallJob): Promise<HTMLCanvasElement | undefined> {
  // The logo first: without one, the wide art is not needed. A store banner has the name on it, so it is no use as wide art.
  const logo = await load(art.logo);
  const hero = logo && (await load(art.hero.filter((url) => !art.banners.includes(url))));
  if (!logo || !hero) return;
  // A page may have begun to turn while they loaded.
  for (let rest; (rest = restUntil - Date.now()) > 0; ) await new Promise((done) => setTimeout(done, rest));
  const picture = page.createElement("canvas");
  picture.width = picture.height = size;
  const brush = picture.getContext("2d");
  if (!brush) return;
  brush.imageSmoothingQuality = "high";
  // Just inside the edges, as some art has a line there.
  const side = Math.min(hero.naturalWidth, hero.naturalHeight) * 0.96;
  brush.drawImage(hero, (hero.naturalWidth - side) / 2, (hero.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  const shade = brush.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.7);
  shade.addColorStop(0, "rgba(0, 0, 0, .42)");
  shade.addColorStop(1, "rgba(0, 0, 0, .08)");
  brush.fillStyle = shade;
  brush.fillRect(0, 0, size, size);
  const { width, height } = squareMark(logo.naturalWidth, logo.naturalHeight);
  drawMark(brush, logo, size / 2, size / 2, width * size, height * size, 0.012 * size);
  return picture;
}

/** The first that works. Not `firstLoadable`, which would hold on to it in place of the art that the selection needs. */
async function load(urls: string[]): Promise<HTMLImageElement | undefined> {
  for (let url; (url = urls[firstUsable(urls)]); ) {
    const image = new Image();
    image.src = url;
    let timer;
    const late = new Promise<true>((done) => (timer = setTimeout(done, GIVE_UP_MS, true)));
    try {
      if (await Promise.race([image.decode(), late])) return;
      if (image.naturalWidth && image.naturalHeight) return image;
      markBroken(url);
    } catch {
      markBroken(url);
    } finally {
      clearTimeout(timer);
    }
  }
  return undefined;
}
