import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Camera, Play } from 'lucide-react';
import { getGalleryMediaUrl } from '../utils/assets';

interface GalleryModalProps {
  onClose: () => void;
}

interface GalleryItem {
  file: string;
  caption: string;
  type?: 'image' | 'video';
}

const GALLERY_ITEMS: GalleryItem[] = [
  // Latest event photos & highlights
  { file: 'WhatsApp Image 2026-12-07 at 11.27.43 PM.jpeg', caption: 'AWS SBG VITB — Latest Campus Event Highlight' },
  { file: 'WhatsApp Image 2026-12-07 at 11.28.06 PM.jpeg', caption: 'AWS SBG VITB — Community Builders Gathering' },
  { file: 'WhatsApp Video 2026-12-07 at 11.29.16 PM.mp4', caption: 'AWS SBG VITB — Event Recap Reel', type: 'video' },
  { file: '20261008_144114.heic', caption: 'Hands-On Cloud Session & Live Demo' },
  { file: '20261008_144941.heic', caption: 'Student Builders Collaborating in Session' },
  { file: '20261008_145536.heic', caption: 'Interactive Q&A & Cloud Architecture Walkthrough' },
  { file: '20261008_145724.heic', caption: 'Full-House Workshop & Peer Learning' },
  { file: 'IMG_3325.JPG', caption: 'AWS SBG VIT Bhopal — Core Team & Attendees' },
  { file: 'IMG_3238.JPG', caption: 'Technical Session & Builder Showcase' },
  { file: '0a4ff0a0-496e-4f2f-b74d-e7362bbe1d80.jpg', caption: 'Community Networking & Swag Moments' },
  { file: '2f1cf6a8-5d29-4c73-ba59-6a2af47ad759.jpg', caption: 'Campus Cloud Builders Spotlight' },
  // Previous edition highlights
  { file: '1.JPG', caption: 'AWS Student Builder Group — Campus Cloud Keynote' },
  { file: '2.JPG', caption: 'Interactive Hands-on Cloud Lab & Architecture Session' },
  { file: '3.JPG', caption: 'Community Builders Networking & Peer Mentoring' },
  { file: '5.JPG', caption: 'Student Speaker Spotlight & Certification Guidance' },
  { file: '6.jpg', caption: 'Full-House Workshop Session at VIT Bhopal' },
  { file: '8.JPG', caption: 'AWS SBG VITB Core Organizers & Volunteers' },
];

const GalleryModal: React.FC<GalleryModalProps> = ({ onClose }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isImageLoading, setIsImageLoading] = useState(true);

  const prev = () => setSelectedIdx((i) => (i - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
  const next = () => setSelectedIdx((i) => (i + 1) % GALLERY_ITEMS.length);
  const current = GALLERY_ITEMS[selectedIdx];

  useEffect(() => {
    setIsImageLoading(current.type !== 'video');
    const neighborIndices = [
      (selectedIdx + 1) % GALLERY_ITEMS.length,
      (selectedIdx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length,
    ];
    neighborIndices.forEach((idx) => {
      const item = GALLERY_ITEMS[idx];
      if (item && item.type !== 'video') {
        const img = new Image();
        img.src = getGalleryMediaUrl(item.file, 'main');
      }
    });
  }, [selectedIdx, current.type]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') setSelectedIdx((i) => (i - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
      else if (e.key === 'ArrowRight') setSelectedIdx((i) => (i + 1) % GALLERY_ITEMS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-modal-title"
      className="fixed inset-0 z-50 bg-[#1B2C4E]/80 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl bg-[#F8FAFD] dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#243554] rounded-2xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#D8E3F2] dark:border-[#243554] bg-[#D8E3F2]/60 dark:bg-[#162238] flex-none">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" />
            <h2
              id="gallery-modal-title"
              className="text-xl sm:text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wider uppercase"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              AWS SBG VITB Gallery
            </h2>
            <span className="text-xs text-[#2B5797] dark:text-[#60A5FA] font-semibold ml-1">
              {selectedIdx + 1} / {GALLERY_ITEMS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="p-2 rounded-full bg-white dark:bg-[#0F172A] border border-[#D8E3F2] dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#E6EEF9] hover:text-[#2B5797] hover:border-[#2B5797] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-[#232F3E] dark:bg-[#060B14] flex items-center justify-center h-[48dvh] sm:h-[58dvh] flex-1">
          {current.type === 'video' ? (
            <video
              key={current.file}
              src={getGalleryMediaUrl(current.file, 'main')}
              controls
              playsInline
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <>
              {isImageLoading && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-8 h-8 rounded-full border-2 border-[#60A5FA]/30 border-t-[#60A5FA] animate-spin" />
                </div>
              )}
              <img
                key={current.file}
                src={getGalleryMediaUrl(current.file, 'main')}
                alt={current.caption}
                decoding="async"
                onLoad={() => setIsImageLoading(false)}
                onError={() => setIsImageLoading(false)}
                className={`max-h-full max-w-full object-contain transition-opacity duration-200 ${
                  isImageLoading ? 'opacity-0' : 'opacity-100'
                }`}
              />
            </>
          )}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#F8FAFD]/90 dark:bg-[#162238]/90 border border-[#D8E3F2] dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#E6EEF9] hover:border-[#2B5797] hover:text-[#2B5797] transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#F8FAFD]/90 dark:bg-[#162238]/90 border border-[#D8E3F2] dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#E6EEF9] hover:border-[#2B5797] hover:text-[#2B5797] transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[90%] truncate bg-[#1B2C4E]/90 border border-[#8A9EBC]/40 px-4 py-1.5 rounded-full text-xs text-[#F8FAFD] font-medium">
            {current.caption}
          </div>
        </div>

        <div className="p-3 sm:p-4 bg-[#D8E3F2]/55 dark:bg-[#162238] border-t border-[#D8E3F2] dark:border-[#243554] flex gap-2.5 overflow-x-auto flex-none">
          {GALLERY_ITEMS.map((item, idx) => (
            <button
              key={item.file}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`relative flex-none w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden border-2 transition ${idx === selectedIdx
                  ? 'border-[#2B5797] dark:border-[#60A5FA] scale-105'
                  : 'border-[#8A9EBC]/40 opacity-65 hover:opacity-100'
                }`}
            >
              {item.type === 'video' ? (
                <>
                  <video
                    src={getGalleryMediaUrl(item.file, 'thumb')}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                    <Play className="w-4 h-4 text-white fill-white" />
                  </span>
                </>
              ) : (
                <img src={getGalleryMediaUrl(item.file, 'thumb')} alt={item.caption} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GalleryModal;
