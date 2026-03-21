import { useEffect, useRef, useState, useCallback } from 'react';
import { Editor, EditorContent } from '@tiptap/react';
import EditorRuler from './EditorRuler';

const PAGE_WIDTH = 816;
const PAGE_HEIGHT = 1056;
const DEFAULT_MARGIN = { top: 72, bottom: 72, left: 64, right: 64 };

export interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface PageViewProps {
  editor: Editor | null;
}

export default function PageView({ editor }: PageViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorWrapRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(1);
  const [activePage, setActivePage] = useState(0);
  const [pageMargins, setPageMargins] = useState<PageMargins[]>([
    { ...DEFAULT_MARGIN },
  ]);

  // Ensure we always have margins for all pages
  const ensureMargins = useCallback((count: number) => {
    setPageMargins(prev => {
      if (prev.length >= count) return prev;
      const next = [...prev];
      while (next.length < count) {
        next.push({ ...DEFAULT_MARGIN });
      }
      return next;
    });
  }, []);

  // Calculate number of pages based on content height
  useEffect(() => {
    if (!editorWrapRef.current) return;

    const measure = () => {
      const el = editorWrapRef.current;
      if (!el) return;
      const contentHeight = el.scrollHeight;
      const usableHeight = PAGE_HEIGHT - DEFAULT_MARGIN.top - DEFAULT_MARGIN.bottom;
      const count = Math.max(1, Math.ceil(contentHeight / usableHeight));
      setPageCount(count);
      ensureMargins(count);
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(editorWrapRef.current);

    // Also measure on editor updates
    if (editor) {
      editor.on('update', measure);
      return () => {
        ro.disconnect();
        editor.off('update', measure);
      };
    }

    return () => ro.disconnect();
  }, [editor, ensureMargins]);

  // Track active page from cursor position
  useEffect(() => {
    if (!editor) return;

    const handleSelectionUpdate = () => {
      const { view } = editor;
      if (!view) return;
      const coords = view.coordsAtPos(view.state.selection.from);
      const container = containerRef.current;
      if (!container || !coords) return;

      const containerRect = container.getBoundingClientRect();
      const relativeY = coords.top - containerRect.top + container.scrollTop;

      // Each page takes PAGE_HEIGHT + gap (32px)
      const pageWithGap = PAGE_HEIGHT + 32;
      const page = Math.floor(relativeY / pageWithGap);
      setActivePage(Math.max(0, Math.min(page, pageCount - 1)));
    };

    editor.on('selectionUpdate', handleSelectionUpdate);
    return () => { editor.off('selectionUpdate', handleSelectionUpdate); };
  }, [editor, pageCount]);

  // Handle click on page to set active
  const handlePageClick = useCallback((pageIndex: number) => {
    setActivePage(pageIndex);
  }, []);

  const activeMargins = pageMargins[activePage] || DEFAULT_MARGIN;

  const handleMarginLeftChange = useCallback((px: number) => {
    setPageMargins(prev => {
      const next = [...prev];
      next[activePage] = { ...next[activePage], left: px };
      return next;
    });
  }, [activePage]);

  const handleMarginRightChange = useCallback((px: number) => {
    setPageMargins(prev => {
      const next = [...prev];
      next[activePage] = { ...next[activePage], right: px };
      return next;
    });
  }, [activePage]);

  // Build CSS for page clip regions
  const usableHeight = PAGE_HEIGHT - DEFAULT_MARGIN.top - DEFAULT_MARGIN.bottom;

  return (
    <div className="flex flex-col items-center">
      {/* Horizontal ruler — linked to active page */}
      <div className="sticky top-[89px] z-10 bg-background flex justify-center w-full">
        <div style={{ width: PAGE_WIDTH }}>
          <EditorRuler
            orientation="horizontal"
            length={PAGE_WIDTH}
            marginLeft={activeMargins.left}
            marginRight={activeMargins.right}
            onMarginLeftChange={handleMarginLeftChange}
            onMarginRightChange={handleMarginRightChange}
          />
          {/* Active page indicator */}
          <div className="flex items-center justify-center py-1">
            <span className="text-[10px] text-muted-foreground font-medium">
              Page {activePage + 1} / {pageCount}
            </span>
          </div>
        </div>
      </div>

      {/* Pages container */}
      <div ref={containerRef} className="flex flex-col items-center gap-8 py-6 px-4">
        <div className="flex items-start">
          {/* Vertical ruler for active page */}
          <div className="shrink-0 mr-1 sticky top-[130px]">
            <EditorRuler orientation="vertical" length={PAGE_HEIGHT} />
          </div>

          {/* Pages */}
          <div className="flex flex-col gap-8">
            {Array.from({ length: pageCount }, (_, i) => {
              const margins = pageMargins[i] || DEFAULT_MARGIN;
              const isActive = i === activePage;
              const clipTop = i * usableHeight;

              return (
                <div
                  key={i}
                  onClick={() => handlePageClick(i)}
                  className={`relative bg-card rounded-sm cursor-text transition-shadow duration-200 ${
                    isActive
                      ? 'shadow-[0_2px_8px_hsl(var(--doc-shadow)/0.4),0_8px_24px_hsl(var(--doc-shadow)/0.2)] ring-1 ring-primary/20'
                      : 'shadow-[0_1px_3px_hsl(var(--doc-shadow)/0.3),0_4px_12px_hsl(var(--doc-shadow)/0.15)]'
                  }`}
                  style={{
                    width: PAGE_WIDTH,
                    height: PAGE_HEIGHT,
                    overflow: 'hidden',
                  }}
                >
                  {/* Page number label */}
                  <div className="absolute top-2 right-3 text-[9px] text-muted-foreground/50 font-medium pointer-events-none select-none z-10">
                    {i + 1}
                  </div>

                  {/* Content viewport — clips and offsets the single editor */}
                  <div
                    style={{
                      paddingTop: margins.top,
                      paddingBottom: margins.bottom,
                      paddingLeft: margins.left,
                      paddingRight: margins.right,
                      height: PAGE_HEIGHT,
                      overflow: 'hidden',
                    }}
                  >
                    {i === 0 ? (
                      <div ref={editorWrapRef}>
                        <EditorContent editor={editor} className="tiptap" />
                      </div>
                    ) : (
                      <div
                        style={{
                          marginTop: -(clipTop),
                          pointerEvents: 'none',
                          opacity: 0.6,
                        }}
                      >
                        {/* Visual continuation — shows content offset for this page */}
                        <div style={{ height: clipTop + usableHeight }} className="overflow-hidden">
                          <div style={{ marginTop: -clipTop }}>
                            {editor && (
                              <div
                                className="tiptap"
                                dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
