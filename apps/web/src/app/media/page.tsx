'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Image as ImageIcon, Film, Music, Upload, Download, Camera, Trash2 } from 'lucide-react';
import {
  convertAudioToWav,
  convertImageBatchZip,
  ImageOutputFormat,
} from '@/lib/media-engine';
import { abortProcessingModal, formatBytes, startProcessingModal, triggerDownload } from '@/lib/download';

type MediaTab = 'image' | 'video' | 'audio';

function MediaStudioInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paramTab = (searchParams.get('tab') as MediaTab) || 'image';
  const [tab, setTab] = useState<MediaTab>(
    ['image', 'video', 'audio'].includes(paramTab) ? paramTab : 'image'
  );

  // Image converter state
  const [imgFiles, setImgFiles] = useState<File[]>([]);
  const [imgFormat, setImgFormat] = useState<ImageOutputFormat>('jpeg');
  const [imgQuality, setImgQuality] = useState(0.88);
  const [maxWidth, setMaxWidth] = useState('');
  const [targetKB, setTargetKB] = useState('');

  // Video frame extractor state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [frameFmt, setFrameFmt] = useState<'png' | 'jpeg'>('png');
  const videoRef = useRef<HTMLVideoElement>(null);

  // Audio to WAV state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState('0');
  const [trimEnd, setTrimEnd] = useState('');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = searchParams.get('tab') as MediaTab;
    if (t && ['image', 'video', 'audio'].includes(t)) setTab(t);
  }, [searchParams]);

  const switchTab = (next: MediaTab) => {
    setTab(next);
    setErrorMsg('');
    router.replace(`/media?tab=${next}`, { scroll: false });
  };

  const runImageConvert = async () => {
    if (!imgFiles.length) return;
    setBusy(true);
    setErrorMsg('');
    const origBytes = imgFiles.reduce((s, f) => s + f.size, 0);
    startProcessingModal(
      `Converting ${imgFiles.length} Image${imgFiles.length > 1 ? 's' : ''}`,
      `Encoding to ${imgFormat.toUpperCase()} locally…`,
      'media'
    );
    try {
      const mw = maxWidth.trim() ? parseInt(maxWidth.trim(), 10) : undefined;
      const tkb = targetKB.trim() ? parseInt(targetKB.trim(), 10) : undefined;
      const res = await convertImageBatchZip(imgFiles, {
        format: imgFormat,
        quality: imgQuality,
        maxWidth: mw && !isNaN(mw) ? mw : undefined,
        targetKB: tkb && !isNaN(tkb) ? tkb : undefined,
      });
      triggerDownload(res.blob, res.filename, `Image Converter (${imgFormat.toUpperCase()})`, {
        kind: 'media',
        originalBytes: origBytes,
        preflight: [
          `${res.count} File${res.count > 1 ? 's' : ''} Converted ✓`,
          `${imgFormat.toUpperCase()} Ready ✓`,
          '0 Bytes Uploaded ✓',
        ],
      });
    } catch (err) {
      abortProcessingModal();
      setErrorMsg(err instanceof Error ? err.message : 'Failed to convert image.');
    } finally {
      setBusy(false);
    }
  };

  const captureVideoFrame = async () => {
    const vid = videoRef.current;
    if (!vid || !videoFile || !vid.videoWidth) return;
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = vid.videoWidth;
      canvas.height = vid.videoHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      const mime = frameFmt === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, 0.94));
      canvas.width = 0;
      canvas.height = 0;
      const sec = Math.floor(vid.currentTime);
      const base = videoFile.name.replace(/\.[^.]+$/, '');
      triggerDownload(blob, `${base}_frame_${sec}s.${frameFmt === 'png' ? 'png' : 'jpg'}`, 'Video Frame Capture', {
        kind: 'media',
        preflight: [`${vid.videoWidth}×${vid.videoHeight} HD ✓`, `Timestamp ${sec}s ✓`],
      });
    } finally {
      setBusy(false);
    }
  };

  const runAudioConvert = async () => {
    if (!audioFile) return;
    setBusy(true);
    setErrorMsg('');
    startProcessingModal('Converting Audio to WAV', 'Decoding & writing 16-bit PCM WAV locally…', 'media');
    try {
      const start = parseFloat(trimStart) || 0;
      const end = trimEnd.trim() ? parseFloat(trimEnd) : undefined;
      const res = await convertAudioToWav(audioFile, start, end);
      triggerDownload(res.blob, res.filename, 'Audio to WAV', {
        kind: 'media',
        originalBytes: audioFile.size,
        preflight: ['16-bit PCM WAV ✓', `${res.duration.toFixed(1)}s Clip ✓`, '0 Bytes Uploaded ✓'],
      });
    } catch (err) {
      abortProcessingModal();
      setErrorMsg(err instanceof Error ? err.message : 'Browser could not decode this audio format.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink dark:text-white">Media Converter</h1>
        <p className="text-sm text-lavender-muted dark:text-slate-400">
          Real browser-native image batch converter, HD video frame extractor, and audio-to-WAV trimmer — zero uploads, zero watermarks.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2.5">
        {(
          [
            ['image', 'Image Converter & Resizer', ImageIcon],
            ['video', 'Video Frame Extractor', Film],
            ['audio', 'Audio to WAV & Trim', Music],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => switchTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                : 'bg-white dark:bg-slate-900 border-lavender-border dark:border-slate-800 text-lavender-ink dark:text-slate-200 hover:border-lavender-accent'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: IMAGE CONVERTER */}
      {tab === 'image' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-6 space-y-5">
          <label className="block border-2 border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent rounded-2xl p-8 text-center cursor-pointer bg-lavender-sidebar/40 dark:bg-slate-950/40 transition-colors">
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  setImgFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                  setErrorMsg('');
                }
              }}
            />
            <Upload className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
            <div className="text-sm font-semibold text-lavender-ink dark:text-white">
              {imgFiles.length
                ? `${imgFiles.length} image${imgFiles.length > 1 ? 's' : ''} queued — click to add more`
                : 'Click to upload 1 or more images (JPG, PNG, WebP, GIF, BMP, SVG, AVIF)'}
            </div>
            <div className="text-xs text-lavender-muted mt-1">
              Batch converts multiple images into a single ZIP automatically
            </div>
          </label>

          {imgFiles.length > 0 && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {imgFiles.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-lavender-sidebar/60 dark:bg-slate-950 border border-lavender-border/70 dark:border-slate-800 text-xs"
                >
                  <span className="truncate font-medium">
                    {f.name} <span className="text-lavender-muted">({formatBytes(f.size)})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setImgFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-lavender-muted hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Output Format</div>
              <select
                value={imgFormat}
                onChange={(e) => setImgFormat(e.target.value as ImageOutputFormat)}
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              >
                <option value="jpeg">JPG (Smallest / Universal)</option>
                <option value="png">PNG (Lossless / Transparent)</option>
                <option value="webp">WebP (Modern Web)</option>
                <option value="bmp">BMP (Uncompressed Bitmap)</option>
                <option value="ico">ICO (64×64 Favicon)</option>
                <option value="pdf">PDF (Document)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">
                Quality ({Math.round(imgQuality * 100)}%)
              </div>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={imgQuality}
                onChange={(e) => setImgQuality(Number(e.target.value))}
                className="w-full accent-lavender-accent mt-2"
              />
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Max Width (px, optional)</div>
              <input
                type="number"
                min={16}
                value={maxWidth}
                onChange={(e) => setMaxWidth(e.target.value)}
                placeholder="Keep original"
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Target Max Size (KB, optional)</div>
              <input
                type="number"
                min={10}
                value={targetKB}
                onChange={(e) => setTargetKB(e.target.value)}
                placeholder="e.g. 100"
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={!imgFiles.length || busy}
            onClick={runImageConvert}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            {busy
              ? 'Converting locally…'
              : `Convert ${imgFiles.length || ''} Image${imgFiles.length === 1 ? '' : 's'} to ${imgFormat.toUpperCase()} (Free)`}
          </button>
        </div>
      )}

      {/* TAB 2: VIDEO FRAME EXTRACTOR */}
      {tab === 'video' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-6 space-y-5">
          <label className="block border-2 border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent rounded-2xl p-7 text-center cursor-pointer bg-lavender-sidebar/40 dark:bg-slate-950/40">
            <input
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (videoUrl) URL.revokeObjectURL(videoUrl);
                setVideoFile(f);
                setVideoUrl(URL.createObjectURL(f));
              }}
            />
            <Film className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
            <div className="text-sm font-semibold text-lavender-ink dark:text-white">
              {videoFile ? `${videoFile.name} (${formatBytes(videoFile.size)})` : 'Click to load a video (MP4, WebM, MOV)'}
            </div>
            <div className="text-xs text-lavender-muted mt-1">
              Scrub to any moment and snap a full-resolution frame locally
            </div>
          </label>

          {videoUrl && (
            <div className="space-y-4">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                className="w-full max-h-[420px] rounded-xl bg-black border border-lavender-border"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-lavender-muted">Frame Format:</span>
                  {(['png', 'jpeg'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFrameFmt(fmt)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold uppercase ${
                        frameFmt === fmt
                          ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                          : 'border-lavender-border text-lavender-muted'
                      }`}
                    >
                      {fmt === 'png' ? 'PNG (Lossless)' : 'JPG'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={captureVideoFrame}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover text-white text-xs font-semibold"
                >
                  <Camera className="w-4 h-4" /> Capture Current Frame
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIO TO WAV & TRIM */}
      {tab === 'audio' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-6 space-y-5">
          <label className="block border-2 border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent rounded-2xl p-7 text-center cursor-pointer bg-lavender-sidebar/40 dark:bg-slate-950/40">
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (audioUrl) URL.revokeObjectURL(audioUrl);
                setAudioFile(f);
                setAudioUrl(URL.createObjectURL(f));
                setTrimStart('0');
                setTrimEnd('');
                setErrorMsg('');
              }}
            />
            <Music className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
            <div className="text-sm font-semibold text-lavender-ink dark:text-white">
              {audioFile ? `${audioFile.name} (${formatBytes(audioFile.size)})` : 'Click to load an audio file (MP3, WAV, OGG, M4A, FLAC, WebM)'}
            </div>
            <div className="text-xs text-lavender-muted mt-1">
              Decodes and exports clean 16-bit PCM WAV right inside your browser
            </div>
          </label>

          {audioUrl && (
            <div className="space-y-4">
              <audio
                src={audioUrl}
                controls
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  setAudioDuration(dur);
                  setTrimEnd(dur.toFixed(1));
                }}
                className="w-full"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-lavender-muted">Start Time (seconds)</div>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={trimStart}
                    onChange={(e) => setTrimStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-lavender-muted">
                    End Time (seconds{audioDuration ? ` · max ${audioDuration.toFixed(1)}s` : ''})
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={trimEnd}
                    onChange={(e) => setTrimEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={!audioFile || busy}
            onClick={runAudioConvert}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            {busy ? 'Encoding WAV…' : 'Export Trimmed 16-bit WAV (Free)'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function MediaConverterPage() {
  return (
    <Suspense fallback={<div className="text-sm text-lavender-muted">Loading Media Converter…</div>}>
      <MediaStudioInner />
    </Suspense>
  );
}
