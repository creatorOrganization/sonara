"use client";

import * as React from "react";
import { Folder, PieChart } from "lucide-react";
import { AnalyticsCard } from "./analytics-card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PlatformLogo, platformColor, platformLabel } from "@/components/landing/source-icons";
import { AnalyticsStats } from "@/lib/mock-dashboard-data";

export interface AnalyticsOverviewProps {
  stats: AnalyticsStats;
  onNavigate?: (section: string) => void;
}

export function AnalyticsOverview({ stats, onNavigate }: AnalyticsOverviewProps) {
  // Bar heights for the mini bar chart (Sources Collected)
  const barHeights = stats.sourcesCollected.history;
  const maxBarHeight = Math.max(...barHeights, 1);
  const trendValue = stats.sourcesCollected.trendPercentage;
  const trendIsPositive = trendValue >= 0;

  // Where the library comes from. Already sorted leader-first by the caller.
  const platforms = stats.sourceBreakdown.platforms;
  const platformTotal = platforms.reduce((sum, entry) => sum + entry.count, 0);
  const leader = platforms[0];
  const leaderShare =
    leader && platformTotal > 0 ? Math.round((leader.count / platformTotal) * 100) : 0;
  const topPlatforms = platforms.slice(0, 3);
  const hiddenPlatforms = platforms.length - topPlatforms.length;
  const share = (count: number) =>
    platformTotal > 0 ? `${Math.round((count / platformTotal) * 100)}%` : "0%";

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Sources Collected Card */}
      <AnalyticsCard
        title="Sources Collected"
        metric={stats.sourcesCollected.total.toLocaleString()}
        metadata={`+${stats.sourcesCollected.todayChange} today`}
        trend={{
          value: `${trendIsPositive ? "+" : ""}${trendValue}%`,
          isPositive: trendIsPositive,
        }}
        linkText="View Library"
        onLinkClick={() => onNavigate?.("sources")}
        chart={
          <div className="flex h-8 items-end gap-1.5 pt-2">
            {barHeights.map((val, idx) => {
              const heightPercentage = (val / maxBarHeight) * 100;
              const isLast = idx === barHeights.length - 1;
              const isSecondLast = idx === barHeights.length - 2;
              return (
                <div
                  key={idx}
                  className="w-full rounded-sm transition-all duration-300"
                  style={{
                    height: `${Math.max(heightPercentage, 15)}%`,
                    backgroundColor: isLast
                      ? "var(--primary)"
                      : isSecondLast
                      ? "color-mix(in srgb, var(--primary) 70%, transparent)"
                      : "color-mix(in srgb, var(--primary) 25%, transparent)",
                  }}
                  title={`Day ${idx + 1}: ${val}`}
                />
              );
            })}
          </div>
        }
      />

      {/* 2. Collections Card */}
      <AnalyticsCard
        title="Collections"
        metric={stats.collections.total}
        metadata={`Largest: ${stats.collections.largestName} (${stats.collections.largestCount})`}
        icon={<Folder className="h-4.5 w-4.5" />}
        linkText="Open Collections"
        onLinkClick={() => onNavigate?.("collections")}
      >
        <div className="mt-4 flex flex-col gap-1 rounded-lg bg-secondary/30 p-2.5 border border-border/10 text-xs">
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Recently Updated
          </span>
          <span className="font-medium text-foreground">
            {stats.collections.recentlyUpdated}
          </span>
        </div>
      </AnalyticsCard>

      {/* 3. AI Generations Card */}
      <AnalyticsCard
        title="AI Generations"
        metric={stats.aiGenerations.total.toLocaleString()}
        metadata={`Completed (${stats.aiGenerations.failed} Failed)`}
        badge={
          <Badge
            variant="outline"
            className="border-primary/20 bg-primary text-white font-semibold px-2 py-0.5 rounded text-[10px] flex items-center gap-1"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            {stats.aiGenerations.runningCount} RUNNING
          </Badge>
        }
        linkText="Open Queue"
        onLinkClick={() => onNavigate?.("queue")}
        chart={
          <div className="space-y-1.5 pt-2">
            <Progress
              value={stats.aiGenerations.progress}
              className="h-1.5 bg-secondary/50"
              indicatorClassName="bg-gradient-to-r from-primary to-primary/80"
            />
          </div>
        }
      />

      {/* 4. Captured By Source Card — replaces the old podcast-project counter.
             Answers "where does my library come from?" at a glance: a branded
             stacked bar plus a leader-first legend of the top platforms. */}
      <AnalyticsCard
        title="Captured By Source"
        metric={platformTotal.toLocaleString()}
        metadata={
          platforms.length > 0
            ? `Across ${platforms.length} platform${platforms.length === 1 ? "" : "s"}`
            : "No captures yet"
        }
        icon={<PieChart className="h-4.5 w-4.5" />}
        badge={
          leader ? (
            <Badge
              variant="outline"
              className="flex items-center gap-1 rounded border-border/40 bg-secondary/60 px-2 py-0.5 text-[10px] font-semibold"
            >
              <PlatformLogo platform={leader.platform} className="h-3 w-3" />
              {leaderShare}% {platformLabel(leader.platform)}
            </Badge>
          ) : undefined
        }
        linkText="View Library"
        onLinkClick={() => onNavigate?.("sources")}
        chart={
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-secondary/40">
            {platforms.map((entry) => (
              <div
                key={entry.platform}
                className="h-full transition-all duration-500"
                style={{
                  width: `${(entry.count / Math.max(platformTotal, 1)) * 100}%`,
                  backgroundColor: platformColor(entry.platform),
                }}
                title={`${platformLabel(entry.platform)}: ${entry.count.toLocaleString()} (${share(entry.count)})`}
              />
            ))}
          </div>
        }
      >
        <div className="mt-4 space-y-2">
          {topPlatforms.map((entry) => (
            <div key={entry.platform} className="flex items-center gap-2 text-xs">
              <PlatformLogo platform={entry.platform} className="h-3.5 w-3.5" />
              <span className="truncate font-medium text-foreground">
                {platformLabel(entry.platform)}
              </span>
              <span className="ml-auto font-semibold tabular-nums text-foreground">
                {entry.count.toLocaleString()}
              </span>
              <span className="w-8 shrink-0 text-right tabular-nums text-muted-foreground">
                {share(entry.count)}
              </span>
            </div>
          ))}
          {hiddenPlatforms > 0 && (
            <div className="text-[10.5px] font-medium text-muted-foreground/70">
              +{hiddenPlatforms} more platform{hiddenPlatforms === 1 ? "" : "s"}
            </div>
          )}
        </div>
      </AnalyticsCard>
    </div>
  );
}
