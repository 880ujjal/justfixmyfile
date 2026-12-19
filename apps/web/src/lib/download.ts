import { setChainedArtifact } from './chain-store';
import { recordSavings } from './savings-store';
import { addRecentFile } from './recent-store';

export type TaskKind = 'exam' | 'pdf' | 'media' | 'general';

export interface DownloadMeta {
  kind?: TaskKind;
  originalBytes?: number;
  preflight?: string[];
  estimatedRupees?: number;
  estimatedMinutes?: number;
}

const DEFAULT_SAVINGS: Record<TaskKind, { rs: number; mins: number }> = {
  exam: { rs: 100, mins: 35 },
  pdf: { rs: 50, mins: 15 },
  media: { rs: 40, mins: 12 },
  general: { rs: 50, mins: 15 },
};

export function startProcessingModal(taskTitle: string, step?: string, kind: TaskKind = 'general') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('jfmf:processing-start', {
        detail: {
          taskTitle,
          step: step || 'Crunching bytes locally while cloud apps weep…',
          kind,
        },
      })
    );
  }
}

export function updateProcessingModal(step: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jfmf:processing-step', { detail: { step } }));
  }
}

export function abortProcessingModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jfmf:processing-abort'));
  }
}

export function saveBlobOnly(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

export function triggerDownload(
  blob: Blob,
  filename: string,
  label?: string,
  meta: DownloadMeta | TaskKind = 'general'
) {
  const opts: DownloadMeta = typeof meta === 'string' ? { kind: meta } : meta;
  const kind: TaskKind = opts.kind || 'general';

  saveBlobOnly(blob, filename);
  setChainedArtifact(blob, filename);

  const def = DEFAULT_SAVINGS[kind];
  const savings = recordSavings(opts.estimatedRupees ?? def.rs, opts.estimatedMinutes ?? def.mins);
  const ext = (filename.split('.').pop() || 'FILE').toUpperCase().slice(0, 4);

  addRecentFile({
    filename,
    label: label || filename,
    ext,
    sizeBytes: blob.size,
    originalBytes: opts.originalBytes,
    blob,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('jfmf:download-complete', {
        detail: {
          filename,
          sizeBytes: blob.size,
          originalBytes: opts.originalBytes,
          ext,
          label: label || filename,
          kind,
          preflight: opts.preflight || ['0 Bytes Uploaded ✓', 'Watermark-Free ✓'],
          savings,
        },
      })
    );
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
