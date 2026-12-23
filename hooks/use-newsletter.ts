"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/query-factory";
import { createNewsletter } from "@/services/newsletters";
import {
  getNewsletter,
  previewNewsletter,
  regenerateNewsletter,
  saveNewsletter,
  validateNewsletter,
} from "@/services/newsletters";
import type {
  NewsletterDraft,
  NewsletterPreviewResult,
  NewsletterQualityReport,
  NewsletterResource,
} from "@/types/newsletter";

/**
 * Newsletter queries + mutations.
 *
 * `useNewsletter` fetches the current edition for a project
 * (`{newsletter: null}` when none exists yet). Save mutations carry the
 * canonical NewsletterDraft; a 409 `NEWSLETTER_VERSION_CONFLICT` is surfaced
 * to the caller (the autosave hook turns it into a refetch/reload).
 */
export function useNewsletter(projectId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.newsletters.detail(projectId ?? ""),
    queryFn: () => {
      if (!projectId) throw new Error("Missing project id");
      return getNewsletter(projectId);
    },
    enabled: Boolean(projectId),
    placeholderData: (previous) => previous,
  });
}

export function useCreateNewsletter(projectId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!projectId) throw new Error("Missing project id");
      return createNewsletter(projectId);
    },
    onSuccess: (newsletter) => {
      queryClient.setQueryData(queryKeys.newsletters.detail(newsletter.projectId), newsletter);
    },
  });
}

export interface SaveNewsletterMutationInput {
  projectId: string;
  updatedAt: string;
  content: NewsletterDraft;
}

/**
 * Raw save mutation — does NOT touch the cache (the autosave hook owns the
 * cache and must adopt the returned row to echo the fresh updatedAt).
 */
export function useSaveNewsletter() {
  return useMutation({
    mutationFn: ({ projectId, updatedAt, content }: SaveNewsletterMutationInput) =>
      saveNewsletter(projectId, { updatedAt, content }),
  });
}

/** Deterministic quality pass — persists the report on the row, returns it. */
export function useValidateNewsletter(projectId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!projectId) throw new Error("Missing project id");
      return validateNewsletter(projectId);
    },
    onSuccess: ({ newsletter }) => {
      if (projectId) {
        queryClient.setQueryData(queryKeys.newsletters.detail(projectId), newsletter);
      }
    },
  });
}

export interface RegenerateNewsletterMutationInput {
  projectId: string;
  brief?: string;
}

/** Re-enqueues a generation call through the backend (never client-side). */
export function useRegenerateNewsletter() {
  return useMutation({
    mutationFn: ({ projectId, brief }: RegenerateNewsletterMutationInput) =>
      regenerateNewsletter(projectId, brief),
  });
}

/**
 * Renders the current edition through the shared server-side email template.
 * A mutation (POST render on open) so the latest live draft — including any
 * unsaved editor changes — is always what gets previewed.
 */
export function useNewsletterPreview(projectId: string | undefined) {
  return useMutation({
    mutationFn: (content: NewsletterDraft): Promise<NewsletterPreviewResult> => {
      if (!projectId) throw new Error("Missing project id");
      return previewNewsletter(projectId, content);
    },
  });
}

export type { NewsletterResource, NewsletterPreviewResult, NewsletterQualityReport };