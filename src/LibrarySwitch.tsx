import { ReactNode, useEffect, useState } from "react";
import { Boundary, lastError } from "./HomeSwitch";
import { Library } from "./library/Library";
import { arriveAtLibrary, onHomePage, watchPage } from "./steam/shell";

/** Chosen from a game's options. Lasts until the user is back on Home, so that B from a game still leads to Steam's Library. */
let steamsOwn = false;

/** Shows our Library in place of Steam's, or Steam's when it was asked for or ours is broken. Only drawn while the setting is on. */
export function LibrarySwitch({ original }: { original: ReactNode }) {
  const [ours] = useState(arriveAtLibrary);
  const [dismissed, setDismissed] = useState(steamsOwn);
  const [visit, setVisit] = useState(0);
  // Steam may keep this page under others, so look for Home and not for leaving. Coming back retries a failure.
  useEffect(() => watchPage(() => {
    if (!onHomePage()) return;
    steamsOwn = false;
    setDismissed(false);
    if (lastError.library) {
      lastError.library = "";
      setVisit((n) => n + 1);
    }
  }), []);
  if (!ours || dismissed) return <>{original}</>;
  return (
    <Boundary key={visit} of="library" fallback={original}>
      <Library onShowSteamLibrary={() => setDismissed((steamsOwn = true))} />
    </Boundary>
  );
}
