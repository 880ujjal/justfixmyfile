export interface RecentFileEntry {
  id: string;
  filename: string;
  label: string;
  ext: string;
  sizeBytes: number;
  originalBytes?: number;
  createdAt: number;
  blob: Blob;
}

let recentFiles: RecentFileEntry[] = [];

export function addRecentFile(entry: Omit<RecentFileEntry, 'id' | 'createdAt'>) {
  const item: RecentFileEntry = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  recentFiles = [item, ...recentFiles].slice(0, 20);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jfmf:recent-updated', { detail: recentFiles.length }));
  }
}

export function getRecentFiles(): RecentFileEntry[] {
  return recentFiles;
}

export function clearRecentFiles() {
  recentFiles = [];
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jfmf:recent-updated', { detail: 0 }));
  }
}
