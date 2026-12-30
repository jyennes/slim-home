// What Steam's own top bar shows about the network.
import { useEffect, useState } from "react";
import { attempt, steam } from "./globals.ts";

/** Wi-Fi with 1 to 3 bars, a cable (or anything else that is not Wi-Fi), or nothing connected. */
export type Network = 1 | 2 | 3 | "wired" | "off";

const CONNECTED = 5;

/** Undefined if Steam does not say, so that nothing is shown rather than something wrong. */
export function readNetwork(): Network | undefined {
  return attempt(() => {
    const store = steam.network;
    if (!store || store.isAwaitingInitialNetworkState) return undefined;
    const device = store.wirelessNetworkDevice;
    const point = device?.estate === CONNECTED && device.wireless?.aps?.find((ap: any) => ap.is_active);
    // Steam has four strengths, from 1. The two best are both all bars.
    if (point) return Math.max(1, Math.min(3, Number(point.estrength) || 1)) as Network;
    return typeof store.hasNetworkConnection !== "boolean" ? undefined : store.hasNetworkConnection ? "wired" : "off";
  });
}

/** Read now and then, only while it is on screen. */
export function useNetwork(visible: boolean): Network | undefined {
  const [network, setNetwork] = useState(readNetwork);
  useEffect(() => {
    if (!visible) return;
    const look = () => setNetwork(readNetwork());
    look();
    const timer = setInterval(look, 5000);
    return () => clearInterval(timer);
  }, [visible]);
  return network;
}
