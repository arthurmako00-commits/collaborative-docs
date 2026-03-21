import { useEffect, useRef, useState, useCallback } from 'react';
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
import { ArrowLeft, Check, FileText } from 'lucide-react';
import EditorToolbar from '@/components/EditorToolbar';
import EditorRuler from '@/components/EditorRuler';
import { getDocument, updateDocument } from '@/lib/documents';

const PAGE_WIDTH = 816;
const PAGE_HEIGHT = 1056;
const PAGE_GAP = 32;
const DEFAULT_MARGIN = { top: 72, bottom: 72, left: 64, right: 64 };

interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(() => (id ? getDocument(id) : null));
  const [title, setTitle] = useState(doc?.title || '');
  const [saved, setSaved] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  const [pageCount, setPageCount] = useState(1);
  const [activePage, setActivePage] = useState(0);
  const [pageMargins, setPageMargins] = useState<PageMargins[]>([{ ...DEFAULT_MARGIN }]);

  const editorWrapRef = useRef<HTMLDivElement>(null);
  const pagesContainerRef = useRef<HTMLDivElement>(null);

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

  // Ensure margins array covers all pages
  const ensureMargins = useCallback((count: number) => {
    setPageMargins(prev => {
      if (prev.length >= count) return prev;
      const next = [...prev];
      while (next.length < count) next.push({ ...DEFAULT_MARGIN });
      return next;
    });
  }, []);

  // Calculate page count based on content height
  useEffect(() => {
    if (!editorWrapRef.current || !editor) return;

    const measure = () => {
      const el = editorWrapRef.current;
      if (!el) return;
      const usable = PAGE_HEIGHT - DEFAULT_MARGIN.top - DEFAULT_MARGIN.bottom;
      const count = Math.max(1, Math.ceil(el.scrollHeight / usable));
      setPageCount(count);
      ensureMargins(count);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(editorWrapRef.current);
    editor.on('update', measure);

    return () => {
      ro.disconnect();
      editor.off('update', measure);
    };
  }, [editor, ensureMargins]);

  // Track active page from cursor
  useEffect(() => {
    if (!editor) return;
    const handleSel = () => {
      try {
        const coords = editor.view.coordsAtPos(editor.view.state.selection.from);
        const container = pagesContainerRef.current;
        if (!container || !coords) return;
        const rect = container.getBoundingClientRect();
        const relY = coords.top - rect.top + container.scrollTop;
        const pageSlot = PAGE_HEIGHT + PAGE_GAP;
        const page = Math.floor(relY / pageSlot);
        setActivePage(Math.max(0, Math.min(page, pageCount - 1)));
      } catch {
        // coords might fail if editor not focused
      }
    };
    editor.on('selectionUpdate', handleSel);
    return () => { editor.off('selectionUpdate', handleSel); };
  }, [editor, pageCount]);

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
  const usableHeight = PAGE_HEIGHT - activeMargins.top - activeMargins.bottom;

  const handleMarginLeftChange = (px: number) => {
    setPageMargins(prev => {
      const next = [...prev];
      next[activePage] = { ...next[activePage], left: px };
      return next;
    });
  };
  const handleMarginRightChange = (px: number) => {
    setPageMargins(prev => {
      const next = [...prev];
      next[activePage] = { ...next[activePage], right: px };
      return next;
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
              <><Check className="w-3.5 h-3.5 text-green-500" /> Enregistré</>
            ) : (
              <span className="animate-pulse">Enregistrement…</span>
            )}
          </div>
        </div>
        <EditorToolbar editor={editor} />
      </header>

      {/* Horizontal ruler — linked to active page */}
      <div className="sticky top-[89px] z-10 bg-muted/30 flex justify-center w-full border-b border-border/30">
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
            <div className="shrink-0 mr-1 sticky top-8">
              <EditorRuler orientation="vertical" length={PAGE_HEIGHT} />
            </div>

            {/* Pages stack */}
            <div className="flex flex-col" style={{ gap: PAGE_GAP }}>
              {Array.from({ length: pageCount }, (_, i) => {
                const margins = pageMargins[i] || DEFAULT_MARGIN;
                const isActive = i === activePage;
                const contentOffset = i * usableHeight;

                return (
                  <div
                    key={i}
                    onClick={() => setActivePage(i)}
                    className={`relative rounded-sm transition-shadow duration-200 ${
                      isActive
                        ? 'ring-2 ring-primary/30 shadow-[0_2px_8px_hsl(var(--doc-shadow)/0.4),0_8px_24px_hsl(var(--doc-shadow)/0.2)]'
                        : 'shadow-[0_1px_3px_hsl(var(--doc-shadow)/0.25),0_4px_12px_hsl(var(--doc-shadow)/0.1)]'
                    }`}
                    style={{
                      width: PAGE_WIDTH,
                      height: PAGE_HEIGHT,
                      background: 'hsl(var(--card))',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Page number */}
                    <div className="absolute bottom-3 right-3 text-[9px] text-muted-foreground/40 font-medium pointer-events-none select-none z-10 tabular-nums">
                      {i + 1}
                    </div>

                    {/* Content container with margins */}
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
                        /* First page: actual editable content */
                        <div ref={editorWrapRef}>
                          <EditorContent editor={editor} className="tiptap" />
                        </div>
                      ) : (
                        /* Subsequent pages: clipped view of content */
                        <div
                          style={{
                            height: usableHeight,
                            overflow: 'hidden',
                          }}
                        >
                          <div style={{ marginTop: -contentOffset }}>
                            <div ref={i === 0 ? editorWrapRef : undefined}>
                              <EditorContent editor={editor} className="tiptap" />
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

      {/* Status bar */}
      <footer className="border-t border-border/60 bg-card px-6 py-1.5 flex items-center justify-between text-xs text-muted-foreground">
        <span>{wordCount} mots · {charCount} caractères</span>
        <span>Page {activePage + 1} / {pageCount}</span>
      </footer>
    </div>
  );
}
