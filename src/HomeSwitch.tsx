import { Component, ReactNode, useEffect, useState } from "react";
import { Home } from "./home/Home";
import { useSettings } from "./settings";
import { onHomePage, watchPage } from "./steam/shell";

/** The last failure of each screen, shown in Quick Access so falling back to Steam's own is never a mystery. */
export const lastError = { home: "", library: "" };

export class Boundary extends Component<{ of: keyof typeof lastError; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    lastError[this.props.of] = error instanceof Error ? error.message : String(error);
    console.error("[Slim Home]", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Shows our home in place of Steam's, or Steam's when ours is off, dismissed or broken. */
export function HomeSwitch({ original }: { original: ReactNode }) {
  const { enabled } = useSettings();
  const [dismissed, setDismissed] = useState(false);
  const [visit, setVisit] = useState(0);
  // Leaving the home brings ours back next time, and retries it if it had failed.
  useEffect(() => {
    let wasHome = onHomePage();
    return watchPage(() => {
      const isHome = onHomePage();
      if (wasHome && !isHome) {
        setDismissed(false);
        if (lastError.home) {
          lastError.home = "";
          setVisit((n) => n + 1);
        }
      }
      wasHome = isHome;
    });
  }, []);
  if (!enabled || dismissed) return <>{original}</>;
  return (
    <Boundary key={visit} of="home" fallback={original}>
      <Home onShowSteamHome={() => setDismissed(true)} />
    </Boundary>
  );
}
