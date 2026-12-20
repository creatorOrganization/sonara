"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle, FontFamily } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";

import type { Project } from "@/types/projects";
import type { Collection } from "@/types/collections";
import type { Source } from "@/types/sources";
import type { NewsletterDraft, NewsletterResource } from "@/types/newsletter";

import { ArticleEditorToolbar } from "@/components/projects/article/article-editor-toolbar";
import { ArticleSources } from "@/components/projects/article/article-sources";
import { SourceReferenceExtension } from "@/components/projects/article/article-source-ref";
import { EditorShell } from "@/components/projects/editor-shell";
import { ProjectStatusActions } from "@/components/projects/project-status-actions";
import { NewsletterReviewPanel } from "./newsletter-review";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newsletterToHtml, htmlToNewsletter, emptyNewsletter } from "@/lib/newsletter/convert";
import { useNewsletterAutosave } from "@/hooks/use-newsletter-autosave";
import { Mail, Layers, Database, FileText, AtSign } from "lucide-react";

export interface NewsletterEditorProps {
  project: Project;
  collection?: Collection;
  sources: Source[];
  /** Current newsletter row — the canonical draft lives here (autosave + conflict reload). */
  newsletter: NewsletterResource;
  /** The live draft held by the parent (updated on every edit). Used to re-seed
   *  the editor on remount so toggling preview never loses unsaved content. */
  draft?: NewsletterDraft | null;
  /** Called on every edit with the latest canonical draft (drives preview). */
  onDraftChange?: (draft: NewsletterDraft) => void;
  focusMode: boolean;
  onFocusModeChange: (focused: boolean) => void;
  onPreviewToggle: () => void;
}

export function NewsletterEditor({
  project,
  collection,
  sources,
  newsletter,
  draft,
  onDraftChange,
  focusMode,
  onFocusModeChange,
  onPreviewToggle,
}: NewsletterEditorProps) {
  // The canonical draft is the single source of truth; Tiptap edits an HTML
  // projection of it. `latestDraftRef` holds the most recent conversion so the
  // autosave controller always persists the freshest state. The parent's live
  // `draft` takes precedence over `newsletter.content` so re-mounting the
  // editor (e.g. toggling preview) restores the freshest content, not a stale
  // save. `subjectLine` + `previewText` have NO HTML projection — they are
  // preserved through `htmlToNewsletter(_, previous)` on every update.
  const canonicalDraft = React.useMemo(
    () => draft ?? newsletter.content ?? emptyNewsletter(project.name),
    [draft, newsletter.content, project.name]
  );
  const latestDraftRef = React.useRef<NewsletterDraft>(canonicalDraft);
  const onDraftChangeRef = React.useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  const { state: autosaveState, markDirty, saveNow } = useNewsletterAutosave({
    projectId: project.publicId,
    newsletter,
    getContent: () => latestDraftRef.current,
  });

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({ multicolor: false }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: "Write the edition body...",
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      Subscript,
      Superscript,
      SourceReferenceExtension,
    ],
    content: newsletterToHtml(canonicalDraft),
    onUpdate: ({ editor }) => {
      const next = htmlToNewsletter(editor.getHTML(), latestDraftRef.current);
      latestDraftRef.current = next;
      onDraftChangeRef.current?.(next);
      markDirty();
    },
    editorProps: {
      attributes: {
        class: "prose prose-sm dark:prose-invert focus:outline-none max-w-none text-foreground leading-relaxed py-6 select-text",
      },
    },
  });

  // 409 `NEWSLETTER_VERSION_CONFLICT` → the hook invalidated + refetched the
  // row; once a NEWER updatedAt lands, reload the editor from the freshest
  // canonical draft so work continues from a non-conflicting baseline. (Edits
  // never bump `documentVersion`, so updatedAt is the change signal.)
  const conflictUpdatedAtRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (autosaveState.kind !== "conflict") {
      conflictUpdatedAtRef.current = null;
      return;
    }
    if (conflictUpdatedAtRef.current === null) {
      conflictUpdatedAtRef.current = newsletter.updatedAt;
      return;
    }
    if (newsletter.updatedAt === conflictUpdatedAtRef.current) return;
    if (!editor || !newsletter.content) return;

    const fresh = newsletter.content;
    editor.commands.setContent(newsletterToHtml(fresh));
    latestDraftRef.current = fresh;
    onDraftChangeRef.current?.(fresh);
    conflictUpdatedAtRef.current = newsletter.updatedAt;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveState.kind, newsletter.updatedAt, newsletter.content]);

  // A regeneration (review panel) materializes a NEW edition under a NEW
  // generationId — reload the editor when it lands so the freshest edition
  // replaces the screen. Guarded against the conflict path above.
  const loadedGenerationIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (loadedGenerationIdRef.current === null) {
      loadedGenerationIdRef.current = newsletter.generationId;
      return;
    }
    if (autosaveState.kind === "conflict") return;
    if (newsletter.generationId === loadedGenerationIdRef.current) return;
    if (!editor || !newsletter.content) return;

    const fresh = newsletter.content;
    editor.commands.setContent(newsletterToHtml(fresh));
    latestDraftRef.current = fresh;
    onDraftChangeRef.current?.(fresh);
    loadedGenerationIdRef.current = newsletter.generationId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveState.kind, newsletter.generationId, newsletter.content]);

  const saveStatus = React.useMemo(() => {
    switch (autosaveState.kind) {
      case "saving":
        return { label: "Saving...", icon: "saving" } as const;
      case "dirty":
        return { label: "Unsaved changes", icon: "idle" } as const;
      case "error":
        return { label: `Save failed — ${autosaveState.message}`, icon: "error" } as const;
      case "conflict":
        return { label: "Conflict — reloaded", icon: "error" } as const;
      case "saved":
        return {
          label: `Saved at ${new Date(autosaveState.at).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}`,
          icon: "ok" as const,
        };
      default:
        return { label: "All changes saved", icon: "ok" as const };
    }
  }, [autosaveState]);

  const wordCount = canonicalDraft.wordCount;
  const sectionCount = canonicalDraft.sections.length;

  // Source references across all blocks (provenance preserved in `sourceIds`).
  const sourceCount = React.useMemo(() => {
    let count = 0;
    for (const section of canonicalDraft.sections) {
      for (const block of section.blocks) {
        const ids = block.sourceIds ?? (block.sourceId ? [block.sourceId] : []);
        count += ids.length;
      }
    }
    return count;
  }, [canonicalDraft]);

  // Insert Source reference tag from collection sidebar.
  const handleInsertSource = (source: Source) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setSourceReference({ sourceIds: [source.id], count: 1 })
      .run();
  };

  /** Apply a canonical-draft mutation (metadata edits have no HTML projection). */
  const updateDraft = React.useCallback(
    (next: NewsletterDraft) => {
      latestDraftRef.current = next;
      onDraftChangeRef.current?.(next);
      markDirty();
    },
    [markDirty]
  );

  const handleMetaChange = (patch: Partial<Pick<NewsletterDraft, "subjectLine" | "previewText">>) => {
    updateDraft({ ...latestDraftRef.current, ...patch });
  };

  return (
    <EditorShell
      eyebrow="Newsletter Project"
      projectName={project.name}
      badge={newsletter.status === "ready" ? "Ready" : "In Progress"}
      headerActions={<ProjectStatusActions project={project} />}
      saveStatus={saveStatus}
      onSave={saveNow}
      saveLabel="Save"
      focusMode={focusMode}
      onFocusModeChange={onFocusModeChange}
      onPreviewToggle={onPreviewToggle}
      toolbar={<ArticleEditorToolbar editor={editor} />}
      leftPanel={
        <ArticleSources
          collection={collection}
          sources={sources}
          onInsertSource={handleInsertSource}
        />
      }
      center={
        <div className="max-w-2xl w-full flex-1 flex flex-col px-6 md:px-12 py-8">
          {/* Metadata line */}
          <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground border-b border-border/10 pb-4 mb-4 select-none flex-wrap">
            <span className="flex items-center gap-1.5">
              <AtSign className="h-3.5 w-3.5 text-muted-foreground/60" />
              {newsletter.subjectLine || canonicalDraft.subjectLine || "(No subject)"}
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-muted-foreground/60" />
              {sectionCount} Section{sectionCount === 1 ? "" : "s"}
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-muted-foreground/60" />
              {sourceCount} Sources
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground/60" />
              {wordCount} Words
            </span>
          </div>

          <EditorContent editor={editor} className="flex-1 w-full min-h-[50vh]" />
        </div>
      }
      tabs={[
        {
          id: "edition",
          label: "Edition",
          content: (
            <div className="p-4 space-y-5">
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Email Metadata
                </span>
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label htmlFor="newsletter-subject" className="text-[11px] font-semibold text-foreground">
                      Subject line
                    </label>
                    <Input
                      id="newsletter-subject"
                      value={canonicalDraft.subjectLine}
                      onChange={(e) => handleMetaChange({ subjectLine: e.target.value })}
                      placeholder="e.g. The creator brief you asked for"
                      className="h-9 text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="newsletter-preview" className="text-[11px] font-semibold text-foreground">
                      Preview text
                    </label>
                    <Textarea
                      id="newsletter-preview"
                      value={canonicalDraft.previewText}
                      onChange={(e) => handleMetaChange({ previewText: e.target.value })}
                      rows={3}
                      placeholder="Appears after the subject in the inbox"
                      className="text-xs bg-background/50 border-border/15 focus-visible:ring-primary/45"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border/15 bg-secondary/10 p-3 text-[11px] text-muted-foreground leading-relaxed">
                <span className="flex items-center gap-1.5 font-bold text-foreground mb-1">
                  <Mail className="h-3.5 w-3.5" /> Email blueprint
                </span>
                The subject and preview text are preserved on every autosave — they
                are never part of the body projection.
              </div>
            </div>
          ),
        },
        {
          id: "review",
          label: "Review",
          content: <NewsletterReviewPanel newsletter={newsletter} />,
        },
      ]}
    />
  );
}