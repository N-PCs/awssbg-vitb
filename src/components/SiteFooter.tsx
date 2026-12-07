import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface SiteFooterProps {
  onNavigate: (page: string) => void;
}

/**
 * Shared site footer housing primary page links and the Admin / Management Portal entry.
 */
const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#232F3E] dark:bg-[#070B14] border-t border-[#1B2C4E] dark:border-[#1E293B] py-8 px-4 text-center text-[#8A9EBC] text-xs">
      <div className="max-w-7xl mx-auto space-y-3.5">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-semibold text-[#D8E3F2]">
          <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#F8FAFD] transition">
            Home
          </button>
          <button type="button" onClick={() => onNavigate('overview')} className="hover:text-[#F8FAFD] transition">
            About
          </button>
          <button type="button" onClick={() => onNavigate('gallery')} className="hover:text-[#F8FAFD] transition">
            Gallery
          </button>
          <button type="button" onClick={() => onNavigate('events')} className="hover:text-[#F8FAFD] transition">
            Events
          </button>
          <button type="button" onClick={() => onNavigate('recruitment')} className="hover:text-[#F8FAFD] transition">
            Recruitment
          </button>
          <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#F8FAFD] transition">
            Team
          </button>
          <button type="button" onClick={() => onNavigate('sponsors')} className="hover:text-[#F8FAFD] transition">
            Sponsor Us
          </button>
          <button type="button" onClick={() => onNavigate('connect')} className="hover:text-[#F8FAFD] transition">
            Connect
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1B2C4E] hover:bg-[#2B5797] border border-[#8A9EBC]/30 text-[#F8FAFD] font-bold transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#7DA7FF]" />
            <span>Management Portal</span>
          </button>
        </div>
        <p>&copy; {new Date().getFullYear()} AWS Student Builder Group. All rights reserved.</p>
        <p>
          Designed with <span className="text-[#8A9EBC]">&hearts;</span> for cloud enthusiasts.
        </p>
      </div>
    </footer>
  );
};

export default SiteFooter;
