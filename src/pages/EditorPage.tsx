import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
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

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(() => id ? getDocument(id) : null);
  const [title, setTitle] = useState(doc?.title || '');
  const [saved, setSaved] = useState(true);
  const [marginLeft, setMarginLeft] = useState(64);
  const [marginRight, setMarginRight] = useState(64);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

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
      TableCell.configure({
        HTMLAttributes: {
          style: 'min-height: 40px; position: relative;',
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          style: 'min-height: 40px; position: relative;',
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      CharacterCount,
    ],
    content: doc?.content || '',
    onUpdate: ({ editor }) => {
      setSaved(false);
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        if (id) {
          const words = editor.storage.characterCount.words();
          updateDocument(id, { content: editor.getHTML(), wordCount: words });
          setSaved(true);
        }
      }, 500);
    },
  });

  // Vertical row resize handles
  useEffect(() => {
    if (!editor) return;

    let rafId: number;

    const addHandlesToCell = (el: HTMLElement) => {
      // Skip if already has a handle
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
        const startHeight = el.offsetHeight;
        const row = el.parentElement;
        const rowCells = row ? Array.from(row.children) as HTMLElement[] : [el];

        const onMouseMove = (ev: MouseEvent) => {
          const newHeight = Math.max(40, startHeight + (ev.clientY - startY));
          rowCells.forEach(c => { c.style.height = newHeight + 'px'; });
        };
        const onMouseUp = () => {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
        };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
      el.appendChild(handle);
    };

    const scanAndAdd = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const editorDom = editor.view?.dom;
        if (!editorDom) return;
        editorDom.querySelectorAll('td, th').forEach((cell) => {
          addHandlesToCell(cell as HTMLElement);
        });
      });
    };

    // MutationObserver to detect new table cells
    const observer = new MutationObserver(scanAndAdd);
    const editorDom = editor.view?.dom;
    if (editorDom) {
      observer.observe(editorDom, { childList: true, subtree: true });
    }

    // Also listen to editor events as fallback
    editor.on('update', scanAndAdd);

    // Initial scan with delay
    setTimeout(scanAndAdd, 300);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      editor.off('update', scanAndAdd);
    };
  }, [editor]);

  const saveTitle = useCallback(() => {
    if (id && title.trim()) {
      updateDocument(id, { title: title.trim() });
    }
  }, [id, title]);

  useEffect(() => {
    if (!doc) navigate('/', { replace: true });
  }, [doc, navigate]);

  if (!doc) return null;

  const wordCount = editor?.storage.characterCount?.words() ?? 0;
  const charCount = editor?.storage.characterCount?.characters() ?? 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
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
            onKeyDown={e => e.key === 'Enter' && (e.currentTarget.blur())}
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

      {/* Horizontal ruler */}
      <div className="flex justify-center bg-background sticky top-[auto] z-10">
        <div className="w-full max-w-[816px] relative" style={{ paddingLeft: 0 }}>
          <EditorRuler
            orientation="horizontal"
            length={816}
            marginLeft={marginLeft}
            marginRight={marginRight}
            onMarginLeftChange={setMarginLeft}
            onMarginRightChange={setMarginRight}
          />
        </div>
      </div>

      {/* Editor area with vertical ruler */}
      <div className="flex-1 flex justify-center py-8 px-4">
        <div className="flex items-stretch">
          {/* Vertical ruler */}
          <div className="shrink-0 mr-1">
            <EditorRuler orientation="vertical" length={1056} />
          </div>
          <div
            className="w-full max-w-[816px] min-h-[1056px] bg-card shadow-[0_1px_3px_hsl(var(--doc-shadow)/0.3),0_4px_12px_hsl(var(--doc-shadow)/0.15)] rounded-sm py-12 animate-scale-in transition-[padding] duration-100"
            style={{ width: 816, paddingLeft: marginLeft, paddingRight: marginRight }}
          >
            <EditorContent editor={editor} className="tiptap" />
          </div>
        </div>
      </div>

      {/* Status bar */}
      <footer className="border-t border-border/60 bg-card px-6 py-1.5 flex items-center justify-between text-xs text-muted-foreground">
        <span>{wordCount} mots · {charCount} caractères</span>
        <span>WriteSync</span>
      </footer>
    </div>
  );
}
