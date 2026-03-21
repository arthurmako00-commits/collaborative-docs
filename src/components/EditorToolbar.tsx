import { Editor } from '@tiptap/react';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, Code, Quote, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Undo2, Redo2, Link as LinkIcon,
  Image as ImageIcon, Table as TableIcon, Highlighter, CheckSquare, Minus, Type,
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCallback } from 'react';

interface Props {
  editor: Editor | null;
}

function ToolBtn({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-md transition-colors duration-100 hover:bg-muted active:scale-95 ${active ? 'toolbar-btn-active' : 'text-muted-foreground hover:text-foreground'}`}
    >
      {children}
    </button>
  );
}

export default function EditorToolbar({ editor }: Props) {
  const addImage = useCallback(() => {
    if (!editor) return;
    const url = window.prompt('URL de l\'image :');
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

  const iconSize = 16;

  return (
    <div className="flex items-center gap-0.5 px-3 py-1.5 bg-[hsl(var(--toolbar-bg))] border-b border-border/60 flex-wrap sticky top-0 z-10">
      {/* Undo/Redo */}
      <ToolBtn onClick={() => editor.chain().focus().undo().run()} title="Annuler">
        <Undo2 size={iconSize} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().redo().run()} title="Rétablir">
        <Redo2 size={iconSize} />
      </ToolBtn>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Heading select */}
      <Select
        value={
          editor.isActive('heading', { level: 1 }) ? '1' :
          editor.isActive('heading', { level: 2 }) ? '2' :
          editor.isActive('heading', { level: 3 }) ? '3' :
          editor.isActive('heading', { level: 4 }) ? '4' :
          'p'
        }
        onValueChange={(val) => {
          if (val === 'p') editor.chain().focus().setParagraph().run();
          else editor.chain().focus().toggleHeading({ level: parseInt(val) as 1|2|3|4 }).run();
        }}
      >
        <SelectTrigger className="w-[130px] h-7 text-xs border-none bg-transparent hover:bg-muted">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="p"><span className="flex items-center gap-2"><Type size={14} /> Paragraphe</span></SelectItem>
          <SelectItem value="1"><span className="text-lg font-bold">Titre 1</span></SelectItem>
          <SelectItem value="2"><span className="text-base font-semibold">Titre 2</span></SelectItem>
          <SelectItem value="3"><span className="text-sm font-semibold">Titre 3</span></SelectItem>
          <SelectItem value="4"><span className="text-xs font-semibold">Titre 4</span></SelectItem>
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Font size select */}
      <Select
        value="16"
        onValueChange={() => {}}
      >
        <SelectTrigger className="w-[60px] h-7 text-xs border-none bg-transparent hover:bg-muted">
          <SelectValue placeholder="16" />
        </SelectTrigger>
        <SelectContent>
          {[10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48].map(s => (
            <SelectItem key={s} value={String(s)}>{s}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Text formatting */}
      <ToolBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Gras">
        <Bold size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italique">
        <Italic size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Souligné">
        <UnderlineIcon size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Barré">
        <Strikethrough size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Surligner">
        <Highlighter size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Code">
        <Code size={iconSize} />
      </ToolBtn>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Text color */}
      <div className="relative">
        <input
          type="color"
          className="absolute inset-0 opacity-0 cursor-pointer w-7 h-7"
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          title="Couleur du texte"
        />
        <div className="p-1.5 rounded-md hover:bg-muted cursor-pointer">
          <div className="w-4 h-4 rounded border border-border" style={{ backgroundColor: editor.getAttributes('textStyle').color || 'hsl(var(--foreground))' }} />
        </div>
      </div>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Alignment */}
      <ToolBtn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Aligner à gauche">
        <AlignLeft size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Centrer">
        <AlignCenter size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Aligner à droite">
        <AlignRight size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()} title="Justifier">
        <AlignJustify size={iconSize} />
      </ToolBtn>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Lists */}
      <ToolBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Liste à puces">
        <List size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Liste numérotée">
        <ListOrdered size={iconSize} />
      </ToolBtn>
      <ToolBtn active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()} title="Liste de tâches">
        <CheckSquare size={iconSize} />
      </ToolBtn>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Block elements */}
      <ToolBtn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Citation">
        <Quote size={iconSize} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Ligne horizontale">
        <Minus size={iconSize} />
      </ToolBtn>

      <Separator orientation="vertical" className="h-5 mx-1" />

      {/* Insert */}
      <ToolBtn active={editor.isActive('link')} onClick={addLink} title="Lien">
        <LinkIcon size={iconSize} />
      </ToolBtn>
      <ToolBtn onClick={addImage} title="Image">
        <ImageIcon size={iconSize} />
      </ToolBtn>
      <ToolBtn onClick={addTable} title="Tableau">
        <TableIcon size={iconSize} />
      </ToolBtn>
    </div>
  );
}
