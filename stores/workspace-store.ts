"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toast } from "sonner";
import { ApiError } from "@/services/api-client";
import { SourceItem, CollectionItem, mockSources, mockCollections } from "@/lib/mock-dashboard-data";
import { mapApiSourceToItem } from "@/lib/source-mapper";
import { mapApiCollectionToItem } from "@/lib/collection-mapper";
import * as SourceService from "@/services/sources";
import * as CollectionService from "@/services/collections";
import * as TagService from "@/services/tags";
import { queryKeys } from "@/services/query-factory";
import { getQueryClient } from "@/lib/query-client";

const LEGACY_SOURCES_KEY = "sonara_sources";
const LEGACY_COLLECTIONS_KEY = "sonara_collections";

export interface WorkspaceState {
  sources: SourceItem[];
  collections: CollectionItem[];
  isLoading: boolean;
  hydrated: boolean;
  initialized: boolean;

  // Source operations
  toggleFavorite: (sourceId: string) => void;
  toggleArchive: (sourceId: string) => void;
  deleteSource: (sourceId: string) => void;
  addSourceTags: (sourceId: string, tags: string[]) => void;
  removeSourceTag: (sourceId: string, tag: string) => void;
  moveSourceToCollection: (sourceId: string, collectionId: string | null, collectionName?: string) => void;

  // Bulk operations
  bulkAddToCollection: (sourceIds: string[], collectionId: string | null, collectionName?: string) => void;
  bulkApplyTags: (sourceIds: string[], tags: string[]) => void;
  bulkRemoveTags: (sourceIds: string[], tags: string[]) => void;
  bulkDeleteSources: (sourceIds: string[]) => void;
  bulkArchiveSources: (sourceIds: string[]) => void;

  // Sync
  refreshSources: () => Promise<void>;
  silentRefreshSources: () => Promise<void>;

  // Collection operations
  createCollection: (
    name: string,
    description: string,
    coverType?: CollectionItem["coverType"],
    coverValue?: string
  ) => string;
  duplicateCollection: (collectionId: string) => void;
  deleteCollection: (collectionId: string) => void;
  updateCollection: (collectionId: string, updates: Partial<CollectionItem>) => void;
  reorderSources: (collectionId: string, orderedIds: string[]) => void;

  // Lifecycle
  initialize: () => Promise<void>;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

/**
 * Maps free-text tag names to their existing tag IDs. Tags must be created
 * first (via the "My Tags" manager) — unknown names are silently skipped so
 * applying a tag to a source never creates a tag.
 */
async function resolveTagIds(tagNames: string[]): Promise<string[]> {
  if (tagNames.length === 0) return [];
  const existing = await TagService.getTags({ limit: 100 });
  const byName = new Map(existing.items.map((tag) => [tag.name.toLowerCase(), tag.id]));
  return tagNames
    .map((name) => byName.get(name.trim().toLowerCase()))
    .filter((id): id is string => Boolean(id));
}

/**
 * Count of optimistic mutations currently awaiting a server response.
 *
 * The live poller must not write while this is non-zero: a poll that lands
 * between the optimistic `set` and the server accepting the change would
 * overwrite the user's action with the pre-mutation state, making the UI
 * flicker back. Skipping the tick costs nothing — the next one lands 10s later
 * with the settled server state.
 */
let pendingMutations = 0;

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => {
      /**
       * Post-mutation reconciliation.
       *
       * Previously this invalidated `queryKeys.sources.all()`, but no query was
       * ever registered under that key, so it was a no-op: after a favorite or
       * archive the optimistic value stood until the next full page load.
       * Now it refetches the store itself and invalidates collection queries
       * (whose detail payloads embed sources), so the optimistic write is
       * confirmed against the server promptly.
       */
      const invalidateSources = () => {
        void get().silentRefreshSources();
        getQueryClient().invalidateQueries({ queryKey: queryKeys.collections.all() });
      };
      const invalidateCollections = () =>
        getQueryClient().invalidateQueries({ queryKey: queryKeys.collections.all() });
      const invalidateTags = () =>
        getQueryClient().invalidateQueries({ queryKey: queryKeys.tags.all() });

      const loadServerSources = async () => {
        const [sourceResult, collectionResult] = await Promise.all([
          SourceService.getSources({ limit: 100 }),
          CollectionService.getCollections({ limit: 100 }),
        ]);
        const nameById = new Map(collectionResult.items.map((c) => [c.publicId ?? c.id, c.name]));
        const apiSources = sourceResult.items.map((source) =>
          mapApiSourceToItem(source, (id) => nameById.get(id))
        );
        const apiCollections = collectionResult.items.map(mapApiCollectionToItem);
        // Collections must be synced too — otherwise the demo/mock fallback
        // created below stays on screen after a real (possibly empty) server
        // load, e.g. showing "The Naval Almanac" to a user with no collections.
        set({ sources: apiSources, collections: apiCollections });
        return apiSources;
      };

      /**
       * True when a server snapshot differs from what the UI is showing in a
       * way the user can actually perceive.
       *
       * `timeAgo` is deliberately excluded: it is derived from `Date.now()` on
       * every map, so it changes on literally every poll. Including it would
       * make each tick look like a change and re-render every source row in the
       * library forever, with no visible benefit.
       */
      const hasVisibleSourceChange = (next: SourceItem[], current: SourceItem[]) => {
        if (next.length !== current.length) return true;
        const byId = new Map(current.map((t) => [t.id, t]));
        return next.some((source) => {
          const prev = byId.get(source.id);
          if (!prev) return true;
          return (
            prev.isFavorite !== source.isFavorite ||
            prev.isArchived !== source.isArchived ||
            prev.collectionId !== source.collectionId ||
            prev.content !== source.content ||
            prev.capturedAt !== source.capturedAt ||
            prev.tags.length !== source.tags.length ||
            prev.tags.some((tag, i) => tag !== source.tags[i])
          );
        });
      };

      const hasVisibleCollectionChange = (next: CollectionItem[], current: CollectionItem[]) => {
        if (next.length !== current.length) return true;
        const byId = new Map(current.map((c) => [c.id, c]));
        return next.some((col) => {
          const prev = byId.get(col.id);
          return !prev || prev.sourcesCount !== col.sourcesCount;
        });
      };

      /**
       * Apply an optimistic UI change, fire the API request, then roll back on
       * failure. `optimistic` returns the next sources+collections snapshot.
       */
      const runOptimistic = (
        optimistic: () => { nextSources: SourceItem[]; nextCollections: CollectionItem[] },
        request: () => Promise<unknown>,
        messages: { success?: string; error: string },
        invalidate: () => void
      ) => {
        const prevSources = get().sources;
        const prevCollections = get().collections;
        const { nextSources, nextCollections } = optimistic();

        set({ sources: nextSources, collections: nextCollections });

        pendingMutations += 1;
        request()
          .then(() => {
            if (messages.success) toast.success(messages.success);
            invalidate();
          })
          .catch((error: unknown) => {
            set({ sources: prevSources, collections: prevCollections });
            toast.error(getErrorMessage(error, messages.error));
          })
          .finally(() => {
            pendingMutations -= 1;
          });
      };

      return {
        sources: [],
        collections: [],
        isLoading: true,
        hydrated: false,
        initialized: false,

        // ─── Source Actions ─────────────────────────────────────────────
        toggleFavorite: (sourceId) => {
          const { sources, collections } = get();
          const source = sources.find((t) => t.id === sourceId);
          if (!source) return;
          const next = !source.isFavorite;

          runOptimistic(
            () => ({
              nextSources: sources.map((t) => (t.id === sourceId ? { ...t, isFavorite: next } : t)),
              nextCollections: collections,
            }),
            () => (next ? SourceService.favoriteSource(sourceId) : SourceService.unfavoriteSource(sourceId)),
            { success: next ? "Added to favorites" : "Removed from favorites", error: "Couldn't update favorite" },
            invalidateSources
          );
        },

        toggleArchive: (sourceId) => {
          const { sources, collections } = get();
          const source = sources.find((t) => t.id === sourceId);
          if (!source) return;
          const next = !source.isArchived;

          runOptimistic(
            () => ({
              nextSources: sources.map((t) => (t.id === sourceId ? { ...t, isArchived: next } : t)),
              nextCollections: collections,
            }),
            () => (next ? SourceService.archiveSource(sourceId) : SourceService.restoreSource(sourceId)),
            { success: next ? "Source archived" : "Source restored", error: "Couldn't update archive status" },
            invalidateSources
          );
        },

        deleteSource: (sourceId) => {
          const { sources, collections } = get();
          const source = sources.find((t) => t.id === sourceId);
          if (!source) return;

          runOptimistic(
            () => {
              const updatedSources = sources.filter((t) => t.id !== sourceId);
              const updatedCollections = collections.map((col) =>
                source.collectionId && (col.publicId ?? col.id) === source.collectionId
                  ? { ...col, sourcesCount: Math.max(0, col.sourcesCount - 1) }
                  : col
              );
              return { nextSources: updatedSources, nextCollections: updatedCollections };
            },
            () => SourceService.deleteSource(sourceId),
            { success: "Source deleted", error: "Couldn't delete source" },
            () => {
              invalidateSources();
              invalidateCollections();
            }
          );
        },

        addSourceTags: (sourceId, tagsToAdd) => {
          const { sources, collections } = get();
          runOptimistic(
            () => ({
              nextSources: sources.map((t) =>
                t.id === sourceId ? { ...t, tags: Array.from(new Set([...t.tags, ...tagsToAdd])) } : t
              ),
              nextCollections: collections,
            }),
            async () => {
              const tagIds = await resolveTagIds(tagsToAdd);
              if (tagIds.length > 0) await SourceService.assignTags(sourceId, { tagIds });
            },
            { success: "Tags added", error: "Couldn't add tags" },
            () => {
              invalidateSources();
              invalidateTags();
            }
          );
        },

        removeSourceTag: (sourceId, tagToRemove) => {
          const { sources, collections } = get();
          runOptimistic(
            () => ({
              nextSources: sources.map((t) =>
                t.id === sourceId ? { ...t, tags: t.tags.filter((tag) => tag !== tagToRemove) } : t
              ),
              nextCollections: collections,
            }),
            async () => {
              const existing = await TagService.getTags({ limit: 100 });
              const tag = existing.items.find(
                (item) => item.name.toLowerCase() === tagToRemove.toLowerCase()
              );
              if (tag) await SourceService.removeTag(sourceId, tag.id);
            },
            { success: "Tag removed", error: "Couldn't remove tag" },
            () => {
              invalidateSources();
              invalidateTags();
            }
          );
        },

        moveSourceToCollection: (sourceId, collectionId, collectionName) => {
          const { sources, collections } = get();
          const oldSource = sources.find((t) => t.id === sourceId);
          if (!oldSource) return;

          const oldCollectionId = oldSource.collectionId;
          const targetName = collectionId ? collectionName ?? "" : "Unorganized";

          runOptimistic(
            () => {
              const updatedSources = sources.map((t) =>
                t.id === sourceId ? { ...t, collectionId, collection: targetName } : t
              );

              const updatedCollections = collections.map((col) => {
                if (collectionId && (col.publicId ?? col.id) === collectionId && oldCollectionId !== collectionId) {
                  return { ...col, sourcesCount: col.sourcesCount + 1 };
                }
                if (oldCollectionId && (col.publicId ?? col.id) === oldCollectionId && oldCollectionId !== collectionId) {
                  return { ...col, sourcesCount: Math.max(0, col.sourcesCount - 1) };
                }
                return col;
              });

              return { nextSources: updatedSources, nextCollections: updatedCollections };
            },
            () =>
              collectionId
                ? SourceService.addCollections(sourceId, { collectionIds: [collectionId] })
                : oldCollectionId
                  ? SourceService.removeCollection(sourceId, oldCollectionId)
                  : Promise.resolve(),
            { success: collectionId ? "Added to collection" : "Removed from collection", error: "Couldn't update collection" },
            invalidateCollections
          );
        },

        // ─── Bulk Actions ──────────────────────────────────────────────
        bulkAddToCollection: (sourceIds, collectionId, collectionName) => {
          const { sources, collections } = get();
          const targetName = collectionId ? collectionName ?? "" : "Unorganized";

          runOptimistic(
            () => {
              const updatedSources = sources.map((t) =>
                sourceIds.includes(t.id) ? { ...t, collectionId, collection: targetName } : t
              );

              const updatedCollections = collections.map((col) => {
                const addedCount = sourceIds.filter((id) => {
                  const t = sources.find((x) => x.id === id);
                  return t && t.collectionId !== collectionId && collectionId === (col.publicId ?? col.id);
                }).length;
                const removedCount = sourceIds.filter((id) => {
                  const t = sources.find((x) => x.id === id);
                  return t && t.collectionId === (col.publicId ?? col.id) && collectionId !== (col.publicId ?? col.id);
                }).length;
                if (addedCount > 0 || removedCount > 0) {
                  return { ...col, sourcesCount: Math.max(0, col.sourcesCount + addedCount - removedCount) };
                }
                return col;
              });

              return { nextSources: updatedSources, nextCollections: updatedCollections };
            },
            async () => {
              if (collectionId) {
                await SourceService.bulkAddCollections({ sourceIds, collectionIds: [collectionId] });
              } else {
                const oldIds = Array.from(new Set(
                  sources.filter((t) => sourceIds.includes(t.id)).map((t) => t.collectionId).filter(Boolean) as string[]
                ));
                if (oldIds.length > 0) {
                  await SourceService.bulkRemoveCollections({ sourceIds, collectionIds: oldIds });
                }
              }
            },
            { success: collectionId ? "Added to collection" : "Removed from collections", error: "Couldn't update collections" },
            invalidateCollections
          );
        },

        bulkApplyTags: (sourceIds, tagsToAdd) => {
          const { sources, collections } = get();
          runOptimistic(
            () => ({
              nextSources: sources.map((t) =>
                sourceIds.includes(t.id) ? { ...t, tags: Array.from(new Set([...t.tags, ...tagsToAdd])) } : t
              ),
              nextCollections: collections,
            }),
            async () => {
              const tagIds = await resolveTagIds(tagsToAdd);
              if (tagIds.length > 0) await SourceService.bulkAssignTags({ sourceIds, tagIds });
            },
            { success: "Tags added", error: "Couldn't add tags" },
            () => {
              invalidateSources();
              invalidateTags();
            }
          );
        },

        bulkRemoveTags: (sourceIds, tagsToRemove) => {
          const { sources, collections } = get();
          runOptimistic(
            () => ({
              nextSources: sources.map((t) =>
                sourceIds.includes(t.id) ? { ...t, tags: t.tags.filter((tag) => !tagsToRemove.includes(tag)) } : t
              ),
              nextCollections: collections,
            }),
            async () => {
              const existing = await TagService.getTags({ limit: 100 });
              const tagIds = existing.items
                .filter((tag) => tagsToRemove.some((name) => name.toLowerCase() === tag.name.toLowerCase()))
                .map((tag) => tag.id);
              if (tagIds.length > 0) {
                await SourceService.bulkRemoveTags({ sourceIds, tagIds });
              }
            },
            { success: "Tags removed", error: "Couldn't remove tags" },
            () => {
              invalidateSources();
              invalidateTags();
            }
          );
        },

        bulkDeleteSources: (sourceIds) => {
          const { sources, collections } = get();
          runOptimistic(
            () => {
              const updatedSources = sources.filter((t) => !sourceIds.includes(t.id));
              const updatedCollections = collections.map((col) => {
                const deletedFromCol = sources.filter(
                  (t) => sourceIds.includes(t.id) && t.collectionId === (col.publicId ?? col.id)
                ).length;
                return { ...col, sourcesCount: Math.max(0, col.sourcesCount - deletedFromCol) };
              });
              return { nextSources: updatedSources, nextCollections: updatedCollections };
            },
            () => SourceService.bulkDelete({ sourceIds }),
            { success: "Sources deleted", error: "Couldn't delete sources" },
            () => {
              invalidateSources();
              invalidateCollections();
            }
          );
        },

        bulkArchiveSources: (sourceIds) => {
          const { sources, collections } = get();
          runOptimistic(
            () => ({
              nextSources: sources.map((t) => (sourceIds.includes(t.id) ? { ...t, isArchived: true } : t)),
              nextCollections: collections,
            }),
            () => SourceService.bulkArchive({ sourceIds }),
            { success: "Sources archived", error: "Couldn't archive sources" },
            invalidateSources
          );
        },

        // ─── Sync ───────────────────────────────────────────────────────
        refreshSources: async () => {
          try {
            await loadServerSources();
            toast.success("Source library synced");
          } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't sync source library"));
          }
        },

        /**
         * Background refresh used by the live poller. Never toasts, never
         * touches `isLoading`, and never writes when the server snapshot is
         * perceptually identical to what is already on screen — otherwise every
         * 10s tick would replace all 100 source objects and re-render the whole
         * Library for no visible change.
         */
        silentRefreshSources: async () => {
          // An optimistic write is in flight; writing now would overwrite the
          // user's own action with pre-mutation state.
          if (pendingMutations > 0) return;

          const [sourceResult, collectionResult] = await Promise.all([
            SourceService.getSources({ limit: 100 }),
            CollectionService.getCollections({ limit: 100 }),
          ]);

          const nameById = new Map(collectionResult.items.map((c) => [c.publicId ?? c.id, c.name]));
          const apiSources = sourceResult.items.map((source) =>
            mapApiSourceToItem(source, (id) => nameById.get(id))
          );
          const apiCollections = collectionResult.items.map(mapApiCollectionToItem);

          const current = get();
          const sourcesChanged = hasVisibleSourceChange(apiSources, current.sources);
          const collectionsChanged = hasVisibleCollectionChange(apiCollections, current.collections);
          if (!sourcesChanged && !collectionsChanged) return;

          set({
            ...(sourcesChanged ? { sources: apiSources } : {}),
            ...(collectionsChanged ? { collections: apiCollections } : {}),
          });
        },

        // ─── Collection Actions ─────────────────────────────────────────
        createCollection: (
          name,
          description,
          coverType = "pattern",
          coverValue = "gradient-indigo"
        ) => {
          const id = `col-${Date.now()}`;
          const newCol: CollectionItem = {
            id,
            name,
            description,
            coverType,
            coverValue,
            sourcesCount: 0,
            updatedAt: "Created just now",
            updatedAtTime: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            status: "planning",
            tags: [],
            authors: [],
            notes: `Notes for ${name}:\nStart organizing ideas here...`,
            aiSummary: "AI Summary will appear here after sources are curated.",
            scriptOutline: "### Section 1: Intro\n- Introduction summary\n\n### Section 2: Discussion\n- Main details\n\n### Section 3: Summary\n- Conclusion",
            podcastSettings: {
              voice: "Serena - Natural & Warm",
              music: "None",
              duration: "10-15 mins",
              language: "English",
              style: "Conversational",
            },
            generationHistory: [],
          };

          set({ collections: [newCol, ...get().collections] });
          return id;
        },

        duplicateCollection: (collectionId) => {
          const { sources, collections } = get();
          const original = collections.find((c) => c.id === collectionId);
          if (!original) return;

          const newId = `col-${Date.now()}`;
          const duplicate: CollectionItem = {
            ...original,
            id: newId,
            name: `${original.name} Copy`,
            createdAt: new Date().toISOString(),
            updatedAt: "Created just now",
            updatedAtTime: new Date().toISOString(),
            generationHistory: [],
          };

          const originalSources = sources.filter((t) => t.collectionId === collectionId);
          const duplicatedSources = originalSources.map((t) => ({
            ...t,
            id: `source-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            collectionId: newId,
            collection: duplicate.name,
          }));

          set({ sources: [...sources, ...duplicatedSources], collections: [duplicate, ...collections] });
        },

        deleteCollection: (collectionId) => {
          const { sources, collections } = get();
          const updatedCollections = collections.filter((c) => c.id !== collectionId);
          const updatedSources = sources.map((t) =>
            t.collectionId === collectionId ? { ...t, collectionId: null, collection: "Unorganized" } : t
          );
          set({ sources: updatedSources, collections: updatedCollections });
        },

        updateCollection: (collectionId, updates) => {
          const updated = get().collections.map((col) => {
            if (col.id === collectionId) {
              return {
                ...col,
                ...updates,
                updatedAt: "Updated just now",
                updatedAtTime: new Date().toISOString(),
              };
            }
            return col;
          });
          set({ collections: updated });
        },

        reorderSources: (collectionId, orderedIds) => {
          const { sources, collections } = get();
          const otherSources = sources.filter((t) => t.collectionId !== collectionId);
          const collectionSources = sources.filter((t) => t.collectionId === collectionId);
          const sortedCollectionSources = [...collectionSources].sort(
            (a, b) => orderedIds.indexOf(a.id) - orderedIds.indexOf(b.id)
          );
          set({ sources: [...otherSources, ...sortedCollectionSources], collections });
        },

        // ─── Lifecycle ──────────────────────────────────────────────────
        initialize: async () => {
          if (get().initialized) return;
          set({ initialized: true, isLoading: true });

          // Seed from the legacy pre-Zustand keys once, or fall back to mocks.
          if (get().sources.length === 0 && get().collections.length === 0) {
            try {
              const storedSources =
                typeof window !== "undefined" ? localStorage.getItem(LEGACY_SOURCES_KEY) : null;
              const storedCollections =
                typeof window !== "undefined" ? localStorage.getItem(LEGACY_COLLECTIONS_KEY) : null;

              set({
                sources: storedSources ? JSON.parse(storedSources) : mockSources,
                collections: storedCollections ? JSON.parse(storedCollections) : mockCollections,
              });

              if (typeof window !== "undefined") {
                localStorage.removeItem(LEGACY_SOURCES_KEY);
                localStorage.removeItem(LEGACY_COLLECTIONS_KEY);
              }
            } catch (e) {
              console.error("Failed to load workspace cache:", e);
              set({ sources: mockSources, collections: mockCollections });
            }
          }

          try {
            await loadServerSources();
          } catch {
            // Unauthenticated or offline: keep the cached snapshot.
          } finally {
            set({ isLoading: false });
          }
        },
      };
    },
    {
      name: "sonara.workspace",
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : (undefined as unknown as Storage)
      ),
      partialize: (state) => ({ sources: state.sources, collections: state.collections }),
      onRehydrateStorage: () => () => {
        useWorkspaceStore.setState({ hydrated: true });
      },
    }
  )
);
