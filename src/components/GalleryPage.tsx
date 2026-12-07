import React from 'react';
import DockNavbar from './DockNavbar';
import { ArcGallery, type ArcItem } from './ui/arc-gallery';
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
    title: 'Campus Cloud Keynote',
    caption: 'AWS Student Builder Group — Campus Cloud Keynote',
  },
  {
    file: '2.JPG',
    title: 'Cloud Lab Session',
    caption: 'Interactive Hands-on Cloud Lab & Architecture Session',
  },
  {
    file: '3.JPG',
    title: 'Peer Mentoring',
    caption: 'Community Builders Networking & Peer Mentoring',
  },
  {
    file: '5.JPG',
    title: 'Speaker Spotlight',
    caption: 'Student Speaker Spotlight & Certification Guidance',
  },
  {
    file: '6.jpg',
    title: 'VIT Bhopal Workshop',
    caption: 'Full-House Workshop Session at VIT Bhopal',
  },
  {
    file: '8.JPG',
    title: 'Core Organizers',
    caption: 'AWS SBG VITB Core Organizers & Volunteers',
  },
];

const GALLERY_ARC_ITEMS: ArcItem[] = RAW_GALLERY_ITEMS.map((item) => ({
  image: getGalleryMediaUrl(item.file, 'main'),
  title: item.title,
  caption: item.caption,
}));

const GalleryPage: React.FC<GalleryPageProps> = ({ onNavigate }) => {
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
          cursor={
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2f2f2] text-[12px] font-semibold text-[#111111] shadow-[0_16px_36px_-12px_rgba(0,0,0,0.7)]">
              Drag
            </span>
          }
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[1448px] px-5 pt-24 sm:pt-28 md:px-8">
            <h1 className="text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em]">
              AWS SBG Gallery.{' '}
              <span className="text-[#8e8e93] pointer-coarse:hidden">Scroll or Drag.</span>
              <span className="hidden text-[#8e8e93] pointer-coarse:inline">Swipe to Browse.</span>
            </h1>
          </div>
        </ArcGallery>
      </main>
    </div>
  );
};

export default GalleryPage;
