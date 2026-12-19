'use client';

/**
 * Keeps the most recently generated output file in tab RAM (never uploaded, never persisted to disk)
 * so users can chain directly into the next tool with 1 click or trigger an instant re-download.
 */
export interface ChainedArtifact {
  blob: Blob;
  filename: string;
  mimeType: string;
  createdAt: number;
  photoPreviewUrl?: string;
}

let currentArtifact: ChainedArtifact | null = null;
let lastMasterPhoto: HTMLImageElement | null = null;
const TTL_MS = 90_000;

export function setChainedArtifact(blob: Blob, filename: string) {
  clearChainedPreviewUrl();
  const mimeType = blob.type || 'application/octet-stream';
  currentArtifact = {
    blob,
    filename,
    mimeType,
    createdAt: Date.now(),
  };
}

export function getChainedArtifact(): ChainedArtifact | null {
  if (!currentArtifact) return null;
  if (Date.now() - currentArtifact.createdAt > TTL_MS) {
    wipeChainedMemory();
    return null;
  }
  return currentArtifact;
}

export function setLastMasterPhoto(img: HTMLImageElement | undefined) {
  lastMasterPhoto = img || null;
}

export function getLastMasterPhoto(): HTMLImageElement | null {
  return lastMasterPhoto;
}

function clearChainedPreviewUrl() {
  if (currentArtifact?.photoPreviewUrl) {
    URL.revokeObjectURL(currentArtifact.photoPreviewUrl);
  }
}

export function wipeChainedMemory() {
  clearChainedPreviewUrl();
  currentArtifact = null;
  lastMasterPhoto = null;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.clear();
    } catch {}
    window.dispatchEvent(new CustomEvent('jfmf:panic-wiped'));
  }
}
