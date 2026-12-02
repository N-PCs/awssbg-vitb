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
    <div className="fixed inset-0 z-50 bg-[#1B2C4E]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-[#F8FAFD] border border-[#8A9EBC]/50 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8E3F2] bg-[#D8E3F2]/60">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#2B5797]" />
            <h2 className="text-2xl text-[#1B2C4E] tracking-wider uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              AWS SBG VITB Gallery
            </h2>
            <span className="text-xs text-[#2B5797] font-semibold ml-2">
              {selectedIdx + 1} / {GALLERY_ITEMS.length}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close gallery"
            className="p-2 rounded-full bg-white border border-[#D8E3F2] text-[#1B2C4E] hover:text-[#2B5797] hover:border-[#2B5797] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-[#232F3E] flex items-center justify-center h-[52vh] sm:h-[60vh]">
          <img
            src={getImageUrl(current.file)}
            alt={current.caption}
            className="max-h-full max-w-full object-contain"
          />
          <button
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#F8FAFD]/90 border border-[#D8E3F2] text-[#1B2C4E] hover:border-[#2B5797] hover:text-[#2B5797] transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#F8FAFD]/90 border border-[#D8E3F2] text-[#1B2C4E] hover:border-[#2B5797] hover:text-[#2B5797] transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#1B2C4E]/90 border border-[#8A9EBC]/40 px-4 py-1.5 rounded-full text-xs text-[#F8FAFD] font-medium">
            {current.caption}
          </div>
        </div>

        <div className="p-4 bg-[#D8E3F2]/55 border-t border-[#D8E3F2] flex gap-2.5 overflow-x-auto">
          {GALLERY_ITEMS.map((item, idx) => (
            <button
              key={item.file}
              onClick={() => setSelectedIdx(idx)}
              className={`flex-none w-20 h-14 rounded-lg overflow-hidden border-2 transition ${
                idx === selectedIdx ? 'border-[#2B5797] scale-105' : 'border-[#8A9EBC]/40 opacity-65 hover:opacity-100'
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
