import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import CharacterCount from '@tiptap/extension-character-count';
import { ArrowLeft, Check, ChevronUp, ChevronDown, FileText } from 'lucide-react';
import EditorToolbar from '@/components/EditorToolbar';
import EditorRuler from '@/components/EditorRuler';
import EditorPageSheet, { PageMargins } from '@/components/EditorPageSheet';
import { getDocument, updateDocument } from '@/lib/documents';

const PAGE_WIDTH = 816;
const PAGE_HEIGHT = 1056;
const PAGE_GAP = 32;
const DEFAULT_MARGIN = { top: 72, bottom: 72, left: 64, right: 64 };
const MIN_MARGIN = 10;
const MIN_CONTENT_WIDTH = 220;
const MIN_CONTENT_HEIGHT = 220;

const getUsableHeight = (margins: PageMargins) =>
  Math.max(MIN_CONTENT_HEIGHT, PAGE_HEIGHT - margins.top - margins.bottom);

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const doc = useMemo(() => (id ? getDocument(id) : null), [id]);
  const [title, setTitle] = useState(doc?.title || '');
  const [saved, setSaved] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const [previewHtml, setPreviewHtml] = useState(doc?.content || '');

  const [pageCount, setPageCount] = useState(1);
  const [activePage, setActivePage] = useState(0);
  const [pageMargins, setPageMargins] = useState<PageMargins[]>([{ ...DEFAULT_MARGIN }]);
  const [ribbonOpen, setRibbonOpen] = useState(true);

  const pagesContainerRef = useRef<HTMLDivElement>(null);
  const activePageViewportRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Commencez à écrire…' }),
      Highlight.configure({ multicolor: true }),
      Color,
      TextStyle,
      FontFamily,
      Link.configure({ openOnClick: false }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell.configure({ HTMLAttributes: { style: 'min-height: 40px; position: relative;' } }),
      TableHeader.configure({ HTMLAttributes: { style: 'min-height: 40px; position: relative;' } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      CharacterCount,
    ],
    content: doc?.content || '',
    onUpdate: ({ editor: ed }) => {
      setSaved(false);
      setPreviewHtml(ed.getHTML());
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        if (id) {
          const words = ed.storage.characterCount.words();
          updateDocument(id, { content: ed.getHTML(), wordCount: words });
          setSaved(true);
        }
      }, 500);
    },
  });

  useEffect(() => {
    setTitle(doc?.title || '');
    setPreviewHtml(doc?.content || '');
  }, [doc]);

  useEffect(() => {
    return () => clearTimeout(saveTimer.current);
  }, []);

  // Ensure margins array covers all pages
  const ensureMargins = useCallback((count: number) => {
    setPageMargins(prev => {
      if (prev.length >= count) return prev;
      const next = [...prev];
      while (next.length < count) next.push({ ...DEFAULT_MARGIN });
      return next;
    });
  }, []);

  const usableHeights = useMemo(
    () => Array.from({ length: pageCount }, (_, i) => getUsableHeight(pageMargins[i] || DEFAULT_MARGIN)),
    [pageCount, pageMargins],
  );

  const pageOffsets = useMemo(() => {
    const offsets: number[] = [];
    let running = 0;
    for (let i = 0; i < pageCount; i += 1) {
      offsets.push(running);
      running += usableHeights[i] || getUsableHeight(DEFAULT_MARGIN);
    }
    return offsets;
  }, [pageCount, usableHeights]);

  const resolvePageCount = useCallback(
    (contentHeight: number) => {
      let capacity = 0;
      let count = 0;
      const requiredHeight = Math.max(1, contentHeight);

      while (capacity < requiredHeight && count < 200) {
        const margins = pageMargins[count] || DEFAULT_MARGIN;
        capacity += getUsableHeight(margins);
        count += 1;
      }

      return Math.max(1, count);
    },
    [pageMargins],
  );

  const measurePagination = useCallback(() => {
    if (!editor) return;
    const contentHeight = Math.max(editor.view.dom.scrollHeight, getUsableHeight(pageMargins[0] || DEFAULT_MARGIN));
    const count = resolvePageCount(contentHeight);
    setPageCount(prev => (prev === count ? prev : count));
    ensureMargins(count);
    setActivePage(prev => Math.min(prev, count - 1));
  }, [editor, pageMargins, resolvePageCount, ensureMargins]);

  useEffect(() => {
    if (!editor) return;
    measurePagination();

    const ro = new ResizeObserver(measurePagination);
    ro.observe(editor.view.dom);
    editor.on('update', measurePagination);
    window.addEventListener('resize', measurePagination);

    return () => {
      ro.disconnect();
      editor.off('update', measurePagination);
      window.removeEventListener('resize', measurePagination);
    };
  }, [editor, measurePagination]);

  // Track active page from cursor
  useEffect(() => {
    if (!editor) return;
    const handleSel = () => {
      try {
        const coords = editor.view.coordsAtPos(editor.view.state.selection.from);
        const viewport = activePageViewportRef.current;
        if (!viewport) return;

        const rect = viewport.getBoundingClientRect();
        const localY = coords.top - rect.top;
        const logicalY = Math.max(0, (pageOffsets[activePage] || 0) + localY);

        let nextPage = pageCount - 1;
        for (let i = 0; i < pageCount; i += 1) {
          const start = pageOffsets[i] || 0;
          const end = start + (usableHeights[i] || getUsableHeight(DEFAULT_MARGIN));
          if (logicalY >= start && logicalY < end) {
            nextPage = i;
            break;
          }
        }

        setActivePage(prev => (prev === nextPage ? prev : nextPage));
      } catch {
        // coords might fail if editor not focused
      }
    };
    editor.on('selectionUpdate', handleSel);
    return () => { editor.off('selectionUpdate', handleSel); };
  }, [editor, activePage, pageCount, pageOffsets, usableHeights]);

  useEffect(() => {
    const container = pagesContainerRef.current;
    if (!container) return;
    const page = container.querySelector<HTMLElement>(`[data-page-index="${activePage}"]`);
    page?.scrollIntoView({ block: 'nearest' });
  }, [activePage]);

  // Row resize handles for tables
  useEffect(() => {
    if (!editor) return;
    let rafId: number;
    const addHandlesToCell = (el: HTMLElement) => {
      if (el.dataset.hasRowHandle === '1') return;
      el.dataset.hasRowHandle = '1';
      el.style.position = 'relative';
      const handle = document.createElement('div');
      handle.className = 'row-resize-handle';
      handle.contentEditable = 'false';
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const startY = e.clientY;
        const startH = el.offsetHeight;
        const row = el.parentElement;
        const cells = row ? (Array.from(row.children) as HTMLElement[]) : [el];
        const onMove = (ev: MouseEvent) => {
          const h = Math.max(40, startH + (ev.clientY - startY));
          cells.forEach(c => { c.style.height = h + 'px'; });
        };
        const onUp = () => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
      el.appendChild(handle);
    };
    const scan = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        editor.view?.dom?.querySelectorAll('td, th').forEach(c => addHandlesToCell(c as HTMLElement));
      });
    };
    const observer = new MutationObserver(scan);
    const dom = editor.view?.dom;
    if (dom) observer.observe(dom, { childList: true, subtree: true });
    editor.on('update', scan);
    setTimeout(scan, 300);
    return () => { cancelAnimationFrame(rafId); observer.disconnect(); editor.off('update', scan); };
  }, [editor]);

  const saveTitle = useCallback(() => {
    if (id && title.trim()) updateDocument(id, { title: title.trim() });
  }, [id, title]);

  useEffect(() => {
    if (!doc) navigate('/', { replace: true });
  }, [doc, navigate]);

  if (!doc) return null;

  const wordCount = editor?.storage.characterCount?.words() ?? 0;
  const charCount = editor?.storage.characterCount?.characters() ?? 0;
  const activeMargins = pageMargins[activePage] || DEFAULT_MARGIN;

  const updateActiveMargins = (updater: (current: PageMargins) => PageMargins) => {
    setPageMargins(prev => {
      const next = [...prev];
      const current = next[activePage] || { ...DEFAULT_MARGIN };
      next[activePage] = updater(current);
      return next;
    });
  };

  const handleMarginLeftChange = (px: number) => {
    updateActiveMargins(current => {
      const max = PAGE_WIDTH - current.right - MIN_CONTENT_WIDTH;
      return { ...current, left: Math.max(MIN_MARGIN, Math.min(max, px)) };
    });
  };

  const handleMarginRightChange = (px: number) => {
    updateActiveMargins(current => {
      const max = PAGE_WIDTH - current.left - MIN_CONTENT_WIDTH;
      return { ...current, right: Math.max(MIN_MARGIN, Math.min(max, px)) };
    });
  };

  const handleMarginTopChange = (px: number) => {
    updateActiveMargins(current => {
      const max = PAGE_HEIGHT - current.bottom - MIN_CONTENT_HEIGHT;
      return { ...current, top: Math.max(MIN_MARGIN, Math.min(max, px)) };
    });
  };

  const handleMarginBottomChange = (px: number) => {
    updateActiveMargins(current => {
      const max = PAGE_HEIGHT - current.top - MIN_CONTENT_HEIGHT;
      return { ...current, bottom: Math.max(MIN_MARGIN, Math.min(max, px)) };
    });
  };

  const handleActivatePage = (index: number) => {
    setActivePage(index);
    requestAnimationFrame(() => {
      editor?.commands.focus();
    });
  };

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-border/60 bg-card sticky top-0 z-20">
        <div className="flex items-center gap-3 px-4 py-2">
          <button
            onClick={() => navigate('/')}
            className="p-1.5 rounded-md hover:bg-muted transition-colors active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
            <FileText className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <input
            value={title}
            onChange={e => { setTitle(e.target.value); setSaved(false); }}
            onBlur={saveTitle}
            onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
            className="text-base font-medium bg-transparent border-none outline-none flex-1 min-w-0"
            placeholder="Titre du document"
          />
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {saved ? (
                <><Check className="w-3.5 h-3.5 text-primary" /> Enregistré</>
            ) : (
              <span className="animate-pulse">Enregistrement…</span>
            )}
          </div>
        </div>
        <div className="relative">
          {ribbonOpen && <EditorToolbar editor={editor} />}
          <button
            onClick={() => setRibbonOpen(p => !p)}
            className="absolute -bottom-3 right-3 z-30 w-6 h-6 rounded-full bg-card border border-border shadow-sm flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
            title={ribbonOpen ? 'Réduire le ruban' : 'Afficher le ruban'}
          >
            {ribbonOpen ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
          </button>
        </div>
      </header>

      {/* Horizontal ruler — linked to active page */}
      <div data-print-hide className="sticky top-[89px] z-10 bg-muted/30 flex justify-center w-full border-b border-border/30">
        <div style={{ width: PAGE_WIDTH }}>
          <EditorRuler
            orientation="horizontal"
            length={PAGE_WIDTH}
            marginLeft={activeMargins.left}
            marginRight={activeMargins.right}
            onMarginLeftChange={handleMarginLeftChange}
            onMarginRightChange={handleMarginRightChange}
          />
          <div className="flex items-center justify-center pb-1">
            <span className="text-[10px] text-muted-foreground font-medium tabular-nums">
              Page {activePage + 1} / {pageCount}
            </span>
          </div>
        </div>
      </div>

      {/* Pages area */}
      <div ref={pagesContainerRef} className="flex-1 overflow-auto">
        <div className="flex justify-center py-8 px-4">
          <div className="flex items-start">
            {/* Vertical ruler */}
            <div data-print-hide className="shrink-0 mr-1 sticky top-8">
              <EditorRuler
                orientation="vertical"
                length={PAGE_HEIGHT}
                marginTop={activeMargins.top}
                marginBottom={activeMargins.bottom}
                onMarginTopChange={handleMarginTopChange}
                onMarginBottomChange={handleMarginBottomChange}
              />
            </div>

            {/* Pages stack */}
            <div data-print-area className="flex flex-col" style={{ gap: PAGE_GAP }}>
              {Array.from({ length: pageCount }, (_, i) => {
                const margins = pageMargins[i] || DEFAULT_MARGIN;
                const contentOffset = pageOffsets[i] || 0;

                return (
                  <EditorPageSheet
                    key={i}
                    index={i}
                    isActive={i === activePage}
                    pageWidth={PAGE_WIDTH}
                    pageHeight={PAGE_HEIGHT}
                    margins={margins}
                    contentOffset={contentOffset}
                    previewHtml={previewHtml}
                    editor={editor}
                    onActivate={handleActivatePage}
                    activeViewportRef={i === activePage ? activePageViewportRef : undefined}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <footer className="border-t border-border/60 bg-card px-6 py-1.5 flex items-center justify-between text-xs text-muted-foreground">
        <span>{wordCount} mots · {charCount} caractères</span>
        <span>Page {activePage + 1} / {pageCount}</span>
      </footer>
    </div>
  );
}
