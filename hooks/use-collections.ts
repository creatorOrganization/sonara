"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/services/api-client";
import { LIVE_REFRESH_INTERVAL_MS } from "@/lib/live-refresh";
import { queryKeys } from "@/services/query-factory";
import * as CollectionService from "@/services/collections";
import type {
  CollectionCreatePayload,
  CollectionListParams,
  CollectionListResult,
  CollectionUpdatePayload,
} from "@/types/collections";

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

export function useCollections(params: CollectionListParams = {}) {
  return useQuery({
    queryKey: queryKeys.collections.list(params),
    queryFn: () => CollectionService.getCollections(params),
    placeholderData: (previous) => previous,
    // Each row shows `sourceCount`, which moves as sources are added to or
    // removed from a collection. Already renders an `isFetching` affordance.
    refetchInterval: LIVE_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCollectionDetail(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.collections.detail(id ?? ""),
    queryFn: () => {
      if (!id) throw new Error("Missing collection id");
      return CollectionService.getCollection(id);
    },
    enabled: Boolean(id),
    placeholderData: (previous) => previous,
    // Polled because this payload embeds sources and is what backs the four
    // project workspaces (article, newsletter, podcast, thread). A source added
    // by the extension must appear here without a manual reload.
    refetchInterval: LIVE_REFRESH_INTERVAL_MS,
    // Skip refetching when the tab is in the background; `LiveSourceSync`
    // catches up on return via its visibility handler.
    refetchIntervalInBackground: false,
  });
}

export function useCollectionProjects(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.collections.projects(id ?? ""),
    queryFn: () => {
      if (!id) throw new Error("Missing collection id");
      return CollectionService.getCollectionProjects(id);
    },
    enabled: Boolean(id),
    placeholderData: (previous) => previous,
  });
}

export function useCollectionActivity(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.collections.activity(id ?? ""),
    queryFn: () => {
      if (!id) throw new Error("Missing collection id");
      return CollectionService.getCollectionActivity(id, { limit: 20 });
    },
    enabled: Boolean(id),
    placeholderData: (previous) => previous,
  });
}

export function useCreateCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CollectionCreatePayload) =>
      CollectionService.createCollection(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all() });
      toast.success("Collection created");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to create collection"));
    },
  });
}

export function useUpdateCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: CollectionUpdatePayload;
    }) => CollectionService.updateCollection(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.collections.all() });
      const previous = queryClient.getQueriesData<CollectionListResult>({
        queryKey: queryKeys.collections.all(),
      });

      queryClient.setQueriesData<CollectionListResult>(
        { queryKey: queryKeys.collections.all() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((collection) =>
              collection.id === id || collection.publicId === id
                ? {
                    ...collection,
                    name: payload.name ?? collection.name,
                    description:
                      payload.description !== undefined
                        ? payload.description
                        : collection.description,
                    status: payload.status ?? collection.status,
                    coverType: payload.coverType ?? collection.coverType,
                    coverValue: payload.coverValue ?? collection.coverValue,
                    updatedAt: new Date().toISOString(),
                  }
                : collection,
            ),
          };
        },
      );

      return { previous };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all() });
      toast.success("Collection updated");
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getErrorMessage(error, "Failed to update collection"));
    },
  });
}

export function useDeleteCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => CollectionService.deleteCollection(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.collections.all() });
      const previous = queryClient.getQueriesData<CollectionListResult>({
        queryKey: queryKeys.collections.all(),
      });

      queryClient.setQueriesData<CollectionListResult>(
        { queryKey: queryKeys.collections.all() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.filter((collection) => collection.id !== id),
            pagination: {
              ...old.pagination,
              totalItems: Math.max(0, old.pagination.totalItems - 1),
            },
          };
        },
      );

      return { previous };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all() });
      toast.success("Collection deleted");
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getErrorMessage(error, "Failed to delete collection"));
    },
  });
}
