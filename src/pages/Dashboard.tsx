import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FolderPlus, FileText, Folder, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import DocumentCard from '@/components/DocumentCard';
import { getDocuments, getFolders, createDocument, deleteDocument, updateDocument, createFolder, deleteFolder } from '@/lib/documents';

export default function Dashboard() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [docs, setDocs] = useState(getDocuments);
  const [folders, setFolders] = useState(getFolders);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);

  const refresh = () => { setDocs(getDocuments()); setFolders(getFolders()); };

  const filteredDocs = useMemo(() => {
    let d = docs.filter(doc => doc.folderId === currentFolder);
    if (search) d = d.filter(doc => doc.title.toLowerCase().includes(search.toLowerCase()));
    return d;
  }, [docs, search, currentFolder]);

  const currentFolders = useMemo(() => folders.filter(f => f.parentId === currentFolder), [folders, currentFolder]);

  const handleCreate = () => {
    const doc = createDocument('Document sans titre', currentFolder);
    refresh();
    navigate(`/doc/${doc.id}`);
  };

  const handleDelete = (id: string) => {
    if (confirm('Supprimer ce document ?')) { deleteDocument(id); refresh(); }
  };

  const handleRename = (id: string) => {
    const doc = docs.find(d => d.id === id);
    const name = prompt('Nouveau nom :', doc?.title);
    if (name) { updateDocument(id, { title: name }); refresh(); }
  };

  const handleCreateFolder = () => {
    const name = prompt('Nom du dossier :');
    if (name) { createFolder(name, currentFolder); refresh(); }
  };

  const handleDeleteFolder = (id: string) => {
    if (confirm('Supprimer ce dossier ? Les documents seront déplacés à la racine.')) { deleteFolder(id); refresh(); }
  };

  const recentDocs = useMemo(() =>
    [...docs].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5),
  [docs]);

  const currentFolderObj = currentFolder ? folders.find(f => f.id === currentFolder) : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/60 bg-card sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary-foreground" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">WriteSync</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 w-64 h-9 bg-muted/50 border-border/40"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        {currentFolder && (
          <div className="flex items-center gap-2 mb-4 text-sm animate-fade-in-up">
            <button onClick={() => setCurrentFolder(null)} className="text-primary hover:underline">
              Mes documents
            </button>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-medium">{currentFolderObj?.name}</span>
          </div>
        )}

        {/* Quick actions */}
        <div className="flex items-center gap-3 mb-8 animate-fade-in-up">
          <Button onClick={handleCreate} className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Nouveau document
          </Button>
          <Button variant="outline" onClick={handleCreateFolder} className="gap-2">
            <FolderPlus className="w-4 h-4" /> Nouveau dossier
          </Button>
        </div>

        {/* Recent docs (only at root) */}
        {!currentFolder && !search && recentDocs.length > 0 && (
          <section className="mb-10 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Récents</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {recentDocs.map((doc, i) => (
                <DocumentCard
                  key={doc.id}
                  doc={doc}
                  onOpen={(id) => navigate(`/doc/${id}`)}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  delay={i * 60}
                />
              ))}
            </div>
          </section>
        )}

        {/* Folders */}
        {currentFolders.length > 0 && (
          <section className="mb-8 animate-fade-in-up" style={{ animationDelay: '150ms' }}>
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Dossiers</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {currentFolders.map(folder => (
                <div
                  key={folder.id}
                  className="group flex items-center gap-3 p-3 rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-md transition-all cursor-pointer bg-card"
                  onClick={() => setCurrentFolder(folder.id)}
                >
                  <Folder className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium truncate flex-1">{folder.name}</span>
                  <button
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 text-destructive transition-opacity"
                    onClick={e => { e.stopPropagation(); handleDeleteFolder(folder.id); }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All docs in current view */}
        <section className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            {search ? `Résultats pour "${search}"` : currentFolder ? 'Documents' : 'Tous les documents'}
          </h2>
          {filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <FileText className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground mb-4">
                {search ? 'Aucun document trouvé' : 'Aucun document pour le moment'}
              </p>
              {!search && (
                <Button onClick={handleCreate} variant="outline" className="gap-2">
                  <Plus className="w-4 h-4" /> Créer un document
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredDocs.map((doc, i) => (
                <DocumentCard
                  key={doc.id}
                  doc={doc}
                  onOpen={(id) => navigate(`/doc/${id}`)}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  delay={i * 60}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
