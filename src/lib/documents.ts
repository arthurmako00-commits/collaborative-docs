export interface Document {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
  wordCount: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
}

const DOCS_KEY = 'writesync-documents';
const FOLDERS_KEY = 'writesync-folders';

function generateId(): string {
  return crypto.randomUUID();
}

export function getDocuments(): Document[] {
  const raw = localStorage.getItem(DOCS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function getFolders(): Folder[] {
  const raw = localStorage.getItem(FOLDERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveDocs(docs: Document[]) {
  localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
}

function saveFolders(folders: Folder[]) {
  localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
}

export function createDocument(title: string = 'Document sans titre', folderId: string | null = null): Document {
  const doc: Document = {
    id: generateId(),
    title,
    content: '',
    folderId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    wordCount: 0,
  };
  const docs = getDocuments();
  docs.unshift(doc);
  saveDocs(docs);
  return doc;
}

export function updateDocument(id: string, updates: Partial<Pick<Document, 'title' | 'content' | 'folderId' | 'wordCount'>>): Document | null {
  const docs = getDocuments();
  const idx = docs.findIndex(d => d.id === id);
  if (idx === -1) return null;
  docs[idx] = { ...docs[idx], ...updates, updatedAt: new Date().toISOString() };
  saveDocs(docs);
  return docs[idx];
}

export function deleteDocument(id: string) {
  saveDocs(getDocuments().filter(d => d.id !== id));
}

export function getDocument(id: string): Document | null {
  return getDocuments().find(d => d.id === id) || null;
}

export function createFolder(name: string, parentId: string | null = null): Folder {
  const folder: Folder = { id: generateId(), name, parentId, createdAt: new Date().toISOString() };
  const folders = getFolders();
  folders.push(folder);
  saveFolders(folders);
  return folder;
}

export function deleteFolder(id: string) {
  saveFolders(getFolders().filter(f => f.id !== id));
  // Move docs from this folder to root
  const docs = getDocuments().map(d => d.folderId === id ? { ...d, folderId: null } : d);
  saveDocs(docs);
}

export function renameFolder(id: string, name: string) {
  const folders = getFolders();
  const idx = folders.findIndex(f => f.id === id);
  if (idx !== -1) {
    folders[idx].name = name;
    saveFolders(folders);
  }
}
