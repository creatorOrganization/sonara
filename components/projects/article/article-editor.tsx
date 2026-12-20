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
import type { Article, ArticleDraft } from "@/types/articles";

import { ArticleEditorToolbar } from "./article-editor-toolbar";
import { ArticleSources } from "./article-sources";
import { ArticleOutline } from "./article-outline";
import { ArticleVersions } from "./article-versions";
import { ArticleExportMenu } from "./article-export-menu";
import { SourceReferenceExtension } from "./article-source-ref";
import { EditorShell } from "@/components/projects/editor-shell";
import { ProjectStatusActions } from "@/components/projects/project-status-actions";
import { useAuth } from "@/hooks/use-auth";

import { Button } from "@/components/ui/button";
import { draftToHtml, emptyDraft, htmlToDraft } from "@/lib/article/convert";
import { resolveCitations } from "@/lib/article/citations";
import { useArticleAutosave } from "@/hooks/use-article-autosave";
import { useArticleRegeneration } from "@/hooks/use-article-regeneration";
import { RefreshCw, FileText, Clock, Database, User } from "lucide-react";

export interface ArticleEditorProps {
  project: Project;
  collection?: Collection;
  sources: Source[];
  /** Current article row — the canonical draft lives here (autosave + conflict reload). */
  article: Article;
  /** The live draft held by the parent (updated on every edit). Used to re-seed
   *  the editor on remount so toggling preview never loses unsaved content. */
  draft?: ArticleDraft | null;
  /** Called on every edit with the latest canonical draft (drives preview). */
  onDraftChange?: (draft: ArticleDraft) => void;
  focusMode: boolean;
  onFocusModeChange: (focused: boolean) => void;
  onPreviewToggle: () => void;
}

export function ArticleEditor({
  project,
  collection,
  sources,
  article,
  draft,
  onDraftChange,
  focusMode,
  onFocusModeChange,
  onPreviewToggle,
}: ArticleEditorProps) {
  // Backend-owned regeneration: reuse stored plan + intent, poll the new
  // generation, then reload the editor from the freshly-materialized draft.
  const { state: regenState, article: regeneratedArticle, regenerate } =
    useArticleRegeneration(project.publicId);

  // Regeneration reuses the stored plan + intent, which exist only for articles
  // with generation provenance. Manual drafts have none — hide the action rather
  // than let it fail with a 404.
  const canRegenerate = article.generationId != null;

  // The article's byline is the account that owns it (the project creator).
  const { user: currentUser } = useAuth();
  const byline = currentUser?.name?.trim() || "Sonara Editor";

  // The canonical draft is the single source of truth; Tiptap edits an HTML
  // projection of it. `latestDraftRef` holds the most recent conversion so the
  // autosave controller always persists the freshest state. The parent's live
  // `draft` takes precedence over `article.content` so re-mounting the editor
  // (e.g. toggling preview) restores the freshest content, not a stale save.
  const canonicalDraft = React.useMemo(
    () => draft ?? article.content ?? emptyDraft(article.title ?? project.name),
    [draft, article.content, article.title, project.name]
  );
  const latestDraftRef = React.useRef<ArticleDraft>(canonicalDraft);
  const onDraftChangeRef = React.useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  const { state: autosaveState, markDirty, saveNow } = useArticleAutosave({
    projectId: project.publicId,
    article,
    getContent: () => latestDraftRef.current,
  });

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({ multicolor: false }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: "Write something brilliant...",
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      Subscript,
      Superscript,
      SourceReferenceExtension,
    ],
    content: draftToHtml(canonicalDraft),
    onUpdate: ({ editor }) => {
      const draft = htmlToDraft(editor.getHTML(), latestDraftRef.current);
      latestDraftRef.current = draft;
      onDraftChangeRef.current?.(draft);
      markDirty();
    },
    editorProps: {
      attributes: {
        class:
          "article-body focus:outline-none max-w-none py-6 select-text",
      },
    },
  });

  // 409 `ARTICLE_VERSION_CONFLICT` → the hook invalidated + refetched the
  // article; once a NEWER updatedAt lands, reload the editor from the freshest
  // canonical draft so work continues from a non-conflicting baseline. (Edits
  // never bump `documentVersion`, so updatedAt is the change signal.)
  const conflictUpdatedAtRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (autosaveState.kind !== "conflict") {
      conflictUpdatedAtRef.current = null;
      return;
    }
    if (conflictUpdatedAtRef.current === null) {
      conflictUpdatedAtRef.current = article.updatedAt;
      return;
    }
    if (article.updatedAt === conflictUpdatedAtRef.current) return;
    if (!editor || !article.content) return;

    const fresh = article.content;
    editor.commands.setContent(draftToHtml(fresh));
    latestDraftRef.current = fresh;
    onDraftChangeRef.current?.(fresh);
    conflictUpdatedAtRef.current = article.updatedAt;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveState.kind, article.updatedAt, article.content]);

  // Completed regeneration → the worker materialized a NEW draft (new
  // generationId / updatedAt). Reload the editor from it.
  const regenUpdatedAtRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (regenState.kind !== "done" || !regeneratedArticle) return;
    if (regenUpdatedAtRef.current === regeneratedArticle.updatedAt) return;
    if (!editor || !regeneratedArticle.content) return;

    const fresh = regeneratedArticle.content;
    editor.commands.setContent(draftToHtml(fresh));
    latestDraftRef.current = fresh;
    onDraftChangeRef.current?.(fresh);
    regenUpdatedAtRef.current = regeneratedArticle.updatedAt;
  }, [regenState.kind, regeneratedArticle, editor]);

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

  // Word count & Read-time calculations
  const wordCount = React.useMemo(() => {
    if (!editor) return 0;
    const text = editor.getText().trim();
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }, [editor?.getText()]);

  const readTime = React.useMemo(() => {
    return Math.max(1, Math.ceil(wordCount / 200));
  }, [wordCount]);

  // Source references count
  const sourceCount = React.useMemo(() => {
    if (!editor) return 0;
    let count = 0;
    editor.state.doc.descendants((node) => {
      if (node.type.name === "sourceReference") {
        count += Number(node.attrs.count || 1);
      }
    });
    return count;
  }, [editor?.state.doc]);

  // Citations resolve against the live draft so exports match what's on screen.
  const citations = React.useMemo(() => resolveCitations(canonicalDraft, sources), [canonicalDraft, sources]);

  // Heading items parsed dynamically from the document for the Outline Sidebar
  const headings = React.useMemo(() => {
    if (!editor) return [];
    const list: { text: string; level: number; pos: number }[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        list.push({
          text: node.textContent,
          level: node.attrs.level,
          pos,
        });
      }
    });
    return list;
  }, [editor?.state.doc]);

  const handleNavigateToHeading = (pos: number) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
  };

  /** Position where the section starting at `headingPos` ends (next heading or doc end). */
  const sectionEndPos = (doc: typeof editor.state.doc, headingPos: number): number => {
    let end = doc.content.size;
    doc.descendants((node, pos) => {
      if (node.type.name === "heading" && pos > headingPos) {
        end = pos;
        return false;
      }
    });
    return end;
  };

  const handleAddSection = () => {
    if (!editor) return;
    const schema = editor.state.schema;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const heading = schema.nodes.heading.create(
          { level: 2 },
          schema.text("New Section")
        );
        tr.insert(tr.doc.content.size, heading);
        return true;
      })
      .run();
  };

  const handleDeleteSection = (pos: number) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(pos);
        if (!node || node.type.name !== "heading" || node.attrs.level === 1) return false;
        const end = sectionEndPos(tr.doc, pos);
        if (end <= pos) return false;
        tr.delete(pos, end);
        return true;
      })
      .run();
  };

  const handleRenameSection = (pos: number, text: string) => {
    if (!editor) return;
    const schema = editor.state.schema;
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(pos);
        if (!node || node.type.name !== "heading") return false;
        const from = pos + 1;
        const to = pos + node.nodeSize - 1;
        if (from > to) return false;
        tr.replaceWith(from, to, schema.text(text));
        return true;
      })
      .run();
  };

  const handleMoveSection = (fromIndex: number, toIndex: number) => {
    if (!editor || fromIndex === toIndex) return;
    const sectionHeadings = headings.filter((h) => h.level >= 2);
    const from = sectionHeadings[fromIndex];
    const to = sectionHeadings[toIndex];
    if (!from || !to) return;

    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const fromPos = from.pos;
        const toPos = to.pos;
        const fromEnd = sectionEndPos(tr.doc, fromPos);
        if (fromEnd <= fromPos) return false;

        // arrayMove semantics: the dragged section lands at the target's slot.
        const moveDown = fromIndex < toIndex;
        const insertPos = moveDown ? sectionEndPos(tr.doc, toPos) : toPos;

        // No-op when the section is already in the target position.
        if (insertPos >= fromPos && insertPos <= fromEnd) return true;

        const slice = tr.doc.slice(fromPos, fromEnd);
        const fromLen = fromEnd - fromPos;
        tr.delete(fromPos, fromEnd);
        const newInsert = insertPos > fromPos ? insertPos - fromLen : insertPos;
        tr.insert(newInsert, slice.content);
        return true;
      })
      .run();
  };

  // Insert Source reference tag from collection sidebar
  const handleInsertSource = (source: Source) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setSourceReference({ sourceIds: [source.id], count: 1 })
      .run();
  };

  // Load a historical version's draft into the editor (View / Save as Current).
  const loadVersionDraft = (draft: ArticleDraft) => {
    if (!editor) return;
    editor.commands.setContent(draftToHtml(draft));
    latestDraftRef.current = draft;
    onDraftChangeRef.current?.(draft);
    markDirty();
  };

  const handleViewVersion = (draft: ArticleDraft) => {
    loadVersionDraft(draft);
    return;
  };

  const handleSaveVersionAsCurrent = (draft: ArticleDraft) => {
    loadVersionDraft(draft);
    // Persist immediately so the restored draft becomes the current row.
    saveNow();
  };

  return (
    <>
      <EditorShell
        eyebrow="Article Project"
        projectName={project.name}
        badge="In Progress"
        headerActions={
          <div className="flex items-center gap-2">
            <ProjectStatusActions project={project} />
            <ArticleExportMenu
              draft={canonicalDraft}
              citations={citations}
              author={byline}
              projectName={project.name}
            />
            {canRegenerate &&
              (regenState.kind === "running" || regenState.kind === "done" ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="h-9 font-semibold text-xs border-border/40 text-foreground rounded-lg gap-1.5 cursor-pointer shrink-0"
                  title="Regenerating from stored plan + intent"
                >
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Regenerating…
                </Button>
              ) : (
                <Button
                  onClick={() => regenerate()}
                  size="sm"
                  variant="outline"
                  className="h-9 font-semibold text-xs border-border/40 text-foreground hover:bg-secondary/40 rounded-lg gap-1.5 cursor-pointer shrink-0"
                  title="Regenerate from stored plan + intent"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>
              ))}
          </div>
        }
        saveStatus={{
          label: regenState.kind === "failed" ? `Regenerate failed — ${regenState.message}` : saveStatus.label,
          icon: regenState.kind === "failed" ? "error" : saveStatus.icon,
        }}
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
            <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground border-b border-border/10 pb-4 mb-4 select-none">
              <span className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-muted-foreground/60" />
                By {byline}
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-muted-foreground/60" />
                {wordCount} Words
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground/60" />
                {readTime} min read
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-muted-foreground/60" />
                {sourceCount} Sources
              </span>
            </div>

            <EditorContent editor={editor} className="flex-1 w-full min-h-[50vh]" />
          </div>
        }
        tabs={[
          {
            id: "overview",
            label: "Overview",
            content: (
              <ArticleOutline
                headings={headings}
                onNavigate={handleNavigateToHeading}
                onAddSection={handleAddSection}
                onDeleteSection={handleDeleteSection}
                onRenameSection={handleRenameSection}
                onMoveSection={handleMoveSection}
              />
            ),
          },
          {
            id: "versions",
            label: "Versions",
            content: (
              <ArticleVersions
                projectId={project.publicId}
                currentDocumentVersion={article.documentVersion}
                currentWordCount={wordCount}
                currentUpdatedAt={article.updatedAt}
                onViewVersion={handleViewVersion}
                onSaveAsCurrent={handleSaveVersionAsCurrent}
                onRegenerate={canRegenerate ? () => regenerate() : undefined}
                regenerating={regenState.kind === "running"}
              />
            ),
          },
        ]}
      />
    </>
  );
}
