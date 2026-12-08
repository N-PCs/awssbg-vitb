"use client";

import * as React from "react";

function cn(...classes: Array<string | undefined | false | null>) {
  return classes.filter(Boolean).join(" ");
}

export interface SocialCardProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Platform or profile name shown at the bottom of the card */
  name: string;
  /** Optional secondary line, e.g. a handle or follower count */
  subtitle?: string;
  /** Tailwind background classes for the card, e.g. "bg-gradient-to-br from-sky-400 to-blue-600" */
  gradient?: string;
  /** Tailwind text color classes for the title */
  textColor?: string;
  /** Tailwind background classes for the small icon tile */
  iconBg?: string;
  /** Large logo rendered blurred in the background */
  largeLogo: React.ReactNode;
  /** Small logo rendered in the icon tile */
  smallLogo: React.ReactNode;
}

export const SocialCard = React.forwardRef<HTMLButtonElement, SocialCardProps>(
  (
    {
      name,
      subtitle,
      gradient = "bg-gradient-to-br from-neutral-800 to-neutral-950",
      textColor = "text-white",
      iconBg = "bg-white/15",
      largeLogo,
      smallLogo,
      className,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={subtitle ? `${name}, ${subtitle}` : name}
        className={cn(
          "group relative flex aspect-[34/35] w-full max-w-[340px] flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl p-3 sm:p-6 text-left",
          "shadow-md ring-1 ring-black/5 transition-[transform,box-shadow] duration-300 ease-out",
          "hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5797] focus-visible:ring-offset-2",
          "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          gradient,
          className
        )}
        {...props}
      >
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -bottom-4 -right-4 size-[110px] sm:-bottom-10 sm:-right-10 sm:size-[260px] opacity-20 blur-sm transition-transform duration-500 ease-out group-hover:scale-110 group-hover:rotate-6 motion-reduce:transition-none [&_svg]:size-full",
            textColor
          )}
        >
          {largeLogo}
        </div>

        <div
          aria-hidden
          className={cn(
            "relative z-10 flex size-9 items-center justify-center rounded-xl backdrop-blur-sm [&_svg]:size-5 sm:size-16 sm:rounded-2xl sm:[&_svg]:size-9",
            iconBg,
            textColor
          )}
        >
          {smallLogo}
        </div>

        <div className={cn("relative z-10 min-w-0", textColor)}>
          <p className="text-sm sm:text-3xl font-semibold tracking-tight leading-tight truncate">{name}</p>
          {subtitle && <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-sm opacity-80 truncate">{subtitle}</p>}
        </div>
      </button>
    );
  }
);
SocialCard.displayName = "SocialCard";

export const InstagramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export const LinkedInIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
  </svg>
);

export const MeetupIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.8 18.6c-.9-.1-1.3-.9-1.2-1.9.1-1 .6-2.7.9-4 .4-1.5.5-2.6-.4-3.3-.7-.5-1.7-.4-2.5.1-.6.4-1.1 1-1.5 1.7-.1-1.2-.5-2.1-1.4-2.5-.9-.4-2-.2-2.8.4-.5.4-.9.9-1.3 1.5l.3-1.6c.1-.7-.3-1.3-1-1.4-.7-.1-1.3.3-1.5 1L5.2 17.5c-.2.8.3 1.5 1.1 1.7.8.1 1.5-.4 1.7-1.2l1-4.6c.2-.9.8-2 1.6-2.4.4-.2.8-.1 1 .2.2.4.2 1.1 0 1.8l-.8 3.6c-.2.8.3 1.5 1.1 1.7.8.1 1.5-.4 1.7-1.2l.8-3.8c.2-.9.8-2 1.6-2.4.4-.2.8-.1 1 .2.2.4.2 1.1 0 1.8l-.8 3.5c-.3 1.6.4 3.2 2 3.5 1.5.3 2.9-.5 3.3-1.9.2-.7-.2-1.4-.9-1.5-.4-.1-.6.1-.8 0Z" />
  </svg>
);

export default SocialCard;
