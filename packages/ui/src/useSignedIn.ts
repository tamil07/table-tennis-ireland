import { useEffect, useState } from "react";
import { authClient, liveMode } from "./club-client";

/** "unknown" until the sign-in state is read, so no sign-in button flashes for someone who is signed in. */
export type SignedIn = "unknown" | "out" | "in";

export function useSignedIn(): SignedIn {
  const [state, setState] = useState<SignedIn>(liveMode ? "unknown" : "out");
  useEffect(() => {
    if (!liveMode || !authClient) return;
    let active = true;
    let authChanged = false;
    void authClient.auth.getSession().then(({ data }) => {
      if (active && !authChanged) setState(data.session ? "in" : "out");
    });
    const { data } = authClient.auth.onAuthStateChange((_event, session) => {
      authChanged = true;
      if (active) setState(session ? "in" : "out");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}
