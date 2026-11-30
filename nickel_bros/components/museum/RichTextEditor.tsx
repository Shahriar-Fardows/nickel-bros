"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { TableKit } from "@tiptap/extension-table";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code,
  Italic,
  Link2,
  List,
  ListOrdered,
  MoreHorizontal,
  Quote,
  Smile,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Type,
  Underline as UnderlineIcon,
} from "lucide-react";

interface RichTextEditorProps {
  /** HTML string. Only read on mount and when changed from outside. */
  value: string;
  onChange: (html: string) => void;
}

const BLOCKS = [
  { label: "Paragraph", level: 0 },
  { label: "Heading 1", level: 1 },
  { label: "Heading 2", level: 2 },
  { label: "Heading 3", level: 3 },
] as const;

const ALIGNMENTS = [
  { label: "Left", value: "left", Icon: AlignLeft },
  { label: "Center", value: "center", Icon: AlignCenter },
  { label: "Right", value: "right", Icon: AlignRight },
  { label: "Justify", value: "justify", Icon: AlignJustify },
] as const;

const TEXT_COLORS = [
  "#0F172A",
  "#475569",
  "#B91C1C",
  "#C2410C",
  "#FCA311",
  "#15803D",
  "#1D4ED8",
  "#7E22CE",
];

const EMOJIS = ["🙂", "🎉", "🏠", "🚚", "⚓", "🛠️", "📍", "✅"];

/** Toolbar control. `active` renders the pressed state. */
function TB({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick?: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 cursor-pointer ${
        active
          ? "bg-slate-900 text-white"
          : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-slate-200" />;
}

/** Dropdown that closes on outside click and Escape. */
function Menu({
  open,
  onClose,
  children,
  align = "left",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      className={`absolute top-full z-40 mt-1 min-w-[168px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100 ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      {children}
    </div>
  );
}

function MenuItem({
  onClick,
  active,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
        active ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Tiptap editor behind the toolbar drawn in the Move Museum designs.
 * Tiptap is the editor named in the stack map (11 §109); StarterKit already
 * carries bold/italic/underline/link/lists, so only alignment, colour and
 * tables are added on top.
 */
export default function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [blockOpen, setBlockOpen] = useState(false);
  const [alignOpen, setAlignOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const editor = useEditor({
    // Rendered on the client only; without this Next warns about SSR mismatch.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, HTMLAttributes: { class: "text-blue-600 underline" } },
      }),
      TextStyleKit,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit.configure({ table: { resizable: true } }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "tiptap min-h-[180px] w-full px-4 py-3 text-sm leading-relaxed text-slate-800 focus:outline-none",
        "aria-label": "Content",
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });

  // Accept content replaced from outside (e.g. loading a different project).
  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previous ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="h-11 border-b border-slate-200 bg-[#f8fafc]" />
        <div className="min-h-[180px] bg-white" />
      </div>
    );
  }

  const activeBlock =
    BLOCKS.find((b) => b.level > 0 && editor.isActive("heading", { level: b.level }))
      ?.label ?? "Paragraph";

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-[#f8fafc] px-2 py-1.5">
        <TB label="AI assist" onClick={() => editor.chain().focus().run()}>
          <Sparkles className="h-4 w-4" />
        </TB>

        <Divider />

        {/* Block type */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setBlockOpen((v) => !v)}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200/70"
          >
            <span>{activeBlock}</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          </button>
          <Menu open={blockOpen} onClose={() => setBlockOpen(false)}>
            {BLOCKS.map((block) => (
              <MenuItem
                key={block.label}
                active={activeBlock === block.label}
                onClick={() => {
                  if (block.level === 0) {
                    editor.chain().focus().setParagraph().run();
                  } else {
                    editor
                      .chain()
                      .focus()
                      .toggleHeading({ level: block.level as 1 | 2 | 3 })
                      .run();
                  }
                  setBlockOpen(false);
                }}
              >
                {block.label}
              </MenuItem>
            ))}
          </Menu>
        </div>

        <Divider />

        <TB
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </TB>
        <TB
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </TB>
        <TB
          label="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-4 w-4" />
        </TB>

        {/* Text colour */}
        <div className="relative">
          <button
            type="button"
            title="Text colour"
            onClick={() => setColorOpen((v) => !v)}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-slate-600 transition-colors hover:bg-slate-200/70"
          >
            <Type className="h-4 w-4" />
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
          <Menu open={colorOpen} onClose={() => setColorOpen(false)}>
            <div className="grid grid-cols-4 gap-1.5 p-1">
              {TEXT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Text colour ${color}`}
                  onClick={() => {
                    editor.chain().focus().setColor(color).run();
                    setColorOpen(false);
                  }}
                  className="h-6 w-6 cursor-pointer rounded-full border border-slate-200 transition hover:scale-110"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <MenuItem
              onClick={() => {
                editor.chain().focus().unsetColor().run();
                setColorOpen(false);
              }}
            >
              Reset colour
            </MenuItem>
          </Menu>
        </div>

        <Divider />

        {/* Alignment */}
        <div className="relative">
          <button
            type="button"
            title="Alignment"
            onClick={() => setAlignOpen((v) => !v)}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-slate-600 transition-colors hover:bg-slate-200/70"
          >
            <AlignLeft className="h-4 w-4" />
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
          <Menu open={alignOpen} onClose={() => setAlignOpen(false)}>
            {ALIGNMENTS.map(({ label, value: v, Icon }) => (
              <MenuItem
                key={v}
                active={editor.isActive({ textAlign: v })}
                onClick={() => {
                  editor.chain().focus().setTextAlign(v).run();
                  setAlignOpen(false);
                }}
              >
                <Icon className="h-4 w-4 text-slate-500" />
                {label}
              </MenuItem>
            ))}
          </Menu>
        </div>

        <Divider />

        <TB label="Insert link" active={editor.isActive("link")} onClick={setLink}>
          <Link2 className="h-4 w-4" />
        </TB>

        {/* Emoji */}
        <div className="relative">
          <button
            type="button"
            title="Emoji"
            onClick={() => setEmojiOpen((v) => !v)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-200/70"
          >
            <Smile className="h-4 w-4" />
          </button>
          <Menu open={emojiOpen} onClose={() => setEmojiOpen(false)}>
            <div className="grid grid-cols-4 gap-1 p-1">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().insertContent(emoji).run();
                    setEmojiOpen(false);
                  }}
                  className="h-8 w-8 cursor-pointer rounded-lg text-lg transition-colors hover:bg-slate-100"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </Menu>
        </div>

        <TB
          label="Blockquote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </TB>

        {/* Table */}
        <div className="relative">
          <button
            type="button"
            title="Table"
            onClick={() => setTableOpen((v) => !v)}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-slate-600 transition-colors hover:bg-slate-200/70"
          >
            <TableIcon className="h-4 w-4" />
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
          <Menu open={tableOpen} onClose={() => setTableOpen(false)}>
            <MenuItem
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run();
                setTableOpen(false);
              }}
            >
              Insert 3 × 3 table
            </MenuItem>
            <MenuItem
              onClick={() => {
                editor.chain().focus().addRowAfter().run();
                setTableOpen(false);
              }}
            >
              Add row
            </MenuItem>
            <MenuItem
              onClick={() => {
                editor.chain().focus().addColumnAfter().run();
                setTableOpen(false);
              }}
            >
              Add column
            </MenuItem>
            <MenuItem
              onClick={() => {
                editor.chain().focus().deleteTable().run();
                setTableOpen(false);
              }}
            >
              Delete table
            </MenuItem>
          </Menu>
        </div>

        <Divider />

        {/* Overflow */}
        <div className="relative">
          <button
            type="button"
            title="More options"
            onClick={() => setMoreOpen((v) => !v)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-200/70"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <Menu open={moreOpen} onClose={() => setMoreOpen(false)} align="right">
            <MenuItem
              active={editor.isActive("bulletList")}
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
                setMoreOpen(false);
              }}
            >
              <List className="h-4 w-4 text-slate-500" />
              Bullet list
            </MenuItem>
            <MenuItem
              active={editor.isActive("orderedList")}
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
                setMoreOpen(false);
              }}
            >
              <ListOrdered className="h-4 w-4 text-slate-500" />
              Numbered list
            </MenuItem>
            <MenuItem
              active={editor.isActive("strike")}
              onClick={() => {
                editor.chain().focus().toggleStrike().run();
                setMoreOpen(false);
              }}
            >
              <Strikethrough className="h-4 w-4 text-slate-500" />
              Strikethrough
            </MenuItem>
            <MenuItem
              active={editor.isActive("codeBlock")}
              onClick={() => {
                editor.chain().focus().toggleCodeBlock().run();
                setMoreOpen(false);
              }}
            >
              <Code className="h-4 w-4 text-slate-500" />
              Code block
            </MenuItem>
            <MenuItem
              onClick={() => {
                editor.chain().focus().setHorizontalRule().run();
                setMoreOpen(false);
              }}
            >
              Divider
            </MenuItem>
          </Menu>
        </div>

        <Divider />

        <TB
          label="View source"
          active={showSource}
          onClick={() => setShowSource((v) => !v)}
        >
          <Code className="h-4 w-4" />
        </TB>
      </div>

      {/* Editor / source */}
      {showSource ? (
        <textarea
          aria-label="Content source"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="min-h-[180px] w-full resize-y bg-white px-4 py-3 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
