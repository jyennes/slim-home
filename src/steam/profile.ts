import { useEffect, useState } from "react";
import { attempt, steam } from "./globals";

export interface Profile {
  name: string;
  avatar?: string;
}

/** The public profile name, never the account name, which is used to sign in. */
function readProfile(): Profile | undefined {
  const player = attempt(() => steam.friends.GetFriendState(steam.friends.currentUserSteamID));
  const name = attempt(() => player.persona.m_strPlayerName) || attempt(() => player.display_name);
  const avatar = attempt(() => player.persona.avatar_url_medium) || attempt(() => player.persona.avatar_url);
  return typeof name === "string" && name ? { name, avatar: typeof avatar === "string" && avatar ? avatar : undefined } : undefined;
}

/** Undefined if Steam does not say who is signed in; the home then leaves the space empty. */
export function useProfile(wanted: boolean): Profile | undefined {
  const [profile, setProfile] = useState<Profile>();
  useEffect(() => {
    if (!wanted) return;
    const read = () => {
      const next = readProfile();
      if (next) setProfile((old) => (old?.name === next.name && old.avatar === next.avatar ? old : next));
    };
    read();
    // Steam fills these in shortly after signing in.
    const retries = [2000, 10_000].map((ms) => setTimeout(read, ms));
    return () => retries.forEach(clearTimeout);
  }, [wanted]);
  return wanted ? profile : undefined;
}
