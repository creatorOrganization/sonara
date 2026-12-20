export interface DashboardDailyCount {
  date: string;
  count: number;
}

export interface DashboardPlatformCount {
  /** Platform id as stored on the source (`twitter`, `linkedin`, `substack`, …). */
  platform: string;
  count: number;
}

export interface DashboardSourceStats {
  total: number;
  savedToday: number;
  last7Days: number;
  prev7Days: number;
  trend7d: number;
  daily: DashboardDailyCount[];
  /**
   * Capture distribution per platform, leader first. Sums to `total`.
   */
  byPlatform: DashboardPlatformCount[];
}

export interface DashboardCollectionStats {
  total: number;
  largest: { id: string; name: string; sourceCount: number } | null;
  recentlyUpdated: { id: string; name: string; updatedAt: string } | null;
}

export interface DashboardStats {
  sources: DashboardSourceStats;
  collections: DashboardCollectionStats;
}
