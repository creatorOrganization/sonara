"use client";

import * as React from "react";
import type { ThreadPost } from "@/types/thread";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Check, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface StructureItem {
  label: string;
  description: string;
  postIndex: number | null;
  status: "present" | "missing" | "unknown";
}

interface ThreadStructurePanelProps {
  posts: ThreadPost[];
  activeTab: "structure" | "review";
  onTabChange: (tab: "structure" | "review") => void;
  onNavigateToPost: (index: number) => void;
}

const STRUCTURE_ITEMS: Omit<StructureItem, "postIndex" | "status">[] = [
  { label: "The Hook", description: "Grabs attention immediately — the first post." },
  { label: "The Problem", description: "Establishes context or friction the audience recognizes." },
  { label: "The Insight", description: "Your core idea or unexpected angle." },
  { label: "The Example", description: "Concrete illustration to make the insight tangible." },
  { label: "The Takeaway", description: "What the reader should do or think differently about." },
  { label: "Call to Action", description: "A clear prompt for engagement or sharing." },
];

export function ThreadStructurePanel({
  posts,
  activeTab,
  onTabChange,
  onNavigateToPost,
}: ThreadStructurePanelProps) {
  // Simple heuristic: map structure items to posts by index
  const structureWithPosts: StructureItem[] = STRUCTURE_ITEMS.map((item, i) => ({
    ...item,
    postIndex: i < posts.length ? i : null,
    status:
      i < posts.length && posts[i].content.trim().length > 0
        ? "present"
        : i < posts.length
        ? "unknown"
        : "missing",
  }));

  // Editorial feedback items derived from post content
  const feedbackItems = React.useMemo(() => {
    const items: { type: string; message: string; severity: "warn" | "error" | "ok" }[] = [];

    const firstPost = posts[0];
    if (!firstPost || firstPost.content.trim().length < 20) {
      items.push({ type: "Weak Hook", message: "Your first post is too short to grab attention.", severity: "warn" });
    }

    const lastPost = posts[posts.length - 1];
    const hasCta =
      lastPost &&
      (lastPost.content.toLowerCase().includes("follow") ||
        lastPost.content.toLowerCase().includes("repost") ||
        lastPost.content.toLowerCase().includes("share") ||
        lastPost.content.toLowerCase().includes("reply") ||
        lastPost.content.toLowerCase().includes("subscribe") ||
        lastPost.content.toLowerCase().includes("check out") ||
        lastPost.content.toLowerCase().includes("link"));
    if (!hasCta) {
      items.push({ type: "Missing CTA", message: "Add a clear call to action in your final post.", severity: "error" });
    }

    if (posts.length < 3) {
      items.push({ type: "Missing Context", message: "Consider adding more posts to develop your idea.", severity: "warn" });
    }

    return items;
  }, [posts]);

  return (
    <aside className="w-72 border-l border-border/40 bg-card/10 flex flex-col h-full shrink-0">
      {/* Tabs */}
      <div className="flex border-b border-border/10 p-2 bg-secondary/10 shrink-0 gap-1">
        {(["review", "structure"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => onTabChange(tab)}
            className={cn(
              "flex-1 py-1.5 text-xs font-bold text-center rounded-md transition-all cursor-pointer capitalize",
              activeTab === tab
                ? "bg-card text-foreground border border-border/20 shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "structure" ? (
          <div className="p-4 space-y-2">
            {structureWithPosts.map((item, i) => (
              <div
                key={item.label}
                onClick={() => item.postIndex !== null && onNavigateToPost(item.postIndex)}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-xl transition-all duration-150",
                  item.postIndex !== null
                    ? "cursor-pointer hover:bg-secondary/25"
                    : "opacity-50 cursor-default"
                )}
              >
                {/* Number badge */}
                <div
                  className={cn(
                    "h-5 w-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-extrabold mt-0.5",
                    item.status === "present"
                      ? "bg-primary/20 text-primary"
                      : item.status === "missing"
                      ? "bg-muted text-muted-foreground/50 border border-dashed border-border/40"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {i + 1}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {feedbackItems.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <div className="h-8 w-8 rounded-full bg-success/15 text-success flex items-center justify-center mx-auto">
                  <Check className="h-4 w-4" />
                </div>
                <p className="text-xs text-muted-foreground">Thread looks good!</p>
              </div>
            ) : (
              feedbackItems.map((item, i) => (
                <Card key={i} className="border-border/15 bg-card/60 shadow-none">
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "h-5 w-5 rounded-md flex items-center justify-center shrink-0",
                        item.severity === "error" ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-500"
                      )}>
                        <AlertTriangle className="h-3 w-3" />
                      </div>
                      <span className="font-bold text-xs text-foreground">{item.type}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{item.message}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        <div className="mx-4 mb-4 p-3 bg-secondary/15 border border-border/10 rounded-xl flex gap-2 items-start">
          <HelpCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Structure items map to posts by position. Add more posts to fill out the thread narrative.
          </p>
        </div>
      </div>
    </aside>
  );
}
