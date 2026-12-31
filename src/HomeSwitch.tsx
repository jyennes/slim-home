import { Component, type ComponentType, ReactNode, useEffect, useState } from "react";
import { Home } from "./home/Home";
import { useSettings } from "./settings";
import { onHomePage, watchPage } from "./steam/shell";

/** The last failure of each screen or part, shown in Quick Access so falling back to Steam's own is never a mystery. */
export const lastError = { home: "", library: "", gamePage: "", launch: "", menus: "", screensaver: "" };

/** Shows the fallback if what is inside fails. A new value for `retry` tries again. */
export class Boundary extends Component<{ of: keyof typeof lastError; fallback: ReactNode; retry?: unknown; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    lastError[this.props.of] = error instanceof Error ? error.message : String(error);
    console.error("[Slim Home]", error);
  }
  componentDidUpdate(before: { retry?: unknown }) {
    if (!this.state.failed || before.retry === this.props.retry) return;
    this.setState({ failed: false }, () => {
      if (!this.state.failed) lastError[this.props.of] = "";
    });
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** A part that Decky always draws over Steam. If it fails, only that part goes, until a setting changes or Steam restarts. */
export function guarded(of: keyof typeof lastError, Part: ComponentType): ComponentType {
  return () => <Boundary of={of} fallback={null} retry={useSettings()}><Part /></Boundary>;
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
