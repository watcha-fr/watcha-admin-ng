import { useEffect, useState } from "react";

import { isModuleMissing, LoadState, watchaGet } from "./api";

// Loads a Watcha servlet once; a missing servlet means the module is not installed on this server.
export const useWatchaConfig = <T>(path: string) => {
  const [state, setState] = useState<LoadState>("loading");
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let alive = true;
    watchaGet<T>(path).then(
      json => {
        if (!alive) return;
        setData(json);
        setState("ready");
      },
      (e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setState(isModuleMissing(e) ? "missing" : "error");
      }
    );
    return () => {
      alive = false;
    };
  }, [path]);

  return { state, data, error };
};
