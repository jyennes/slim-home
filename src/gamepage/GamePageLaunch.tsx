// The launch art for a game started from Steam's own game page, as when "Launch games instantly" is off.
import { useEffect, useRef } from "react";
import { coverUp, showCover } from "../home/cover";
import { lookCSS } from "../home/looks";
import { paletteKey, paletteOf, paletteVars } from "../home/palettes";
import { Backdrop, Logo, Starting } from "../home/parts";
import { useSettings } from "../settings";
import { onLaunch } from "../steam/launch";
import { findGame, type Game } from "../steam/library";
import { gamePageId, useGamePageId } from "../steam/shell";

export function GamePageLaunch() {
  const settings = useSettings();
  const appid = useGamePageId();
  const game = settings.enabled && appid !== undefined ? findGame(appid) : undefined;
  return game?.installed ? <Ready key={game.appid} game={game} /> : null;
}

/** The launch screen, loaded but not drawn, so that it can cover the page the moment the game starts. */
function Ready({ game }: { game: Game }) {
  const settings = useSettings();
  const { look } = settings;
  const root = useRef<HTMLDivElement>(null);
  useEffect(
    () => onLaunch((gameid, action) => {
      // Non-Steam games have two different ids. If a cover is up, it came from Home or our Library.
      if (![game.gameid, String(game.appid)].includes(gameid) || !root.current || coverUp()) return;
      showCover(root.current, gameid, () => gamePageId() === game.appid, action);
    }),
    [game.gameid],
  );
  return (
    <div style={{ visibility: "hidden" }} aria-hidden="true">
      <div className="sh-root" ref={root} style={paletteVars(paletteOf(settings[paletteKey(look)]))}>
        <style>{lookCSS(look)}</style>
        <div className="sh-stage" data-footer={settings.footer} data-background="art" data-launching="true">
          <Backdrop game={game} />
          <div className="sh-shade" />
          <div className={look === "ps5" || look === "cinema" ? "sh-hub" : "xb-launch"}>
            <div className="sh-logo"><Logo game={game} /></div>
            <div className="sh-meta"><Starting /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
