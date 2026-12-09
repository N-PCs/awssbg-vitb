import React from 'react';
import { Heart, Lock } from 'lucide-react';
import HalftoneWordmarkFooter, { type FooterColumn } from './ui/halftone-wordmark-footer';

interface SiteFooterProps {
  onNavigate: (page: string) => void;
}

/**
 * Shared site footer powered by HalftoneWordmarkFooter for awsvitb,
 * housing navigation links, social links, N-PCs & tech team credit, and the discreet Management Portal lock icon.
 */
const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const columns: FooterColumn[] = [
    {
      title: 'Explore',
      links: [
        { label: 'Home', onClick: () => onNavigate('home') },
        { label: 'About', onClick: () => onNavigate('overview') },
        { label: 'Gallery', onClick: () => onNavigate('gallery') },
        { label: 'Events', onClick: () => onNavigate('events') },
      ],
    },
    {
      title: 'Community',
      links: [
        { label: 'Recruitment', onClick: () => onNavigate('recruitment') },
        { label: 'Team', onClick: () => onNavigate('about') },
        { label: 'Sponsor Us', onClick: () => onNavigate('sponsors') },
        { label: 'Connect', onClick: () => onNavigate('connect') },
      ],
    },
    {
      title: 'Socials',
      links: [
        {
          label: 'Instagram',
          href: 'https://www.instagram.com/awsbuilders.vitb/',
          external: true,
        },
        {
          label: 'LinkedIn',
          href: 'https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy',
          external: true,
        },
        {
          label: 'Meetup',
          href: 'https://www.meetup.com/aws-sbg-at-vellore-institute-of-technology-bhopal/',
          external: true,
        },
      ],
    },
  ];

  return (
    <HalftoneWordmarkFooter
      wordmark="awsvitb"
      label="AWS Student Builder Group"
      logoSrc="/favicon.png"
      meta={`©${new Date().getFullYear()} · VIT Bhopal University`}
      columns={columns}
      preset="cobalt"
      palette={{
        background: '#0F1A2E',
        ink: '#F8FAFD',
        warm: '#60A5FA',
      }}
      height="clamp(440px, 52vw, 540px)"
      dotGap={5}
      radius={85}
      crop={0.08}
      fontWeight={900}
      bottomLeft={
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span>Made with</span>
          <Heart className="w-3.5 h-3.5 text-[#A855F7] fill-[#A855F7]" aria-label="love" />
          <span>by</span>
          <a
            href="https://github.com/N-PCs"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-current/40 underline-offset-4 hover:opacity-100 font-semibold"
          >
            N-PCs
          </a>
          <span>and the tech team</span>
        </span>
      }
      bottomRight={
        <button
          type="button"
          onClick={() => onNavigate('admin')}
          aria-label="Management Portal"
          title="Management Portal"
          className="p-1 text-[#E6EEF9]/20 hover:text-[#E6EEF9]/75 transition-colors"
        >
          <Lock className="w-3 h-3" />
        </button>
      }
    />
  );
};

export default SiteFooter;
