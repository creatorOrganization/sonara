"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export interface AnalyticsCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  metric: string | number;
  metadata?: string;
  /** Used as the accessible label for the card-wide link. */
  linkText?: string;
  linkHref?: string;
  onLinkClick?: () => void;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  chart?: React.ReactNode;
}

export function AnalyticsCard({
  title,
  metric,
  metadata,
  linkText,
  linkHref = "#",
  onLinkClick,
  icon,
  badge,
  trend,
  chart,
  className,
  children,
  ...props
}: AnalyticsCardProps) {
  const isExternal = linkHref.startsWith("http");
  const hasHref = linkHref !== "#" && linkHref.length > 0;
  const interactive = hasHref || Boolean(onLinkClick);

  const card = (
    <Card
      className={cn(
        "group relative flex h-full flex-col justify-between overflow-hidden border-border/40 bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border/80 hover:shadow-md",
        interactive && "cursor-pointer",
        className
      )}
      {...props}
    >
      <CardContent className="p-0 flex flex-col h-full gap-4.5">
        <div className="flex flex-1 flex-col items-start justify-center text-left">
          {/* Header & Metrics */}
          <div className="w-full">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {title}
              </span>
              <div className="flex items-center gap-2">
                {trend && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium",
                      trend.isPositive !== false
                        ? "text-success bg-success/10"
                        : "text-destructive bg-destructive/10"
                    )}
                  >
                    {trend.isPositive !== false ? (
                      <ArrowUpRight className="h-3 w-3 stroke-[2.5]" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3 stroke-[2.5]" />
                    )}
                    {trend.value}
                  </span>
                )}
                {badge}
                {icon && <div className="text-muted-foreground/60">{icon}</div>}
              </div>
            </div>

            {/* Metric */}
            <div className="space-y-1.5">
              <h3 className="text-3xl font-bold tracking-tight text-foreground leading-none">
                {metric}
              </h3>
              {metadata && (
                <p className="text-xs text-muted-foreground font-medium">
                  {metadata}
                </p>
              )}
            </div>
          </div>

          {/* Dynamic Visualizations Slot */}
          {chart && <div className="w-full mt-4">{chart}</div>}

          {/* Additional custom content inside card */}
          {children && <div className="w-full mt-4">{children}</div>}
        </div>
      </CardContent>
    </Card>
  );

  if (!interactive) return card;

  const ariaLabel = linkText ?? `Open ${title}`;

  // No real destination: the whole card behaves as a button.
  if (!hasHref) {
    return (
      <button
        type="button"
        onClick={onLinkClick}
        aria-label={ariaLabel}
        className="block h-full w-full text-left"
      >
        {card}
      </button>
    );
  }

  const LinkComponent = isExternal ? "a" : Link;

  return (
    <LinkComponent
      href={linkHref}
      onClick={onLinkClick}
      aria-label={ariaLabel}
      className="block h-full"
    >
      {card}
    </LinkComponent>
  );
}
