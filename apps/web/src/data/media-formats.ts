export const MEDIA_FORMATS = {
  image: ['PNG', 'JPG', 'WEBP', 'AVIF', 'GIF', 'BMP', 'TIFF', 'ICO', 'HEIC', 'SVG', 'TGA', 'PPM', 'PGM', 'PBM', 'APNG', 'DDS', 'PSD', 'EXR', 'XWD', 'JP2'],
  video: ['MP4', 'WEBM', 'MKV', 'MOV', 'AVI', 'FLV', 'OGV', '3GP', 'MPG', 'TS', 'WMV', 'GIF', 'VOB', 'ASF', 'RM', 'DIVX', 'F4V', 'MXF', 'OGM', 'DV', 'M2V', 'SVI', 'NUT', 'Y4M'],
  audio: ['MP3', 'WAV', 'M4A', 'OGG', 'OPUS', 'FLAC', 'AIFF', 'WMA', 'AC3', 'AMR', 'APE', 'MPC', 'RA', 'TTA', 'WV', 'AU', 'CAF', 'GSM', 'DTS'],
} as const;

export type MediaCategory = keyof typeof MEDIA_FORMATS;
