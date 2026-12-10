import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, GalleryHorizontal, LayoutGrid, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import DockNavbar from './DockNavbar';
import { ArcGallery, type ArcItem, type ArcLoadProgress } from './ui/arc-gallery';
import { getGalleryMediaUrl } from '../utils/assets';

interface GalleryPageProps {
  onNavigate: (page: string) => void;
}

const RAW_GALLERY_ITEMS: Array<{ file: string; title: string; caption?: string }> = [
  {
    file: '20261008_143613.webp',
    title: 'AWS SBG Members',
    caption: 'AWS SBG VITB members, faculty, and attendees together after the meetup',
  },
  {
    file: '20261008_143538.webp',
    title: 'AWS SBG Meetup',
    caption: 'AWS Student Builder Group VITB members and faculty group photo',
  },
  {
    file: '20261008_143244.webp',
    title: 'AWS SBG Swag & Faculty',
    caption: 'Presenting AWS Student Builder Group swag with faculty coordinators',
  },
  {
    file: '20261008_143122.webp',
    title: 'AWS SBG Meetup Session',
    caption: 'AWS SBG VITB member addressing attendees during the meetup',
  },
  {
    file: '20261008_142029.webp',
    title: 'AWS SBG Swag',
    caption: 'AWS Student Builder Group t-shirts, tote bags, lanyards, and badges',
  },
  {
    file: 'WhatsApp Image 2026-12-07 at 11.27.43 PM.jpeg',
    title: 'Post Successful Event Pics',
    caption: 'After successful completion of Neon Badminton during Advitya 26',
  },
  {
    file: 'WhatsApp Image 2026-12-07 at 11.28.06 PM.jpeg',
    title: 'Post Successful Event Pics',
    caption: 'After successful completion of Neon Badminton during Advitya 26',
  },
  {
    file: '20261008_144114.heic',
    title: 'Meetup',
    caption: 'AWS SBG VITB hands-on meetup session with student builders',
  },
  {
    file: '20261008_144941.heic',
    title: 'AWS SBG Meetup',
    caption: 'AWS SBG VITB members collaborating during the meetup',
  },
  {
    file: '20261008_145536.heic',
    title: 'AWS SBG Meetup',
    caption: 'Interactive Q&A and discussion during the AWS SBG VITB meetup',
  },
  {
    file: '20261008_145724.heic',
    title: 'AWS SBG Meetup',
    caption: 'Full-house AWS SBG VITB meetup and peer learning session',
  },
  {
    file: 'IMG_3325.JPG',
    title: 'Felicitating the Contest Winner',
    caption: 'Awarding the Pushup contest winner during Advitya, VIT Bhopal’s annual fest',
  },
  {
    file: 'IMG_3238.JPG',
    title: 'Nail Art',
    caption: 'Neon Nail Art stall at the Neon Badminton event during Advitya',
  },
  {
    file: '0a4ff0a0-496e-4f2f-b74d-e7362bbe1d80.jpg',
    title: 'Neon Badminton',
    caption: 'Glow-in-the-dark Neon Badminton matches organized for Advitya',
  },
  {
    file: '2f1cf6a8-5d29-4c73-ba59-6a2af47ad759.jpg',
    title: 'Face Painting',
    caption: 'Neon Face Painting booth at the Neon Badminton event during Advitya',
  },
  {
    file: '1.JPG',
    title: 'AWS Student Community Day 2024',
    caption: 'AWS SBG VITB members and guest speakers on stage at VIT Bhopal',
  },
  {
    file: '2.JPG',
    title: 'Guest Speaker with AWS SBG VITB Members',
    caption: 'AWS SBG VITB members alongside guest speakers during AWS Student Community Day 2024',
  },
  {
    file: '3.JPG',
    title: 'Speaker Taking Selfie with Event Attendees',
    caption: 'Guest speaker capturing a selfie with the packed auditorium at VIT Bhopal',
  },
  {
    file: '6.jpg',
    title: 'Guest Speaker with AWS SBG VITB Team',
    caption: 'AWS SBG VITB team and faculty coordinators with guest speakers in the auditorium',
  },
  {
    file: '8.JPG',
    title: 'Guest Speaker Felicitation',
    caption: 'Faculty Coordinator Dr. Siddharth Singh Chouhan felicitating Guest Speakers',
  },
];

const GALLERY_ARC_ITEMS: ArcItem[] = RAW_GALLERY_ITEMS.map((item) => ({
  image: getGalleryMediaUrl(item.file, 'main'),
  title: item.title,
  caption: item.caption,
}));

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const GalleryPage: React.FC<GalleryPageProps> = ({ onNavigate }) => {
  const [viewMode, setViewMode] = useState<'arc' | 'grid'>('arc');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [loadProgress, setLoadProgress] = useState<ArcLoadProgress>({
    loaded: 0,
    total: GALLERY_ARC_ITEMS.length,
    percent: 0,
    loadedBytes: 0,
  });
  const bytesLabel = formatBytes(loadProgress.loadedBytes);
  const isComplete = loadProgress.loaded >= loadProgress.total && loadProgress.total > 0;

  const openLightbox = (index: number) => {
    setSelectedIndex(index);
    setZoom(1);
  };

  const closeLightbox = () => {
    setSelectedIndex(null);
    setZoom(1);
  };

  const stepLightbox = (delta: number) => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + GALLERY_ARC_ITEMS.length) % GALLERY_ARC_ITEMS.length;
    });
    setZoom(1);
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)));
      else if (e.key === '-') setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex]);

  const activeItem = selectedIndex !== null ? GALLERY_ARC_ITEMS[selectedIndex] : null;

  return (
    <div
      className={`min-h-svh w-full bg-[#111111] text-[#f2f2f2] ${viewMode === 'arc' ? 'overflow-hidden' : ''}`}
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="gallery" />

      <main className={viewMode === 'arc' ? 'h-svh overflow-hidden bg-[#111111] text-[#f2f2f2]' : 'min-h-svh bg-[#111111] text-[#f2f2f2] pb-16'}>
        {viewMode === 'arc' ? (
          <ArcGallery
            items={GALLERY_ARC_ITEMS}
            curve={1}
            split={1}
            parallax={1}
            accent="#f2f2f2"
            ink="rgba(242,242,242,0.66)"
            titleWeight={500}
            captionWeight={400}
            onLoadProgress={setLoadProgress}
            onSelect={(index) => openLightbox(index)}
            cursor={
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f2f2] text-[12px] font-semibold text-[#111111] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
                View
              </span>
            }
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-[1448px] px-5 pt-20 sm:pt-28 md:px-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-[clamp(1.65rem,3.6vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em]">
                    AWS SBG Gallery.{' '}
                    <span className="hidden md:inline text-[#8e8e93]">Scroll, Drag or Click.</span>
                    <span className="inline md:hidden text-[#8e8e93]">Swipe or Tap.</span>
                  </h1>
                  <p className="mt-1.5 text-xs text-[#a1a1aa] md:hidden flex items-center gap-1.5">
                    <span aria-hidden="true">&larr;</span>
                    <span>Swipe left or right, or tap a photo to view</span>
                    <span aria-hidden="true">&rarr;</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-4 py-2 text-xs sm:text-sm font-medium text-[#f2f2f2] backdrop-blur-md transition cursor-pointer"
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span>Grid View ({GALLERY_ARC_ITEMS.length})</span>
                </button>
              </div>
            </div>

            {!isComplete && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 rounded-2xl bg-[#18181b]/85 border border-white/10 px-6 py-5 backdrop-blur-md shadow-2xl">
                  <span
                    className="h-9 w-9 rounded-full border-[3px] border-white/15 border-t-[#60A5FA] animate-spin"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium tabular-nums text-[#e4e4e7] whitespace-nowrap">
                    {loadProgress.percent}%{bytesLabel ? ` · ${bytesLabel}` : ''}
                  </span>
                </div>
              </div>
            )}
          </ArcGallery>
        ) : (
          <div className="mx-auto max-w-[1448px] px-5 pt-24 sm:pt-28 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-[clamp(1.65rem,3.6vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em]">
                  AWS SBG Gallery.{' '}
                  <span className="text-[#8e8e93]">All {GALLERY_ARC_ITEMS.length} Photos.</span>
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[#a1a1aa]">
                  Click any photo to open full-frame view with zoom controls.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewMode('arc')}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-4 py-2 text-xs sm:text-sm font-medium text-[#f2f2f2] backdrop-blur-md transition cursor-pointer"
              >
                <GalleryHorizontal className="w-4 h-4" />
                <span>Arc View</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {GALLERY_ARC_ITEMS.map((item, idx) => (
                <button
                  key={item.image + idx}
                  type="button"
                  onClick={() => openLightbox(idx)}
                  className="group text-left rounded-2xl overflow-hidden bg-[#18181b] border border-white/10 hover:border-white/30 transition shadow-lg focus:outline-none focus:ring-2 focus:ring-[#60A5FA] cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0a0a0c]">
                    <img
                      src={item.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {activeItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={closeLightbox}
        >
          {/* Top toolbar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-semibold text-white truncate">
                {activeItem.title}{' '}
                <span className="text-xs font-normal text-white/50 ml-1.5">
                  {selectedIndex + 1} / {GALLERY_ARC_ITEMS.length}
                </span>
              </p>
              {activeItem.caption && (
                <p className="text-xs text-white/65 truncate">{activeItem.caption}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                aria-label="Zoom out"
                title="Zoom out (-)"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="min-w-[3.25rem] text-center text-xs font-medium tabular-nums text-white/85">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                aria-label="Zoom in"
                title="Zoom in (+)"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                title="Reset zoom"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close viewer"
                title="Close (Esc)"
                className="ml-1 p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image viewport */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto p-4 sm:p-8">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepLightbox(-1);
              }}
              aria-label="Previous photo"
              className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <img
              src={activeItem.image}
              alt=""
              onClick={(e) => e.stopPropagation()}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl transition-transform duration-150 select-none"
            />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepLightbox(1);
              }}
              aria-label="Next photo"
              className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryPage;
