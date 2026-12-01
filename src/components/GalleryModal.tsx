import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { getImageUrl } from '../utils/assets';

interface GalleryModalProps {
  onClose: () => void;
}

const GALLERY_ITEMS = [
  { file: '1.JPG', caption: 'AWS Student Builder Group — Campus Cloud Keynote' },
  { file: '2.JPG', caption: 'Interactive Hands-on Cloud Lab & Architecture Session' },
  { file: '3.JPG', caption: 'Community Builders Networking & Peer Mentoring' },
  { file: '4.JPG', caption: 'Technical Team Live AWS Deployment Sprint' },
  { file: '5.JPG', caption: 'Student Speaker Spotlight & Certification Guidance' },
  { file: '6.jpg', caption: 'Full-House Workshop Session at VIT Bhopal' },
  { file: '7.JPG', caption: 'Cloud Hackathon & Architecture Brainstorming' },
  { file: '8.JPG', caption: 'AWS SBG VITB Core Organizers & Volunteers' },
  { file: '9.JPG', caption: 'Closing Ceremony & Swag Distribution' },
  { file: 'IMG_0861.JPG', caption: 'Behind the Scenes — Event Operations & Logistics' },
  { file: 'IMG_0880.JPG', caption: 'Developer Community Showcase' },
  { file: 'IMG_0920.JPG', caption: 'AWS Cloud Club VIT Bhopal Summit Moment' },
];

const GalleryModal: React.FC<GalleryModalProps> = ({ onClose }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const prev = () => setSelectedIdx((i) => (i - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
  const next = () => setSelectedIdx((i) => (i + 1) % GALLERY_ITEMS.length);
  const current = GALLERY_ITEMS[selectedIdx];

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-[#0a0a0a] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f1f1f] bg-[#111]">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#8b5cf6]" />
            <h2 className="text-2xl text-white tracking-wider uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              AWS SBG VITB Gallery
            </h2>
            <span className="text-xs text-[#888] ml-2">
              {selectedIdx + 1} / {GALLERY_ITEMS.length}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close gallery"
            className="p-2 rounded-full bg-[#1a1a1a] text-[#ccc] hover:text-white hover:bg-[#2a2a2a] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-[#050505] flex items-center justify-center h-[52vh] sm:h-[60vh]">
          <img
            src={getImageUrl(current.file)}
            alt={current.caption}
            className="max-h-full max-w-full object-contain"
          />
          <button
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/70 border border-[#2a2a2a] text-white hover:border-[#8b5cf6] transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/70 border border-[#2a2a2a] text-white hover:border-[#8b5cf6] transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/80 border border-[#2a2a2a] px-4 py-1.5 rounded-full text-xs text-[#ddd] font-medium">
            {current.caption}
          </div>
        </div>

        <div className="p-4 bg-[#111] border-t border-[#1f1f1f] flex gap-2.5 overflow-x-auto">
          {GALLERY_ITEMS.map((item, idx) => (
            <button
              key={item.file}
              onClick={() => setSelectedIdx(idx)}
              className={`flex-none w-20 h-14 rounded-lg overflow-hidden border-2 transition ${
                idx === selectedIdx ? 'border-[#8b5cf6] scale-105' : 'border-[#222] opacity-60 hover:opacity-100'
              }`}
            >
              <img src={getImageUrl(item.file)} alt={item.caption} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GalleryModal;
