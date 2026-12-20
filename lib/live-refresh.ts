"use client";

import * as React from "react";

/**
 * Interval for silently re-fetching source data.
 *
 * Sources are created out-of-band by the browser extension via
 * `POST /api/extension/save-content`, so a dashboard that is already open has
 * no local signal that anything changed. The server exposes no SSE/WebSocket
 * channel, so polling is the only mechanism available to keep every source
 * surface live without a manual reload.
 *
 * 10s keeps a newly captured source visible almost immediately while keeping
 * this to ~6 small GETs/min per open view.
 */
export const LIVE_REFRESH_INTERVAL_MS = 10_000;

/**
 * Run `callback` every `intervalMs`, but only while the tab is visible.
 *
 * A background tab polling a Render free instance is the classic way to keep a
 * server awake for no reason, and it burns battery. Polling pauses on `hidden`
 * and fires immediately once the tab becomes visible again, so returning to a
 * dashboard always shows current data without waiting a full interval.
 *
 * The interval is deliberately bounded and always cleared on unmount — it must
 * terminate rather than spin, matching the design of `generation-polling.ts`.
 */
export function useVisibleInterval(callback: () => void, intervalMs: number): void {
  const savedCallback = React.useRef(callback);

  // Keep the latest closure without restarting the interval.
  React.useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    if (typeof window === "undefined") return;

    let timer: ReturnType<typeof setInterval> | null = null;

    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    const start = () => {
      stop();
      if (document.visibilityState !== "visible") return;
      timer = setInterval(() => savedCallback.current(), intervalMs);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Catch up immediately on return instead of waiting out the interval.
        savedCallback.current();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onVisibilityChange);
    window.addEventListener("online", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onVisibilityChange);
      window.removeEventListener("online", onVisibilityChange);
    };
  }, [intervalMs]);
}