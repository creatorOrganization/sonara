/**
 * Centralized query key factory for predictable, type-safe TanStack Query key management
 */
export const queryKeys = {
  all: ["sonara"] as const,
  system: () => [...queryKeys.all, "system"] as const,
  health: () => [...queryKeys.system(), "health"] as const,
  dashboard: {
    all: () => [...queryKeys.all, "dashboard"] as const,
    stats: () => [...queryKeys.dashboard.all(), "stats"] as const,
  },
  user: () => [...queryKeys.all, "user"] as const,
  profile: () => [...queryKeys.user(), "profile"] as const,
  settings: () => [...queryKeys.user(), "settings"] as const,
  podcasts: {
    all: () => [...queryKeys.all, "podcasts"] as const,
    list: (filters: object) => [...queryKeys.podcasts.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.podcasts.all(), "detail", id] as const,
  },
  media: {
    all: () => [...queryKeys.all, "media"] as const,
    list: (filters: object) => [...queryKeys.media.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.media.all(), "detail", id] as const,
  },
  sources: {
    all: () => [...queryKeys.all, "sources"] as const,
    list: (filters: object) => [...queryKeys.sources.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.sources.all(), "detail", id] as const,
  },
  tags: {
    all: () => [...queryKeys.all, "tags"] as const,
    list: (filters: object) => [...queryKeys.tags.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.tags.all(), "detail", id] as const,
  },
  collections: {
    all: () => [...queryKeys.all, "collections"] as const,
    list: (filters: object) => [...queryKeys.collections.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.collections.all(), "detail", id] as const,
    activity: (id: string) => [...queryKeys.collections.all(), "activity", id] as const,
    projects: (id: string) => [...queryKeys.collections.all(), "projects", id] as const,
  },
  projects: {
    all: () => [...queryKeys.all, "projects"] as const,
    list: (filters: object) => [...queryKeys.projects.all(), "list", filters] as const,
    detail: (id: string) => [...queryKeys.projects.all(), "detail", id] as const,
    outputs: (id: string) => [...queryKeys.projects.all(), "outputs", id] as const,
  },
  articles: {
    all: () => [...queryKeys.all, "articles"] as const,
    detail: (projectId: string) => [...queryKeys.articles.all(), "detail", projectId] as const,
    versions: (projectId: string) => [...queryKeys.articles.all(), "versions", projectId] as const,
  },
  podcastScripts: {
    all: () => [...queryKeys.all, "podcast-scripts"] as const,
    detail: (projectId: string) => [...queryKeys.podcastScripts.all(), "detail", projectId] as const,
    versions: (projectId: string) => [...queryKeys.podcastScripts.all(), "versions", projectId] as const,
  },
  newsletters: {
    all: () => [...queryKeys.all, "newsletters"] as const,
    detail: (projectId: string) => [...queryKeys.newsletters.all(), "detail", projectId] as const,
  },
  generations: {
    all: () => [...queryKeys.all, "generations"] as const,
    detail: (id: string) => [...queryKeys.generations.all(), "detail", id] as const,
  },
};
