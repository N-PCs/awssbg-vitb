import React, { useState } from 'react';
import DockNavbar from './DockNavbar';
import { ArcGallery, type ArcItem, type ArcLoadProgress } from './ui/arc-gallery';
import { getGalleryMediaUrl } from '../utils/assets';

interface GalleryPageProps {
  onNavigate: (page: string) => void;
}

const RAW_GALLERY_ITEMS = [
  {
    file: 'WhatsApp Image 2026-12-07 at 11.27.43 PM.jpeg',
    title: 'Campus Highlight',
    caption: 'AWS SBG VITB — Latest Campus Event Highlight',
  },
  {
    file: 'WhatsApp Image 2026-12-07 at 11.28.06 PM.jpeg',
    title: 'Builders Gathering',
    caption: 'AWS SBG VITB — Community Builders Gathering',
  },
  {
    file: '20261008_144114.heic',
    title: 'Live Cloud Demo',
    caption: 'Hands-On Cloud Session & Live Demo',
  },
  {
    file: '20261008_144941.heic',
    title: 'Builder Collaboration',
    caption: 'Student Builders Collaborating in Session',
  },
  {
    file: '20261008_145536.heic',
    title: 'Architecture Q&A',
    caption: 'Interactive Q&A & Cloud Architecture Walkthrough',
  },
  {
    file: '20261008_145724.heic',
    title: 'Full-House Workshop',
    caption: 'Full-House Workshop & Peer Learning',
  },
  {
    file: 'IMG_3325.JPG',
    title: 'Core Team & Attendees',
    caption: 'AWS SBG VIT Bhopal — Core Team & Attendees',
  },
  {
    file: 'IMG_3238.JPG',
    title: 'Builder Showcase',
    caption: 'Technical Session & Builder Showcase',
  },
  {
    file: '0a4ff0a0-496e-4f2f-b74d-e7362bbe1d80.jpg',
    title: 'Community Networking',
    caption: 'Community Networking & Swag Moments',
  },
  {
    file: '2f1cf6a8-5d29-4c73-ba59-6a2af47ad759.jpg',
    title: 'Builders Spotlight',
    caption: 'Campus Cloud Builders Spotlight',
  },
  {
    file: '1.JPG',
    title: 'Organizers & Speakers',
    caption: 'AWS Cloud Club VIT Bhopal team with guest speakers and faculty on stage',
  },
  {
    file: '2.JPG',
    title: 'Leads & Guest Speakers',
    caption: 'Club leads alongside AWS community speakers after the keynote',
  },
  {
    file: '3.JPG',
    title: 'Auditorium Selfie',
    caption: 'Speaker capturing a selfie with the full auditorium at VIT Bhopal',
  },
  {
    file: '5.JPG',
    title: 'Club Team & Faculty',
    caption: 'AWS Cloud Club VIT Bhopal members and faculty coordinators in the auditorium',
  },
  {
    file: '6.jpg',
    title: 'Builders Community',
    caption: 'AWS Student Builder Group VIT Bhopal organizers and members together',
  },
  {
    file: '8.JPG',
    title: 'Speaker Felicitation',
    caption: 'Presenting AWS appreciation mementos to guest speakers on stage',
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
  const [loadProgress, setLoadProgress] = useState<ArcLoadProgress>({
    loaded: 0,
    total: GALLERY_ARC_ITEMS.length,
    percent: 0,
    loadedBytes: 0,
  });
  const bytesLabel = formatBytes(loadProgress.loadedBytes);
  const isComplete = loadProgress.loaded >= loadProgress.total && loadProgress.total > 0;

  return (
    <div
      className="min-h-svh w-full bg-[#111111] text-[#f2f2f2] overflow-hidden"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="gallery" />

      <main className="h-svh overflow-hidden bg-[#111111] text-[#f2f2f2]">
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
          cursor={
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f2f2] text-[12px] font-semibold text-[#111111] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
              Drag
            </span>
          }
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-[1448px] px-5 pt-20 sm:pt-28 md:px-8">
            <div>
              <h1 className="text-[clamp(1.65rem,3.6vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em]">
                AWS SBG Gallery.{' '}
                <span className="hidden md:inline text-[#8e8e93]">Scroll or Drag.</span>
                <span className="inline md:hidden text-[#8e8e93]">Swipe to Browse.</span>
              </h1>
              <p className="mt-1.5 text-xs text-[#a1a1aa] md:hidden flex items-center gap-1.5">
                <span aria-hidden="true">&larr;</span>
                <span>Swipe left or right across the screen to explore photos</span>
                <span aria-hidden="true">&rarr;</span>
              </p>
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
      </main>
    </div>
  );
};

export default GalleryPage;
