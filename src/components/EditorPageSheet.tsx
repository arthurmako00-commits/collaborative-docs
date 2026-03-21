import { Editor, EditorContent } from '@tiptap/react';

export interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface EditorPageSheetProps {
  index: number;
  isActive: boolean;
  pageWidth: number;
  pageHeight: number;
  margins: PageMargins;
  contentOffset: number;
  previewHtml: string;
  editor: Editor | null;
  onActivate: (index: number) => void;
  activeViewportRef?: React.RefObject<HTMLDivElement | null>;
}

export default function EditorPageSheet({
  index,
  isActive,
  pageWidth,
  pageHeight,
  margins,
  contentOffset,
  previewHtml,
  editor,
  onActivate,
  activeViewportRef,
}: EditorPageSheetProps) {
  return (
    <div
      data-page-index={index}
      onClick={() => onActivate(index)}
      className={`relative rounded-sm transition-shadow duration-200 ${
        isActive
          ? 'ring-2 ring-primary/30 shadow-[0_2px_8px_hsl(var(--doc-shadow)/0.4),0_8px_24px_hsl(var(--doc-shadow)/0.2)]'
          : 'shadow-[0_1px_3px_hsl(var(--doc-shadow)/0.25),0_4px_12px_hsl(var(--doc-shadow)/0.1)]'
      }`}
      style={{
        width: pageWidth,
        height: pageHeight,
        background: 'hsl(var(--card))',
        overflow: 'hidden',
      }}
    >
      <div className="absolute bottom-3 right-3 text-[9px] text-muted-foreground/40 font-medium pointer-events-none select-none z-10 tabular-nums">
        {index + 1}
      </div>

      <div
        style={{
          paddingTop: margins.top,
          paddingBottom: margins.bottom,
          paddingLeft: margins.left,
          paddingRight: margins.right,
          height: pageHeight,
          overflow: 'hidden',
        }}
      >
        <div ref={isActive ? activeViewportRef : undefined} className="relative h-full overflow-hidden">
          {isActive ? (
            <div style={{ transform: `translateY(-${contentOffset}px)` }}>
              <EditorContent editor={editor} className="tiptap" />
            </div>
          ) : (
            <div
              className="tiptap pointer-events-none select-none"
              style={{ transform: `translateY(-${contentOffset}px)` }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
              aria-hidden
            />
          )}
        </div>
      </div>
    </div>
  );
}