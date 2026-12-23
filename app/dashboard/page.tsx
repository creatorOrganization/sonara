"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, FolderPlus } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AppLoader } from "@/components/layout/app-loader";
import { Button } from "@/components/ui/button";
import { useWorkspaceStore } from "@/components/providers/workspace-store";

// Modular Dashboard Components
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { AnalyticsOverview } from "@/components/dashboard/analytics-overview";
import { ContinueWorking } from "@/components/dashboard/continue-working";
import { RecentContent } from "@/components/dashboard/recent-content";

// Mock Data (pipeline remains mock; sources/collections come from the store)
import {
  mockAnalyticsStats,
  ProjectItem,
  CollectionItem,
  AnalyticsStats,
} from "@/lib/mock-dashboard-data";

import { useProjects } from "@/hooks/use-projects";
import { useCollections } from "@/hooks/use-collections";
import { useDashboardAnalytics } from "@/hooks/use-analytics";
import { countSourcesByPlatform } from "@/lib/collection-detail-utils";
import { NewProjectDialog } from "@/components/projects/new-project-dialog";
import {
  DashboardStatsSkeleton,
  ContinueWorkingSkeleton,
} from "@/components/dashboard/dashboard-skeletons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Project, ProjectStatus, ProjectType } from "@/types/projects";

const SUBTYPE_LABEL: Record<ProjectType, string> = {
  article: "Article",
  twitter_thread: "Thread",
  newsletter: "Newsletter",
  podcast: "Podcast",
  research_brief: "Research Brief",
  custom: "Custom",
};

const STATUS_TAG: Record<ProjectStatus, ProjectItem["tag"]> = {
  planning: "PLANNING",
  in_review: "IN REVIEW",
  completed: "READY",
  archived: "PLANNING",
};

const STATUS_PROGRESS: Record<ProjectStatus, number> = {
  planning: 0,
  in_review: 85,
  completed: 100,
  archived: 100,
};

function toRelativeTime(iso: string): string {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Maps a real project into the dashboard card shape. */
function toProjectItem(project: Project): ProjectItem {
  return {
    id: project.id,
    publicId: project.publicId,
    tag: STATUS_TAG[project.status] ?? "PLANNING",
    title: project.name,
    sourcesCount: project.outputCount,
    durationEst: `${SUBTYPE_LABEL[project.type] ?? "Custom"} type`,
    stageName: project.collection?.name ?? "Collection",
    progress: STATUS_PROGRESS[project.status] ?? 0,
    relativeTime: toRelativeTime(project.updatedAt),
  };
}

export default function DashboardPage() {
  const { user, isLoading, isLoggingOut } = useAuth();
  const router = useRouter();
  const { sources, collections } = useWorkspaceStore();

  const { data: projectsData, isLoading: isProjectsLoading } = useProjects({ limit: 100, sort: "updated" });
  const recentProjects = useMemo(() => {
    const items = projectsData?.items ?? [];
    return [...items]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 3)
      .map(toProjectItem);
  }, [projectsData?.items]);

  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [initialCollectionId, setInitialCollectionId] = useState("");
  const { data: collectionsData } = useCollections({ limit: 100 });
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics();

  const recentSources = useMemo(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return sources.filter((t) => new Date(t.capturedAt).getTime() >= dayAgo).length;
  }, [sources]);

  const dashboardStats: AnalyticsStats = useMemo(() => {
    const storeLargest = collections.reduce<CollectionItem | null>(
      (acc, c) => (c.sourcesCount > (acc?.sourcesCount ?? 0) ? c : acc),
      null
    );
    const storeRecent = [...collections].sort(
      (a, b) => new Date(b.updatedAtTime).getTime() - new Date(a.updatedAtTime).getTime()
    )[0];

    const history = analyticsData && analyticsData.sources.daily.length === 7
      ? analyticsData.sources.daily.map((d) => d.count)
      : mockAnalyticsStats.sourcesCollected.history;

    // ── Real project-derived AI Generations ──
    const realProjects = projectsData?.items ?? [];
    const aiTotal = realProjects.reduce((acc, p) => acc + (p.outputCount ?? 0), 0);
    const aiRunning = realProjects.filter((p) => p.status === "in_review").length;
    const aiCompleted = aiTotal >= 0 ? Math.max(aiTotal, 0) : 0;

    // Where captures come from. The endpoint's tallies cover the whole library;
    // the loaded store page is the fallback so the card is never blank.
    const platforms = analyticsData?.sources.byPlatform?.length
      ? analyticsData.sources.byPlatform
      : countSourcesByPlatform(sources);

    return {
      ...mockAnalyticsStats,
      sourcesCollected: {
        ...mockAnalyticsStats.sourcesCollected,
        total: analyticsData?.sources.total ?? sources.length,
        todayChange: analyticsData?.sources.savedToday ?? recentSources,
        trendPercentage: analyticsData?.sources.trend7d ?? mockAnalyticsStats.sourcesCollected.trendPercentage,
        history,
      },
      aiGenerations: {
        total: aiTotal,
        completed: aiCompleted,
        failed: 0,
        runningCount: aiRunning,
        progress: aiTotal > 0 ? Math.min(100, Math.round((aiRunning / aiTotal) * 100)) : 0,
      },
      sourceBreakdown: {
        total: platforms.reduce((acc, p) => acc + p.count, 0),
        platforms,
      },
      collections: {
        total: analyticsData?.collections.total ?? collections.length,
        largestName: analyticsData?.collections.largest?.name ?? storeLargest?.name ?? "—",
        largestCount: String(
          analyticsData?.collections.largest?.sourceCount ?? storeLargest?.sourcesCount ?? 0,
        ),
        recentlyUpdated:
          analyticsData?.collections.recentlyUpdated?.name ?? storeRecent?.name ?? "—",
      },
    };
  }, [analyticsData, sources, collections, recentSources]);

  const dashboardRecentSources = useMemo(() => {
    return sources
      .filter((t) => !t.isArchived)
      .sort((a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime())
      .slice(0, 5);
  }, [sources]);

  // Never dead-end on the dashboard: an authenticated route with no user must
  // always bounce to /login (e.g. after sign-out, or a session that died
  // client-side). The middleware covers the no-cookie case; this covers
  // client-side transitions where the session disappears while mounted.
  useEffect(() => {
    if (!isLoading && !isLoggingOut && user === null) {
      router.replace("/login");
    }
  }, [isLoading, isLoggingOut, user, router]);

  if (isLoading || isLoggingOut) {
    return <AppLoader />;
  }

  if (!user) {
    // Redirecting to /login (see effect above) — show the loader, not a gate.
    return <AppLoader />;
  }

  const handleContinueProject = (project?: ProjectItem) => {
    if (!project) {
      router.push("/dashboard/projects");
      return;
    }
    router.push(`/dashboard/projects/${project.publicId ?? project.id}`);
  };

const handleReviewProject = (project: ProjectItem) => {
    router.push(`/dashboard/projects/${project.publicId ?? project.id}`);
  };

  const handleRegenerateProject = (project: ProjectItem) => {
    const base = `/dashboard/projects/${project.publicId ?? project.id}`;
    router.push(`${base}?regenerate=1`);
  };

  const handleNewProject = () => {
    setInitialCollectionId("");
    setIsNewProjectOpen(true);
  };

  const handleCreateFromCollection = (collectionId: string) => {
    setInitialCollectionId(collectionId);
    setIsNewProjectOpen(true);
  };

  return (
    <div className="relative p-6 md:p-10 space-y-10 w-full mx-auto pb-24">
      {/* ── Welcome Hero Banner ────────────────────────────── */}
      <DashboardHero
        userName={user.name}
        newSourcesCount={recentSources}
        inReviewCount={2}
        onContinueProject={() => handleContinueProject(recentProjects[0])}
      />

{/* ── Analytics Overview Cards ───────────────────────── */}
      {isAnalyticsLoading || !analyticsData ? (
        <DashboardStatsSkeleton />
      ) : (
        <AnalyticsOverview
          stats={dashboardStats}
          onNavigate={(section) => {
            if (section === "sources") router.push("/dashboard/library");
            if (section === "collections") router.push("/dashboard/collections");
            if (section === "queue") router.push("/dashboard/queue");
            if (section === "projects") router.push("/dashboard/projects");
          }}
        />
      )}

      {/* ── Continue Working Section ────────────────────────── */}
      {isProjectsLoading || !projectsData ? (
        <ContinueWorkingSkeleton />
      ) : (
        <ContinueWorking
          projects={recentProjects}
          onProjectAction={(proj) => {
            if (proj.tag === "READY") {
              handleReviewProject(proj);
            } else {
              handleContinueProject(proj);
            }
          }}
          onProjectRegenerate={handleRegenerateProject}
          onNewProject={handleNewProject}
        />
      )}

      {/* ── Bottom Grid Layout ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-8 items-start">
        
        {/* Left Column (lg:col-span-2) - Recent Sources */}
        <div className="flex flex-col gap-8">
          {/* Recent Captures Inbox */}
          <RecentContent
            sources={dashboardRecentSources}
            onManageFeeds={() => router.push("/dashboard/settings")}
          />
        </div>

      </div>

      {/* ── Bottom Right Floating Action Button (FAB) ────────── */}
      <div className="fixed bottom-6 right-6 z-30 lg:bottom-10 lg:right-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              className="h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/95 hover:scale-105 active:scale-[0.97] transition-all duration-150 cursor-pointer border border-primary/20"
              aria-label="Create new project"
            >
              <Plus className="h-7 w-7 stroke-[2.5]" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 font-sans text-xs">
            <div className="px-2.5 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              Create from collection
            </div>
            {(collectionsData?.items ?? []).slice(0, 6).map((c) => (
<DropdownMenuItem
                key={c.id}
                onSelect={() => handleCreateFromCollection(c.publicId ?? c.id)}
                className="gap-2"
              >
                <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="truncate">{c.name}</span>
              </DropdownMenuItem>
            ))}
            {(collectionsData?.items?.length ?? 0) > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem onSelect={handleNewProject} className="gap-2 font-semibold">
              <Plus className="h-3.5 w-3.5" />
              New project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* ── Create Project Modal ─────────────────────────────── */}
      <NewProjectDialog
        open={isNewProjectOpen}
        onOpenChange={setIsNewProjectOpen}
        initialCollectionId={initialCollectionId}
      />
    </div>
  );
}

