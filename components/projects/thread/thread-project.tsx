"use client";

import * as React from "react";
import type { Project } from "@/types/projects";
import { useCollectionDetail } from "@/hooks/use-collections";
import { ThreadEditor } from "./thread-editor";
import { ThreadPreview } from "./thread-preview";
import type { ThreadPost } from "@/types/thread";
import { createPost } from "@/types/thread";
import { Skeleton } from "@/components/ui/skeleton";

type ThreadStep = "editor" | "preview";

export function ThreadProject({ project }: { project: Project }) {
  const [step, setStep] = React.useState<ThreadStep>("editor");
  const [posts, setPosts] = React.useState<ThreadPost[]>([createPost(0), createPost(1)]);

  const { data: collectionDetail, isLoading } = useCollectionDetail(project.collectionId);
  const collection = collectionDetail?.collection;
  const sources = collectionDetail?.items ?? [];

  if (isLoading) {
    return (
      <div className="w-full px-6 md:px-10 py-8 space-y-6">
        <Skeleton className="w-full h-14 rounded-lg" />
        <div className="flex gap-4">
          <Skeleton className="w-72 h-[60vh] rounded-lg shrink-0" />
          <div className="flex-1 space-y-4">
            <Skeleton className="w-full h-40 rounded-2xl" />
            <Skeleton className="w-full h-40 rounded-2xl" />
          </div>
          <Skeleton className="w-72 h-[60vh] rounded-lg shrink-0" />
        </div>
      </div>
    );
  }

  if (step === "preview") {
    return (
      <ThreadPreview
        project={project}
        posts={posts}
        onBack={() => setStep("editor")}
      />
    );
  }

  return (
    <ThreadEditor
      project={project}
      collection={collection}
      sources={sources}
      posts={posts}
      onPostsChange={setPosts}
      onPreviewToggle={() => setStep("preview")}
    />
  );
}
