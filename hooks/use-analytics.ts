"use client";

import { useQuery } from "@tanstack/react-query";
import { getDashboardStats } from "@/services/analytics";
import { queryKeys } from "@/services/query-factory";
import { LIVE_REFRESH_INTERVAL_MS } from "@/lib/live-refresh";

export function useDashboardAnalytics() {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: getDashboardStats,
    staleTime: 30_000,
    placeholderData: (previous) => previous,
    // Source totals and "saved today" shift the moment the extension captures
    // something, so these counters are polled on the same cadence as the
    // source lists they summarize.
    refetchInterval: LIVE_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}