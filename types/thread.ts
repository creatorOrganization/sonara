/** A single post in a Twitter/X thread. */
export interface ThreadPost {
  id: string;
  order: number;
  content: string; // plain text content for the post
  characterCount: number;
  sourceIds: string[]; // referenced source sources
}

export interface ThreadDocument {
  posts: ThreadPost[];
}

export const MAX_SOURCE_CHARS = 280;

export function createPost(order: number): ThreadPost {
  return {
    id: crypto.randomUUID(),
    order,
    content: "",
    characterCount: 0,
    sourceIds: [],
  };
}
