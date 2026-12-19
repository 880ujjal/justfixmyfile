'use client';

import { useState } from 'react';
import { MEDIA_FORMATS, MediaCategory } from '@/data/media-formats';

export default function MediaConverterPage() {
  const [cat, setCat] = useState<MediaCategory>('image');
  const [fromFmt, setFromFmt] = useState('HEIC');
  const [toFmt, setToFmt] = useState('JPG');

  const list = MEDIA_FORMATS[cat];

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink">Media Converter (63 Formats)</h1>
        <p className="text-sm text-lavender-muted">
          Because someone always sends an iPhone .HEIC photo to a Windows PC. Canvas encoders for images &amp; self-hosted FFmpeg.wasm for video/audio — zero server upload.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-lavender-border p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <select value={cat} onChange={(e) => { const c = e.target.value as MediaCategory; setCat(c); setFromFmt(MEDIA_FORMATS[c][0]); setToFmt(MEDIA_FORMATS[c][1]); }} className="px-3 py-2 rounded-xl border border-lavender-border bg-white">
            <option value="image">Image (20 formats)</option>
            <option value="video">Video (24 formats)</option>
            <option value="audio">Audio (19 formats)</option>
          </select>
          <select value={fromFmt} onChange={(e) => setFromFmt(e.target.value)} className="px-3 py-2 rounded-xl border border-lavender-border bg-white">
            {list.map((f) => <option key={f} value={f}>From .{f.toLowerCase()}</option>)}
          </select>
          <select value={toFmt} onChange={(e) => setToFmt(e.target.value)} className="px-3 py-2 rounded-xl border border-lavender-border bg-white">
            {list.map((f) => <option key={f} value={f}>To .{f.toLowerCase()}</option>)}
          </select>
        </div>

        <pre className="p-4 rounded-xl bg-lavender-ink text-purple-200 text-xs font-mono overflow-x-auto">
{`// Self-hosted @ffmpeg/ffmpeg (WASM — your CPU does the work, not our non-existent server)
await ffmpeg.writeFile('input.${fromFmt.toLowerCase()}', await fetchFile(file));
await ffmpeg.exec(['-i', 'input.${fromFmt.toLowerCase()}', 'output.${toFmt.toLowerCase()}']);
const out = await ffmpeg.readFile('output.${toFmt.toLowerCase()}');`}
        </pre>
      </div>
    </div>
  );
}
