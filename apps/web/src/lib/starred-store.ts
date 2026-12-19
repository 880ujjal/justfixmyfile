const STORAGE_KEY = 'jfmf_starred_tools_v1';

export function getStarredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleStarredId(id: string): string[] {
  const current = getStarredIds();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jfmf:starred-updated', { detail: next }));
  }
  return next;
}
