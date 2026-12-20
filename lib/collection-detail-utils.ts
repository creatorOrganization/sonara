/**
 * Pure utility functions for the Collection Detail Page.
 * No React imports — these are independently testable.
 */
import type { SourceItem } from "@/lib/mock-dashboard-data";

export type SortOrder = "recent" | "oldest" | "most-liked" | "most-reposted";

// ─── Filtering ────────────────────────────────────────────────────────────────

export function filterByCollection(sources: SourceItem[], collectionId: string): SourceItem[] {
  return sources.filter((t) => t.collectionId === collectionId);
}

export function applySearch(sources: SourceItem[], query: string): SourceItem[] {
  if (!query.trim()) return sources;
  const q = query.trim().toLowerCase();
  return sources.filter(
    (t) =>
      t.content.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.handle.toLowerCase().includes(q)
  );
}

export function applyTagFilter(sources: SourceItem[], activeTags: string[]): SourceItem[] {
  if (activeTags.length === 0) return sources;
  return sources.filter((t) =>
    t.tags.some((tag) => activeTags.includes(tag))
  );
}

// ─── Sorting ─────────────────────────────────────────────────────────────────

export function sortSources(sources: SourceItem[], order: SortOrder): SourceItem[] {
  const sorted = [...sources];
  switch (order) {
    case "recent":
      return sorted.sort((a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime());
    case "oldest":
      return sorted.sort((a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime());
    case "most-liked":
      return sorted.sort((a, b) => b.likesCount - a.likesCount);
    case "most-reposted":
      return sorted.sort((a, b) => b.repostsCount - a.repostsCount);
    default:
      return sorted;
  }
}

// ─── Derivations ─────────────────────────────────────────────────────────────

export function getUniqueTags(sources: SourceItem[]): string[] {
  const tagSet = new Set<string>();
  sources.forEach((t) => t.tags.forEach((tag) => tagSet.add(tag)));
  return Array.from(tagSet);
}

export function getPopularTags(sources: SourceItem[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  sources.forEach((t) =>
    t.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1))
  );
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Capture counts per platform, leader first.
 *
 * Used as the client-side fallback for the dashboard's "captured by source"
 * card when the stats endpoint has no `byPlatform` yet (or the account has no
 * captures on the server but the local store already holds some). A source with
 * no `platform` is counted under `twitter`, mirroring the server's
 * `sourcePlatformSchema.default('twitter')`.
 */
export function countSourcesByPlatform(
  sources: SourceItem[]
): { platform: string; count: number }[] {
  const counts = new Map<string, number>();
  sources.forEach((source) => {
    const platform = source.platform?.trim().toLowerCase() || "twitter";
    counts.set(platform, (counts.get(platform) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count || a.platform.localeCompare(b.platform));
}

export function getUniqueAuthors(
  sources: SourceItem[]
): { name: string; handle: string; avatarUrl?: string }[] {
  const seen = new Set<string>();
  const authors: { name: string; handle: string; avatarUrl?: string }[] = [];
  for (const t of sources) {
    if (!seen.has(t.handle)) {
      seen.add(t.handle);
      authors.push({ name: t.name, handle: t.handle, avatarUrl: t.avatarUrl });
    }
  }
  return authors;
}

// ─── Chip Formatters ─────────────────────────────────────────────────────────

export function formatSourceCount(n: number): string {
  return n === 1 ? "1 Source" : `${n} Sources`;
}

export function formatTagCount(n: number): string {
  return `${n} Tags`;
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function formatCreatedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Activity ────────────────────────────────────────────────────────────────

/**
 * Turns a raw audit action (e.g. `collection.source_added`) into a short,
 * human-readable label for the Recent Activity feed. Source counts prefer the
 * pre-computed `added`/`removed` metadata and fall back to the id list length.
 */
export function describeCollectionActivity(
  action: string,
  metadata: Record<string, unknown> = {}
): string {
  const count = (key: string): number => {
    const value = metadata[key];
    if (typeof value === "number") return value;
    return Array.isArray(value) ? value.length : 0;
  };

  switch (action) {
    case "collection.created":
      return "Collection created";
    case "collection.updated":
      return "Collection details updated";
    case "collection.deleted":
      return "Collection deleted";
    case "collection.source_added": {
      const n = count("added") || count("sourceIds");
      return n === 1 ? "1 source added" : `${n} sources added`;
    }
    case "collection.source_removed": {
      const n = count("removed") || count("sourceIds");
      return n === 1 ? "1 source removed" : `${n} sources removed`;
    }
    default:
      return action
        .replace(/[._]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
