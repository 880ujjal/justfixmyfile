'use client';

import React from 'react';

export type CuteIconName =
  | 'exams'
  | 'multi-packet'
  | 'invert-pdf'
  | 'compress-pdf'
  | 'merge-pdf'
  | 'media-convert'
  | 'p2p-share'
  | 'defence'
  | 'upsc-sig'
  | 'photo-fix'
  | 'ocr-scan'
  | 'size-guide';

export function CuteDockIcon({ name, className = 'w-7 h-7' }: { name: CuteIconName; className?: string }) {
  switch (name) {
    case 'exams':
      // Coral-red cute exam screen/play card (inspired by All Classes)
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6" width="28" height="20" rx="5" fill="#F25C4D" />
          <path d="M15.2 12.2L22.5 16L15.2 19.8V12.2Z" fill="#FFFFFF" />
          <rect x="13" y="27.5" width="10" height="2.6" rx="1.3" fill="#F25C4D" />
          <rect x="16.7" y="25" width="2.6" height="3.2" fill="#F25C4D" />
        </svg>
      );
    case 'multi-packet':
      // Emerald-green cute treasure chest / multi-exam ZIP box (inspired by Khazana)
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M5 14C5 10.6863 7.68629 8 11 8H25C28.3137 8 31 10.6863 31 14V16H5V14Z" fill="#18A558" />
          <rect x="5" y="18" width="26" height="11" rx="3" fill="#18A558" />
          <rect x="15.5" y="14.5" width="5" height="6" rx="1.5" fill="#FFFFFF" />
          <circle cx="18" cy="17.2" r="1.1" fill="#18A558" />
          <rect x="10.5" y="8" width="2.4" height="8" fill="#E8F9F0" fillOpacity="0.45" />
          <rect x="23.1" y="8" width="2.4" height="8" fill="#E8F9F0" fillOpacity="0.45" />
        </svg>
      );
    case 'invert-pdf':
      // Rose-pink cute contrast pie/clock circle (inspired by All Tests)
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="#FCE4EC" stroke="#E86382" strokeWidth="2.4" />
          <path d="M18 5C25.1797 5 31 10.8203 31 18C31 25.1797 25.1797 31 18 31V5Z" fill="#E86382" />
          <circle cx="12.5" cy="13.5" r="1.4" fill="#E86382" />
          <circle cx="11" cy="18.5" r="1.4" fill="#E86382" />
          <circle cx="13.5" cy="23" r="1.4" fill="#E86382" />
        </svg>
      );
    case 'size-guide':
      // Sky-blue cute question bubble (inspired by My Doubts)
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 5C10.8203 5 5 10.3726 5 17C5 20.1 6.28 22.92 8.38 25.04L7.2 30.2C7.05 30.86 7.72 31.38 8.33 31.08L13.45 28.56C14.88 28.85 16.41 29 18 29C25.1797 29 31 23.6274 31 17C31 10.3726 25.1797 5 18 5Z"
            fill="#4E8DF5"
          />
          <path
            d="M15.2 13.8C15.2 12.1 16.45 11 18.1 11C19.75 11 20.9 12.05 20.9 13.55C20.9 14.85 20 15.55 18.85 16.25C18.15 16.68 17.85 17.15 17.85 18.1V18.7"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="17.85" cy="22.4" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'media-convert':
      // Mustard-gold cute media swap symbol (inspired by Pi)
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="7" width="15" height="15" rx="4" fill="#C8B012" />
          <path d="M11.8 11.8L16.8 14.5L11.8 17.2V11.8Z" fill="#FFFFFF" />
          <rect x="16" y="15" width="14" height="14" rx="4" fill="#E6CC24" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="21.5" cy="21" r="1.5" fill="#FFFFFF" />
          <path d="M18.5 26L21.5 23L23.5 24.8L26 22L28 26H18.5Z" fill="#FFFFFF" />
        </svg>
      );
    case 'compress-pdf':
      // Soft violet cute compress document badge
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="7" y="5" width="22" height="26" rx="5" fill="#7C3AED" />
          <path d="M18 10V16M18 16L15 13.2M18 16L21 13.2" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 26V20M18 20L15 22.8M18 20L21 22.8" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'merge-pdf':
      // Sky-blue cute stacked rounded pages
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="9" width="17" height="21" rx="4" fill="#93C5FD" />
          <rect x="13" y="5" width="18" height="22" rx="4" fill="#3B82F6" />
          <path d="M22 12V20M18 16H26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'p2p-share':
      // Teal cute direct transfer bubble
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="11" cy="18" r="5" fill="#14B8A6" />
          <circle cx="25" cy="11" r="4.5" fill="#14B8A6" />
          <circle cx="25" cy="25" r="4.5" fill="#14B8A6" />
          <path d="M15.2 15.8L20.8 13M15.2 20.2L20.8 23" stroke="#14B8A6" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'defence':
      // Tangerine cute shield star for Defence & Police
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M18 4L29 8.5V17.5C29 24.4 24.3 29.8 18 32C11.7 29.8 7 24.4 7 17.5V8.5L18 4Z" fill="#F58220" />
          <path
            d="M18 11.5L19.9 15.4L24.2 16L21.1 19L21.8 23.2L18 21.2L14.2 23.2L14.9 19L11.8 16L16.1 15.4L18 11.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'upsc-sig':
      // Indigo cute signature pad
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="7" width="26" height="22" rx="5" fill="#6366F1" />
          <path d="M10 21C12.5 14 15.5 14 16.5 19.5C17.2 23 19.5 16 21.5 18.5C23 20.5 24.5 19 26 17.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="10" y1="24.5" x2="26" y2="24.5" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'photo-fix':
      // Pink-magenta cute ID photo frame
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="5" width="24" height="26" rx="5" fill="#EC4899" />
          <circle cx="18" cy="14" r="4" fill="#FFFFFF" />
          <path d="M11 25.5C11.8 21.8 14.5 19.8 18 19.8C21.5 19.8 24.2 21.8 25 25.5" fill="#FFFFFF" />
        </svg>
      );
    case 'ocr-scan':
    default:
      // Amber cute scanner
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="6" width="24" height="24" rx="5" fill="#D97706" />
          <rect x="10" y="16.5" width="16" height="3" rx="1.5" fill="#FFFFFF" />
          <path d="M11 13V11.5C11 10.7 11.7 10 12.5 10H14.5M25 13V11.5C25 10.7 24.3 10 23.5 10H21.5M11 23V24.5C11 25.3 11.7 26 12.5 26H14.5M25 23V24.5C25 25.3 24.3 26 23.5 26H21.5" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
