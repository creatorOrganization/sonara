import { apiClient } from "@/services/api-client";
import type {
  NewsletterDraft,
  NewsletterPreviewResult,
  NewsletterQualityReport,
  NewsletterResource,
} from "@/types/newsletter";

/**
 * Newsletter service — current edition API.
 *
 * The backend wraps every response in { success, message, data }; these
 * helpers unwrap the envelope (same pattern as `services/articles.ts` and
 * `services/podcast-scripts.ts`).
 */
interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

function unwrap<T>(raw: unknown): T {
  return (raw as ApiEnvelope<T>).data;
}

export interface SaveNewsletterInput {
  /** The newsletter row's `updatedAt` the client last read (concurrency token). */
  updatedAt: string;
  content: NewsletterDraft;
}

/** POST /api/projects/:projectId/newsletter — create a blank manual edition. */
export async function createNewsletter(projectId: string): Promise<NewsletterResource> {
  const response = await apiClient.post<unknown>(`/projects/${projectId}/newsletter`, {});
  const data = unwrap<{ newsletter: NewsletterResource }>(response.data);
  return data.newsletter;
}

/** GET /api/projects/:projectId/newsletter — `null` when none exists yet. */
export async function getNewsletter(projectId: string): Promise<NewsletterResource | null> {
  const response = await apiClient.get<unknown>(`/projects/${projectId}/newsletter`);
  const data = unwrap<{ newsletter: NewsletterResource | null }>(response.data);
  return data.newsletter;
}

/** PATCH /api/projects/:projectId/newsletter — optimistic concurrency. */
export async function saveNewsletter(
  projectId: string,
  input: SaveNewsletterInput,
): Promise<NewsletterResource> {
  const response = await apiClient.patch<unknown>(`/projects/${projectId}/newsletter`, input);
  const data = unwrap<{ newsletter: NewsletterResource }>(response.data);
  return data.newsletter;
}

/** POST /api/projects/:projectId/newsletter/validate — deterministic quality pass. */
export async function validateNewsletter(
  projectId: string,
): Promise<{ report: NewsletterQualityReport; newsletter: NewsletterResource }> {
  const response = await apiClient.post<unknown>(`/projects/${projectId}/newsletter/validate`);
  const data = unwrap<{ report: NewsletterQualityReport; newsletter: NewsletterResource }>(
    response.data,
  );
  return data;
}

export interface RegenerateNewsletterResult {
  generation: {
    id: string;
    status: string;
    errorMessage?: string | null;
  };
  reused: boolean;
  newsletter: NewsletterResource;
}

/** POST /api/projects/:projectId/newsletter/regenerate — re-enqueue generation call. */
export async function regenerateNewsletter(
  projectId: string,
  brief?: string,
): Promise<RegenerateNewsletterResult> {
  const response = await apiClient.post<unknown>(`/projects/${projectId}/newsletter/regenerate`, {
    brief: brief?.trim() ? brief.trim() : undefined,
  });
  return unwrap<RegenerateNewsletterResult>(response.data);
}

/** POST /api/projects/:projectId/newsletter/materialize — re-run completion hook for orphaned generations. */
export async function materializeNewsletter(
  projectId: string,
): Promise<NewsletterResource> {
  const response = await apiClient.post<unknown>(`/projects/${projectId}/newsletter/materialize`);
  const data = unwrap<{ newsletter: NewsletterResource }>(response.data);
  return data.newsletter;
}

/**
 * POST /api/projects/:projectId/newsletter/preview — render the current (live)
 * edition with the shared server-side email template. Returns the exact HTML a
 * recipient would receive by email.
 */
export async function previewNewsletter(
  projectId: string,
  content: NewsletterDraft,
): Promise<NewsletterPreviewResult> {
  const response = await apiClient.post<unknown>(`/projects/${projectId}/newsletter/preview`, {
    content,
  });
  return unwrap<NewsletterPreviewResult>(response.data);
}