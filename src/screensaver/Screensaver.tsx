// Our games in place of Steam's game slideshow. Steam decides when it starts and ends, and a press ends it as always. Until
// our first picture is ready, and if anything is missing, Steam's own slideshow shows.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import * as format from "../home/format";
import { getSettings, useSettings } from "../settings";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { useClock } from "../steam/hooks";
import { achievementsOf, type Game, readLibrary } from "../steam/library";
import { lastError } from "../HomeSwitch";
import { slideshow, watchScreensaver } from "../steam/screensaver";
import { shuffled } from "./order";

const EACH_MS = 20_000;
const FADE_MS = 2000;
/** Steam makes its window a moment after it says that the screensaver is on. */
const LOOK_MS = 150, LOOKS = 40;

interface Slide {
  id: number;
  game: Game;
  hero: string;
  logo?: string;
}

const CSS = `
.sv-root { position: fixed; inset: 0; z-index: 10; overflow: hidden; background: #000; color: #fff; font-family: "Motiva Sans", Arial, sans-serif; cursor: none; }
:has(> .sv-root) > :not(.sv-root) { display: none !important; }
.sv-slide { position: absolute; inset: 0; background: #000; animation: sv-in ${FADE_MS}ms ease-in-out both; }
.sv-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; animation: sv-drift ${EACH_MS + FADE_MS * 2}ms linear both; }
.sv-slide[data-side=right] .sv-art { animation-name: sv-back; }
.sv-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, .4), transparent 22%, transparent 52%, rgba(0, 0, 0, .78)); }
.sv-info { position: absolute; left: 4.5vw; right: 4.5vw; bottom: 7vh; display: flex; align-items: flex-end; justify-content: space-between; gap: 4vw; text-shadow: 0 1px 6px rgba(0, 0, 0, .7); }
.sv-slide[data-side=right] .sv-info { flex-direction: row-reverse; }
.sv-game { display: flex; flex-direction: column; gap: 2.2vh; align-items: flex-start; min-width: 0; }
.sv-slide[data-side=right] .sv-game { align-items: flex-end; text-align: right; }
.sv-game img { display: block; max-width: 34vw; max-height: 22vh; filter: drop-shadow(0 2px 8px rgba(0, 0, 0, .6)); }
.sv-game b { font-size: 4vw; line-height: 1.1; }
.sv-game span { font-size: 1.55vw; opacity: .85; }
.sv-clock { flex: none; font-size: 4.2vw; line-height: 1; font-weight: 300; font-variant-numeric: tabular-nums; }
@keyframes sv-in { from { opacity: 0; } }
@keyframes sv-drift { from { transform: scale(1.04); } to { transform: scale(1.12) translate(-1.6%, -1%); } }
@keyframes sv-back { from { transform: scale(1.12) translate(1.6%, -1%); } to { transform: scale(1.04); } }
@media (prefers-reduced-motion: reduce) { .sv-art { animation: none; } }
`;

const facts = (game: Game) => {
  const earned = achievementsOf(game);
  return [game.playtime > 0 && `${format.playtime(game.playtime)} played`, !!earned?.total && `${earned.unlocked} of ${earned.total} achievements`].filter(Boolean).join("  ·  ");
};

function Clock() {
  const now = useClock(true);
  return <div className="sv-clock">{format.clock(now, getSettings().clock24)}</div>;
}

function Slides({ into }: { into: HTMLElement }) {
  /** The one on screen, and the one that fades in over it. */
  const [slides, setSlides] = useState<Slide[]>([]);
  useEffect(() => {
    let ended = false, timer: ReturnType<typeof setTimeout> | undefined;
    const list = shuffled(readLibrary(getSettings())?.games ?? []);
    let next = 0, id = 0;
    /** The next game that has art. A plain banner has the name on it, and is too small for this. */
    const load = async (): Promise<Slide | undefined> => {
      for (let tries = 0; tries < list.length && !ended; tries++) {
        const game = list[next++ % list.length];
        const { hero, banners, logo } = artworkOf(game);
        const art = await firstLoadable(hero.filter((url) => !banners.includes(url)));
        if (art) return { id: id++, game, hero: art, logo: await firstLoadable(logo) };
      }
      return undefined;
    };
    void (async () => {
      for (let slide = await load(); slide && !ended; ) {
        const shown: Slide = slide;
        setSlides((old) => [...old.slice(-1), shown]);
        const rest = new Promise((done) => (timer = setTimeout(done, EACH_MS)));
        const following = await load();
        await rest;
        // Only one game has art: it stays.
        slide = following?.game === shown.game ? undefined : following;
      }
    })();
    return () => {
      ended = true;
      clearTimeout(timer);
    };
  }, []);
  if (!slides.length) return null;
  return createPortal(
    <div className="sv-root" data-slim-home-screensaver="">
      <style>{CSS}</style>
      {slides.map(({ id, game, hero, logo }) => (
        // The logo and clock change sides, so that nothing bright stays in one place.
        <div key={id} className="sv-slide" data-side={id % 2 ? "right" : "left"}>
          <img className="sv-art" src={hero} alt="" decoding="sync" />
          <div className="sv-shade" />
          <div className="sv-info">
            <div className="sv-game">{logo ? <img src={logo} alt={game.name} decoding="sync" /> : <b>{game.name}</b>}<span>{facts(game)}</span></div>
            <Clock />
          </div>
        </div>
      ))}
    </div>,
    into,
  );
}

/** Decky always keeps this in Steam's window. It does nothing until Steam's screensaver starts. */
export function Screensaver() {
  const { enabled, screensaver } = useSettings();
  const [into, setInto] = useState<HTMLElement>();
  useEffect(() => {
    if (!enabled || !screensaver) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (left: number) => {
      const found = slideshow();
      if (found) setInto(found);
      else if (left) timer = setTimeout(look, LOOK_MS, left - 1);
    };
    const stop = watchScreensaver((active) => {
      clearTimeout(timer);
      if (active) look(LOOKS);
      else setInto(undefined);
    });
    lastError.screensaver = stop ? "" : "Steam's screensaver was not found.";
    return () => {
      clearTimeout(timer);
      stop?.();
      setInto(undefined);
    };
  }, [enabled, screensaver]);
  return into ? <Slides into={into} /> : null;
}
