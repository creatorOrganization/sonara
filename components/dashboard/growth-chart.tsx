"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Chart point shape (shared by all timeframes)
export interface ChartPoint {
  date: string;
  sources: number;
  /** Optional — when absent the chart falls back to the mock AI series for that index. */
  aiGenerations?: number;
}
const mock7DData: ChartPoint[] = [
  { date: "OCT 25", sources: 120, aiGenerations: 200 },
  { date: "OCT 26", sources: 150, aiGenerations: 220 },
  { date: "OCT 27", sources: 190, aiGenerations: 260 },
  { date: "OCT 28", sources: 220, aiGenerations: 300 },
  { date: "OCT 29", sources: 310, aiGenerations: 350 },
  { date: "OCT 30", sources: 420, aiGenerations: 400 },
  { date: "OCT 31", sources: 490, aiGenerations: 430 },
];

const mock30DData: ChartPoint[] = [
  { date: "OCT 01", sources: 50, aiGenerations: 160 },
  { date: "OCT 04", sources: 100, aiGenerations: 200 },
  { date: "OCT 08", sources: 190, aiGenerations: 320 },
  { date: "OCT 12", sources: 270, aiGenerations: 410 },
  { date: "OCT 15", sources: 350, aiGenerations: 460 },
  { date: "OCT 19", sources: 420, aiGenerations: 510 },
  { date: "OCT 22", sources: 680, aiGenerations: 580 },
  { date: "OCT 26", sources: 850, aiGenerations: 710 },
  { date: "OCT 30", sources: 1000, aiGenerations: 800 },
];

const mock90DData: ChartPoint[] = [
  { date: "AUG 01", sources: 120, aiGenerations: 300 },
  { date: "AUG 15", sources: 240, aiGenerations: 410 },
  { date: "SEP 01", sources: 380, aiGenerations: 550 },
  { date: "SEP 15", sources: 490, aiGenerations: 620 },
  { date: "OCT 01", sources: 650, aiGenerations: 700 },
  { date: "OCT 15", sources: 850, aiGenerations: 780 },
  { date: "OCT 30", sources: 1200, aiGenerations: 900 },
];

const TIMEFRAMES = ["7D", "30D", "90D"] as const;
type Timeframe = (typeof TIMEFRAMES)[number] | "30D";
type ActiveTab = "sources" | "ai";

export interface GrowthChartProps {
  /** Optional real daily series keyed by timeframe, e.g. from `sources.daily`. */
  dataByTimeframe?: Partial<Record<Timeframe, ChartPoint[]>>;
}

export function GrowthChart({ dataByTimeframe }: GrowthChartProps) {
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("sources");
  const [timeframe, setTimeframe] = React.useState<"7D" | "30D" | "90D">("30D");

  const data = React.useMemo<ChartPoint[]>(() => {
    const real = dataByTimeframe?.[timeframe];
    if (real && real.length > 0) {
      // Merge real per-day source counts onto the mock base so the AI
      // generations line stays populated (no real per-day AI series exists).
      const base =
        timeframe === "7D"
          ? mock7DData
          : timeframe === "90D"
          ? mock90DData
          : mock30DData;
      return base.map((b, i) => ({
        ...b,
        date: real[i]?.date ?? b.date,
        sources: real[i]?.sources ?? b.sources,
      }));
    }
    switch (timeframe) {
      case "7D":
        return mock7DData;
      case "90D":
        return mock90DData;
      case "30D":
      default:
        return mock30DData;
    }
  }, [dataByTimeframe, timeframe]);

  return (
    <Card className="border-border/40 bg-card shadow-sm relative overflow-hidden">
      {/* Top Header toolbar (Padded) */}
      <div className="p-6 pb-0 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              Growth & Activity
            </span>
            <div className="flex items-center gap-6 border-b border-border/10 pb-0.5">
        <button
          onClick={() => setActiveTab("sources")}
          className={cn(
            "pb-2 text-lg font-bold text-muted-foreground transition-all border-b-2 border-transparent hover:text-foreground cursor-pointer leading-tight",
            activeTab === "sources" && "text-foreground border-primary"
          )}
        >
          Sources Collected
        </button>
              <button
                onClick={() => setActiveTab("ai")}
                className={cn(
                  "pb-2 text-lg font-bold text-muted-foreground transition-all border-b-2 border-transparent hover:text-foreground cursor-pointer leading-tight",
                  activeTab === "ai" && "text-foreground border-primary"
                )}
              >
                AI Generations
              </button>
            </div>
          </div>

          {/* Timeframe switcher */}
          <div className="inline-flex rounded-lg bg-secondary/40 p-1 border border-border/15 shrink-0 self-start sm:self-center">
            {TIMEFRAMES.map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={cn(
                  "rounded-md px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer",
                  timeframe === t && "bg-card text-foreground shadow-sm font-bold"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart area — full card width, edge to edge */}
      <CardContent className="p-0 mt-6 relative w-full h-[240px] select-none">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="accentGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="4 4"
              strokeOpacity={0.4}
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fontWeight: 700, fill: "var(--muted-foreground)", opacity: 0.6 }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              padding={{ left: 16, right: 16 }}
            />

            <YAxis
              tick={{ fontSize: 10, fontWeight: 700, fill: "var(--muted-foreground)", opacity: 0.6 }}
              tickLine={false}
              axisLine={false}
              width={38}
              tickMargin={6}
              padding={{ top: 14, bottom: 14 }}
              tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
            />

            <Tooltip
              cursor={{ stroke: "var(--primary)", strokeWidth: 1, strokeDasharray: "3 3", opacity: 0.6 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="pointer-events-none rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md z-20 space-y-1 font-sans">
                    <p className="font-bold text-foreground text-[10px] uppercase text-muted-foreground leading-none">
                      {label}
                    </p>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-chart-1" />
                        <span>
                          Sources: <b>{payload.find((p) => p.dataKey === "sources")?.value}</b>
                        </span>
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#60a5fa]" />
                        <span>
                          AI Gen: <b>{payload.find((p) => p.dataKey === "aiGenerations")?.value}</b>
                        </span>
                      </span>
                    </div>
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="sources"
              stroke="var(--chart-1)"
              strokeWidth={activeTab === "sources" ? 3 : 1.8}
              fill="url(#accentGradient)"
              strokeLinecap="round"
              strokeLinejoin="round"
              activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2, className: "shadow-sm" }}
              dot={false}
            />

            <Area
              type="monotone"
              dataKey="aiGenerations"
              stroke="#60a5fa"
              strokeWidth={activeTab === "ai" ? 3 : 1.8}
              fill="url(#blueGradient)"
              strokeLinecap="round"
              strokeLinejoin="round"
              activeDot={{ r: 5, fill: "#60a5fa", stroke: "var(--card)", strokeWidth: 2, className: "shadow-sm" }}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
