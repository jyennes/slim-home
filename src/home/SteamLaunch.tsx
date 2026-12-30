// The launch art for games that Steam's own buttons start: Play on its game page or in its menus, and its own Library.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSettings } from "../settings";
import { artworkOf, firstLoadable } from "../steam/artwork";
import { type Begun, onLaunch } from "../steam/launch";
import { findGame, type Game } from "../steam/library";
import { coverUp, showCover } from "./cover";
import { isGallery } from "./gallery";
import { lookCSS, styleOf } from "./looks";
import { paletteKey, paletteOf, paletteVars } from "./palettes";
import { Starting } from "./parts";

/** How long to wait for the art, so that it comes in with the rest. After this the cover adds it once it has loaded. */
const ART_MS = 150;

export function SteamLaunch() {
  const settings = useSettings();
  const { enabled, look } = settings;
  const root = useRef<HTMLDivElement>(null);
  const [launch, setLaunch] = useState<{ game: Game; begun: Begun; art?: string }>();
  useEffect(() => {
    if (!enabled) return;
    let on = true;
    const stop = onLaunch(async (begun) => {
      // If a cover is up, it came from Home or our Library.
      if (coverUp()) return;
      const game = findGame(begun.gameid);
      if (!game?.installed) return;
      const art = await Promise.race([firstLoadable(artworkOf(game).hero), new Promise<undefined>((done) => setTimeout(done, ART_MS))]);
      if (on && !coverUp()) setLaunch({ game, begun, art });
    });
    return () => (on = false, stop());
  }, [enabled]);
  // The cover is a copy, so this is only here for a moment, and never drawn.
  useLayoutEffect(() => {
    if (!launch || !root.current) return;
    showCover(root.current, launch.game, () => true, launch.begun);
    setLaunch(undefined);
  }, [launch]);
  if (!launch) return null;
  return (
    <div className="sh-root" ref={root} style={paletteVars(paletteOf(settings[paletteKey(settings)]))}>
      <style>{lookCSS(settings)}</style>
      <div className="sh-stage" data-footer={settings.footer} data-background="art" data-style={styleOf(settings) || undefined} data-launching="true">
        <div className="sh-back">{launch.art && <img src={launch.art} alt="" />}</div>
        <div className="sh-shade" />
        <div className={look === "ps5" || look === "list" || (look === "cinema" && !isGallery(settings.cinemaStyle)) ? "sh-hub" : "xb-launch"}>
          <div className="sh-logo" />
          <div className="sh-meta"><Starting /></div>
        </div>
      </div>
    </div>
  );
}
