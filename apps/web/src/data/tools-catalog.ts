import type { CuteIconName } from '@/components/CuteDockIcons';

export interface ToolCatalogItem {
  id: string;
  label: string;
  badge: string;
  href: string;
  category: 'PDF Tools' | 'Indian Govt Exams' | 'Media Converter';
  icon: CuteIconName;
  keywords: string[];
}

export const TOOLS_CATALOG: ToolCatalogItem[] = [
  // PDF Tools
  {
    id: 'pdf-merge',
    label: 'Merge PDF',
    badge: 'Combine multiple PDFs cleanly',
    href: '/pdf?tool=merge',
    category: 'PDF Tools',
    icon: 'multi-packet',
    keywords: ['merge', 'combine', 'join', 'pdf'],
  },
  {
    id: 'pdf-compress',
    label: 'Compress PDF',
    badge: 'Shrink to exact KB or MB',
    href: '/pdf?tool=compress',
    category: 'PDF Tools',
    icon: 'size-guide',
    keywords: ['compress', 'shrink', 'reduce', 'size', 'kb', 'pdf'],
  },
  {
    id: 'pdf-split',
    label: 'Split / Extract PDF',
    badge: 'Extract page ranges or ZIP all',
    href: '/pdf?tool=split',
    category: 'PDF Tools',
    icon: 'p2p-share',
    keywords: ['split', 'extract', 'pages', 'cut', 'pdf'],
  },
  {
    id: 'pdf-invert',
    label: 'Invert PDF Colours',
    badge: 'Dark mode, sepia & high contrast',
    href: '/pdf?tool=invert',
    category: 'PDF Tools',
    icon: 'invert-pdf',
    keywords: ['invert', 'dark mode', 'night', 'sepia', 'colors', 'pdf'],
  },
  {
    id: 'pdf-img2pdf',
    label: 'Images to PDF',
    badge: 'Turn JPG/PNG/WebP into A4 PDF',
    href: '/pdf?tool=img2pdf',
    category: 'PDF Tools',
    icon: 'media-convert',
    keywords: ['images', 'jpg', 'png', 'to pdf', 'scan'],
  },
  {
    id: 'pdf-pdf2img',
    label: 'PDF to Images',
    badge: 'Export every page as JPG/PNG',
    href: '/pdf?tool=pdf2img',
    category: 'PDF Tools',
    icon: 'media-convert',
    keywords: ['pdf to jpg', 'pdf to png', 'export', 'pages'],
  },
  {
    id: 'pdf-rotate',
    label: 'Rotate PDF',
    badge: 'Fix upside-down scans 90°/180°',
    href: '/pdf?tool=rotate',
    category: 'PDF Tools',
    icon: 'size-guide',
    keywords: ['rotate', 'turn', 'orientation', 'pdf'],
  },
  {
    id: 'pdf-watermark',
    label: 'Watermark PDF',
    badge: 'Add diagonal text stamp locally',
    href: '/pdf?tool=watermark',
    category: 'PDF Tools',
    icon: 'defence',
    keywords: ['watermark', 'stamp', 'confidential', 'pdf'],
  },
  {
    id: 'pdf-numbers',
    label: 'Page Numbers',
    badge: 'Stamp clean 1 / N page numbers',
    href: '/pdf?tool=numbers',
    category: 'PDF Tools',
    icon: 'upsc-sig',
    keywords: ['page numbers', 'footer', 'numbering', 'pdf'],
  },

  // Indian Govt Exams
  {
    id: 'exams-hub',
    label: 'All Govt Exams',
    badge: '35+ portals · photo, sig & PDF',
    href: '/exams',
    category: 'Indian Govt Exams',
    icon: 'exams',
    keywords: ['neet', 'jee', 'cuet', 'ssc', 'upsc', 'ibps', 'rrb', 'gate', 'exam', 'portal'],
  },
  {
    id: 'exams-upsc',
    label: 'UPSC Triple-Sig',
    badge: '3 stacked signatures + photo',
    href: '/exams?exam=upsc-cse',
    category: 'Indian Govt Exams',
    icon: 'upsc-sig',
    keywords: ['upsc', 'cse', 'triple', 'signature', 'ias'],
  },
  {
    id: 'exams-defence',
    label: 'Defence & Police Slate',
    badge: 'Black-slate Name & DOP stamp',
    href: '/exams?exam=afcat',
    category: 'Indian Govt Exams',
    icon: 'defence',
    keywords: ['defence', 'army', 'navy', 'airforce', 'afcat', 'nda', 'cds', 'police', 'slate', 'dop'],
  },
  {
    id: 'exams-a4',
    label: 'A4 8-Copy Print Sheet',
    badge: '300 DPI passport cutout sheet',
    href: '/exams?tool=a4',
    category: 'Indian Govt Exams',
    icon: 'multi-packet',
    keywords: ['a4', 'print', 'passport', '8 copy', 'sheet'],
  },

  // Media Converter
  {
    id: 'media-image',
    label: 'Image Converter',
    badge: 'JPG, PNG, WebP, BMP, ICO & PDF',
    href: '/media?tab=image',
    category: 'Media Converter',
    icon: 'media-convert',
    keywords: ['image', 'convert', 'jpg', 'png', 'webp', 'bmp', 'ico', 'resize', 'compress'],
  },
  {
    id: 'media-video',
    label: 'Video Frame & Clip',
    badge: 'Extract HD frames or record WebM',
    href: '/media?tab=video',
    category: 'Media Converter',
    icon: 'p2p-share',
    keywords: ['video', 'frame', 'screenshot', 'mp4', 'webm', 'clip'],
  },
  {
    id: 'media-audio',
    label: 'Audio to WAV & Trim',
    badge: 'Decode MP3/OGG/M4A to PCM WAV',
    href: '/media?tab=audio',
    category: 'Media Converter',
    icon: 'media-convert',
    keywords: ['audio', 'wav', 'mp3', 'trim', 'cut', 'sound'],
  },
];
