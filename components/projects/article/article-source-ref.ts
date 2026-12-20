import { Node, mergeAttributes } from "@tiptap/core";

export interface SourceReferenceOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    sourceReference: {
      /**
       * Insert a source reference badge
       */
      setSourceReference: (attributes: { sourceIds: string[]; count: number }) => ReturnType;
    };
  }
}

export const SourceReferenceExtension = Node.create<SourceReferenceOptions>({
  name: "sourceReference",

  group: "inline",

  inline: true,

  selectable: true,

  atom: true,

  addOptions() {
    return {
      HTMLAttributes: {
        "data-type": "source-reference",
        class: "inline-flex items-center mx-1 px-1.5 py-0.5 text-[10px] font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded cursor-pointer select-none hover:scale-105 transition-transform",
      },
    };
  },

  addAttributes() {
    return {
      sourceIds: {
        default: [],
        parseHTML: (element) => {
          const attr = element.getAttribute("data-source-ids");
          return attr ? attr.split(",") : [];
        },
        renderHTML: (attributes) => {
          return {
            "data-source-ids": attributes.sourceIds ? attributes.sourceIds.join(",") : "",
          };
        },
      },
      count: {
        default: 1,
        parseHTML: (element) => {
          const attr = element.getAttribute("data-count");
          return attr ? parseInt(attr, 10) : 1;
        },
        renderHTML: (attributes) => {
          return {
            "data-count": attributes.count || 1,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-type="source-reference"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const count = HTMLAttributes["data-count"] || 1;
    const label = `${count} source${count === 1 ? "" : "s"}`;
    return [
      "span",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      `[ ${label} ]`,
    ];
  },

  addCommands() {
    return {
      setSourceReference:
        (attributes) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: attributes,
          });
        },
    };
  },
});
