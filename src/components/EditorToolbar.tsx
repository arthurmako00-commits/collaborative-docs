import { Editor } from '@tiptap/react';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, Code, Quote, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Undo2, Redo2, Link as LinkIcon,
  Image as ImageIcon, Table as TableIcon, Highlighter, CheckSquare, Minus,
  Scissors, ClipboardCopy, ClipboardPaste, Search, ChevronDown,
} from 'lucide-react';
import { useCallback, useState, useRef, useEffect } from 'react';

interface Props {
  editor: Editor | null;
}

const TABS = ['Fichier', 'Accueil', 'Insertion', 'Mise en page', 'Révision', 'Affichage'] as const;
type Tab = typeof TABS[number];

const FONT_LIST = [
  { name: 'Arial', family: 'Arial, sans-serif' },
  { name: 'Arial Black', family: '"Arial Black", sans-serif' },
  { name: 'Arial Narrow', family: '"Arial Narrow", sans-serif' },
  { name: 'Book Antiqua', family: '"Book Antiqua", serif' },
  { name: 'Calibri', family: 'Calibri, sans-serif' },
  { name: 'Cambria', family: 'Cambria, serif' },
  { name: 'Candara', family: 'Candara, sans-serif' },
  { name: 'Century Gothic', family: '"Century Gothic", sans-serif' },
  { name: 'Comic Sans MS', family: '"Comic Sans MS", cursive' },
  { name: 'Consolas', family: 'Consolas, monospace' },
  { name: 'Constantia', family: 'Constantia, serif' },
  { name: 'Corbel', family: 'Corbel, sans-serif' },
  { name: 'Courier New', family: '"Courier New", monospace' },
  { name: 'Franklin Gothic Medium', family: '"Franklin Gothic Medium", sans-serif' },
  { name: 'Garamond', family: 'Garamond, serif' },
  { name: 'Georgia', family: 'Georgia, serif' },
  { name: 'Impact', family: 'Impact, sans-serif' },
  { name: 'Inter', family: 'Inter, sans-serif' },
  { name: 'Lucida Console', family: '"Lucida Console", monospace' },
  { name: 'Lucida Sans', family: '"Lucida Sans", sans-serif' },
  { name: 'Palatino Linotype', family: '"Palatino Linotype", serif' },
  { name: 'Segoe UI', family: '"Segoe UI", sans-serif' },
  { name: 'Tahoma', family: 'Tahoma, sans-serif' },
  { name: 'Times New Roman', family: '"Times New Roman", serif' },
  { name: 'Trebuchet MS', family: '"Trebuchet MS", sans-serif' },
  { name: 'Verdana', family: 'Verdana, sans-serif' },
];

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

function ToolBtn({ active, onClick, children, title, className = '' }: { active?: boolean; onClick: () => void; children: React.ReactNode; title: string; className?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded transition-colors duration-100 hover:bg-[hsl(var(--accent))] active:scale-[0.97] ${active ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]' : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'} ${className}`}
    >
      {children}
    </button>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] text-[hsl(var(--muted-foreground))] text-center mt-1 select-none">{children}</div>;
}

function GroupSeparator() {
  return <div className="w-px bg-[hsl(var(--border))] self-stretch mx-2" />;
}

function StyleBtn({ active, onClick, label, className = '' }: { active?: boolean; onClick: () => void; label: string; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded border text-xs font-medium transition-colors duration-100 active:scale-[0.97] ${active ? 'border-[hsl(var(--primary))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]' : 'border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.4)] hover:bg-[hsl(var(--accent))] text-[hsl(var(--foreground))]'} ${className}`}
    >
      {label}
    </button>
  );
}

function FontPicker({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentFont = editor.getAttributes('textStyle').fontFamily || 'Arial';
  const currentFontName = FONT_LIST.find(f => f.family === currentFont)?.name || currentFont.replace(/"/g, '');

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  const filtered = FONT_LIST.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen(!open); setSearch(''); }}
        className="flex items-center gap-1 h-7 px-2 text-xs bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded hover:border-[hsl(var(--primary)/0.5)] w-[140px] outline-none"
      >
        <span className="truncate flex-1 text-left" style={{ fontFamily: currentFont }}>{currentFontName}</span>
        <ChevronDown size={12} className="shrink-0 text-[hsl(var(--muted-foreground))]" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-[240px] bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-md shadow-lg z-50 max-h-[360px] flex flex-col">
          <div className="p-1.5 border-b border-[hsl(var(--border))]">
            <input
              ref={inputRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher une police…"
              className="w-full h-6 px-2 text-xs bg-[hsl(var(--background))] border border-[hsl(var(--border))] rounded outline-none focus:border-[hsl(var(--primary))]"
            />
          </div>
          <div className="overflow-y-auto flex-1 py-1">
            {filtered.map(font => (
              <button
                key={font.name}
                onClick={() => {
                  editor.chain().focus().setFontFamily(font.family).run();
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm hover:bg-[hsl(var(--accent))] transition-colors ${
                  currentFont === font.family ? 'bg-[hsl(var(--accent))] text-[hsl(var(--primary))]' : 'text-[hsl(var(--foreground))]'
                }`}
                style={{ fontFamily: font.family }}
              >
                {font.name}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-[hsl(var(--muted-foreground))]">Aucune police trouvée</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SizePicker({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const currentSize = editor.getAttributes('textStyle').fontSize;
  const displaySize = currentSize ? parseInt(currentSize) : 12;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-0.5 h-7 px-1.5 text-xs bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded hover:border-[hsl(var(--primary)/0.5)] w-[52px] outline-none"
      >
        <span className="flex-1 text-left">{displaySize}</span>
        <ChevronDown size={12} className="shrink-0 text-[hsl(var(--muted-foreground))]" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-[52px] bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-md shadow-lg z-50 max-h-[240px] overflow-y-auto py-1">
          {FONT_SIZES.map(size => (
            <button
              key={size}
              onClick={() => {
                editor.chain().focus().setMark('textStyle', { fontSize: `${size}px` }).run();
                setOpen(false);
              }}
              className={`w-full text-center px-1 py-1 text-xs hover:bg-[hsl(var(--accent))] transition-colors ${
                displaySize === size ? 'bg-[hsl(var(--accent))] text-[hsl(var(--primary))]' : 'text-[hsl(var(--foreground))]'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EditorToolbar({ editor }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('Accueil');

  const addImage = useCallback(() => {
    if (!editor) return;
    const url = window.prompt("URL de l'image :");
    if (url) editor.chain().focus().setImage({ src: url }).run();
  }, [editor]);

  const addLink = useCallback(() => {
    if (!editor) return;
    const url = window.prompt('URL du lien :');
    if (url) editor.chain().focus().setLink({ href: url }).run();
    else editor.chain().focus().unsetLink().run();
  }, [editor]);

  const addTable = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }, [editor]);

  if (!editor) return null;

  const iconSize = 15;

  return (
    <div className="bg-[hsl(var(--card))] border-b border-[hsl(var(--border))]">
      {/* Tab bar */}
      <div className="flex items-center border-b border-[hsl(var(--border)/0.6)] px-2">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 text-[13px] font-medium transition-colors relative ${
              activeTab === tab
                ? 'text-[hsl(var(--primary))]'
                : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
            }`}
          >
            {tab}
            {activeTab === tab && (
              <span className="absolute bottom-0 left-1 right-1 h-[2px] bg-[hsl(var(--primary))] rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Ribbon content */}
      {activeTab === 'Accueil' && (
        <div className="flex items-end gap-0 px-3 py-2 flex-wrap">
          {/* Presse-papiers */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-0.5">
              <ToolBtn onClick={() => document.execCommand('cut')} title="Couper"><Scissors size={iconSize} /></ToolBtn>
              <ToolBtn onClick={() => document.execCommand('copy')} title="Copier"><ClipboardCopy size={iconSize} /></ToolBtn>
              <ToolBtn onClick={() => document.execCommand('paste')} title="Coller"><ClipboardPaste size={iconSize} /></ToolBtn>
            </div>
            <GroupLabel>Presse-papiers</GroupLabel>
          </div>

          <GroupSeparator />

          {/* Annuler */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-0.5">
              <ToolBtn onClick={() => editor.chain().focus().undo().run()} title="Annuler"><Undo2 size={iconSize} /></ToolBtn>
              <ToolBtn onClick={() => editor.chain().focus().redo().run()} title="Rétablir"><Redo2 size={iconSize} /></ToolBtn>
            </div>
            <GroupLabel>Annuler</GroupLabel>
          </div>

          <GroupSeparator />

          {/* Police */}
          <div className="flex flex-col items-center">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1">
                <FontPicker editor={editor} />
                <SizePicker editor={editor} />
              </div>
              <div className="flex items-center gap-0">
                <ToolBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Gras"><Bold size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italique"><Italic size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Souligné"><UnderlineIcon size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Barré"><Strikethrough size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Code"><Code size={iconSize} /></ToolBtn>
                <div className="relative">
                  <input
                    type="color"
                    className="absolute inset-0 opacity-0 cursor-pointer w-7 h-7"
                    onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                    title="Couleur du texte"
                  />
                  <div className="p-1.5 rounded hover:bg-[hsl(var(--accent))] cursor-pointer">
                    <div className="w-3.5 h-3.5 rounded-sm border border-[hsl(var(--border))]" style={{ backgroundColor: editor.getAttributes('textStyle').color || 'hsl(var(--foreground))' }} />
                  </div>
                </div>
                <ToolBtn active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Surligner"><Highlighter size={iconSize} /></ToolBtn>
              </div>
            </div>
            <GroupLabel>Police</GroupLabel>
          </div>

          <GroupSeparator />

          {/* Paragraphe */}
          <div className="flex flex-col items-center">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-0">
                <ToolBtn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Gauche"><AlignLeft size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Centrer"><AlignCenter size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Droite"><AlignRight size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()} title="Justifier"><AlignJustify size={iconSize} /></ToolBtn>
              </div>
              <div className="flex items-center gap-0">
                <ToolBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Liste à puces"><List size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Liste numérotée"><ListOrdered size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()} title="Tâches"><CheckSquare size={iconSize} /></ToolBtn>
                <ToolBtn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Citation"><Quote size={iconSize} /></ToolBtn>
              </div>
            </div>
            <GroupLabel>Paragraphe</GroupLabel>
          </div>

          <GroupSeparator />

          {/* Styles */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <StyleBtn active={!editor.isActive('heading')} onClick={() => editor.chain().focus().setParagraph().run()} label="Normal" />
              <StyleBtn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} label="Titre 1" className="font-bold" />
              <StyleBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} label="Titre 2" className="font-semibold" />
              <StyleBtn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} label="Titre 3" />
            </div>
            <GroupLabel>Styles</GroupLabel>
          </div>

          <GroupSeparator />

          {/* Édition */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-0.5">
              <ToolBtn onClick={() => {}} title="Rechercher"><Search size={iconSize} /></ToolBtn>
              <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Ligne"><Minus size={iconSize} /></ToolBtn>
            </div>
            <GroupLabel>Édition</GroupLabel>
          </div>
        </div>
      )}

      {activeTab === 'Insertion' && (
        <div className="flex items-end gap-0 px-3 py-2">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <ToolBtn onClick={addTable} title="Tableau"><TableIcon size={iconSize} /></ToolBtn>
              <ToolBtn onClick={addImage} title="Image"><ImageIcon size={iconSize} /></ToolBtn>
              <ToolBtn active={editor.isActive('link')} onClick={addLink} title="Lien"><LinkIcon size={iconSize} /></ToolBtn>
              <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Ligne horizontale"><Minus size={iconSize} /></ToolBtn>
            </div>
            <GroupLabel>Éléments</GroupLabel>
          </div>
        </div>
      )}

      {activeTab === 'Mise en page' && (
        <div className="flex items-center px-3 py-3 text-xs text-[hsl(var(--muted-foreground))]">
          Format A4 · Marges normales · Orientation portrait
        </div>
      )}

      {activeTab === 'Révision' && (
        <div className="flex items-center px-3 py-3 text-xs text-[hsl(var(--muted-foreground))]">
          Compteur de mots · Vérification orthographique (bientôt)
        </div>
      )}

      {activeTab === 'Affichage' && (
        <div className="flex items-center px-3 py-3 text-xs text-[hsl(var(--muted-foreground))]">
          Mode page · Règle · Zoom (bientôt)
        </div>
      )}

      {activeTab === 'Fichier' && (
        <div className="flex items-center px-3 py-3 text-xs text-[hsl(var(--muted-foreground))]">
          Nouveau · Ouvrir · Enregistrer · Exporter PDF (bientôt)
        </div>
      )}
    </div>
  );
}