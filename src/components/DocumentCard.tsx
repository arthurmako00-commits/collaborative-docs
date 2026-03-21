import { FileText, MoreHorizontal, Trash2, Pencil } from 'lucide-react';
import { Document } from '@/lib/documents';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Props {
  doc: Document;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string) => void;
  delay?: number;
}

export default function DocumentCard({ doc, onOpen, onDelete, onRename, delay = 0 }: Props) {
  return (
    <div
      className="group relative bg-card rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden animate-fade-in-up"
      style={{ animationDelay: `${delay}ms` }}
      onClick={() => onOpen(doc.id)}
    >
      {/* Preview area */}
      <div className="h-36 bg-muted/30 border-b border-border/40 p-4 overflow-hidden">
        <div
          className="text-[10px] leading-relaxed text-muted-foreground/60 line-clamp-6 select-none"
          dangerouslySetInnerHTML={{ __html: doc.content || '<p class="text-muted-foreground/40 italic">Document vide</p>' }}
        />
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            <h3 className="text-sm font-medium truncate">{doc.title}</h3>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
              <button className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted transition-opacity">
                <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={e => { e.stopPropagation(); onRename(doc.id); }}>
                <Pencil className="w-4 h-4 mr-2" /> Renommer
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={e => { e.stopPropagation(); onDelete(doc.id); }}>
                <Trash2 className="w-4 h-4 mr-2" /> Supprimer
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true, locale: fr })}
          {doc.wordCount > 0 && <span className="ml-2">· {doc.wordCount} mots</span>}
        </p>
      </div>
    </div>
  );
}
