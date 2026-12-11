import React, { useState } from "react";
import DockNavbar from "./DockNavbar";
import SiteFooter from "./SiteFooter";
import SponsorSection from "./SponsorSection";
import AnnouncementBanner from "./AnnouncementBanner";
import LakeWaterRipple from "./LakeWaterRipple";
import { useIntroPhase } from "./IntroSplash";
import { apiClient } from "../lib/apiClient";
import {
  COMMUNITY_DAY_FREE_CAP,
  COMMUNITY_DAY_MAX_CAPACITY,
  COMMUNITY_DAY_PAID_CAP,
  type AnnouncementRecord,
  type EventRecord,
  type SystemSettings,
} from "../shared/types";
import { getEffectiveEventCapacity, resolvePremiumPassPrice } from "../shared/validators";
import { getImageUrl } from "../utils/assets";
import "../styles/homepage.css";

interface HomepageProps {
  onNavigate: (page: string) => void;
  events: EventRecord[];
  settings: SystemSettings;
  announcements?: AnnouncementRecord[];
  onSelectEvent: (event: EventRecord) => void;
}

const SectionDivider: React.FC<{ bgClass?: string }> = ({ bgClass = "bg-[#F8FAFD]" }) => (
  <div className={`w-full ${bgClass}`}>
    <div className="max-w-7xl mx-auto px-6 lg:px-12">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#8A9EBC]/45 to-transparent" />
    </div>
  </div>
);

const SCD_STATS = [
  { label: "Date", value: "24 Dec 2026", sub: "Thursday" },
  { label: "Time", value: "10:00 AM – 5:30 PM", sub: "10 AM Onwards" },
  { label: "Venue", value: "Auditorium AB-1", sub: "VIT Bhopal University" },
  { label: "Audience", value: `${COMMUNITY_DAY_MAX_CAPACITY} Builders`, sub: `${COMMUNITY_DAY_FREE_CAP} Free • ${COMMUNITY_DAY_PAID_CAP} Premium` },
];

const SCD_SCHEDULE = [
  { time: "10:00 – 10:30 AM", session: "Registration & Check-in", tag: "Entry" },
  { time: "10:30 – 11:00 AM", session: "Welcome & Opening Session", tag: "Plenary" },
  { time: "11:00 – 11:45 AM", session: "Keynote Session", tag: "Keynote" },
  { time: "11:45 AM – 12:30 PM", session: "Speaker Session 1", tag: "Talk" },
  { time: "12:30 – 2:00 PM", session: "Lunch Break", tag: "Break" },
  { time: "2:00 – 2:45 PM", session: "Speaker Session 2", tag: "Talk" },
  { time: "2:45 – 3:30 PM", session: "Speaker Session 3", tag: "Talk" },
  { time: "3:30 – 4:15 PM", session: "Panel Discussion", tag: "Panel" },
  { time: "4:15 – 4:30 PM", session: "Tea Break", tag: "Break" },
  { time: "4:30 – 5:00 PM", session: "Closing Remarks & Vote of Thanks", tag: "Plenary" },
  { time: "5:00 – 5:30 PM", session: "Networking & Goodies Distribution", tag: "Networking" },
];

const SCD_PILLARS = [
  { title: "Technology", desc: "Cloud, AI & modern tech explored hands-on." },
  { title: "Innovation", desc: "Student ideas & projects on a real stage." },
  { title: "Industry", desc: "Direct conversations with practitioners." },
  { title: "Creativity", desc: "Design, content & community expression." },
  { title: "Opportunity", desc: "Mentors, learning paths & early-career options." },
];

const Homepage: React.FC<HomepageProps> = ({
  onNavigate,
  events,
  settings,
  announcements = [],
  onSelectEvent,
}) => {
  const introPhase = useIntroPhase();
  const isHeroRevealed = introPhase !== "loading";
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactSubject, setContactSubject] = useState("");
  const [contactBody, setContactBody] = useState("");
  const [contactSent, setContactSent] = useState(false);
  const [contactErr, setContactErr] = useState<string | null>(null);

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="home" />

      <main className="flex-1 text-[#1B2C4E] dark:text-[#E6EEF9] min-w-0">
        <AnnouncementBanner
          settings={settings}
          announcements={announcements}
          onAction={onNavigate}
        />

        {/* ══════════════════════════════════════════════════════════════
            HERO SECTION — AWS Student Community Day Bhopal 2026
        ══════════════════════════════════════════════════════════════ */}
        <section
          id="home"
          className="relative w-full overflow-hidden pt-[4.25rem] sm:pt-[4.5rem] bg-[#F8FAFD] dark:bg-[#0B1220] min-h-[100svh] flex flex-col sm:block sm:min-h-0"
        >
          {/* Top-Left Soft Glacial Corner Swoosh */}
          <svg
            viewBox="0 0 430 320"
            aria-hidden="true"
            className={`absolute top-0 left-0 w-40 sm:w-80 lg:w-[27rem] h-auto pointer-events-none z-10 transition-opacity duration-700 ${isHeroRevealed ? "opacity-100" : "opacity-0"
              }`}
          >
            <defs>
              <pattern id="mughalJaliPattern" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M18 0 L23 13 L36 18 L23 23 L18 36 L13 23 L0 18 L13 13 Z" fill="none" stroke="#1B2C4E" strokeWidth="0.85" />
                <circle cx="18" cy="18" r="4.5" fill="none" stroke="#1B2C4E" strokeWidth="0.7" />
                <path d="M0 0 L9 9 M36 0 L27 9 M0 36 L9 27 M36 36 L27 27" fill="none" stroke="#1B2C4E" strokeWidth="0.65" />
              </pattern>
              <clipPath id="cornerSwooshClip">
                <path d="M0,0 L430,0 C292,54 148,154 0,320 Z" />
              </clipPath>
            </defs>
            <path d="M0,0 L430,0 C292,54 148,154 0,320 Z" className="fill-[#D8E3F2] dark:fill-[#16243D]" fillOpacity="0.68" />
            <path d="M0,0 L285,0 C192,38 96,110 0,225 Z" className="fill-[#8A9EBC] dark:fill-[#2B5797]" fillOpacity="0.2" />
            <rect x="0" y="0" width="430" height="320" fill="url(#mughalJaliPattern)" clipPath="url(#cornerSwooshClip)" opacity="0.05" />
          </svg>

          {/* Top Co-Branding Strip: VIT Bhopal | Student Community Day Bhopal | AWS SBG VIT Bhopal */}
          <div
            className={`relative z-30 max-w-5xl mx-auto px-4 sm:px-8 pt-1 sm:pt-1.5 pb-1 flex items-center justify-between gap-3 sm:gap-6 pointer-events-none select-none transition-all duration-700 delay-200 ${isHeroRevealed ? "opacity-95 translate-y-0" : "opacity-0 -translate-y-1"
              }`}
          >
            {/* Left: VIT Bhopal Logo */}
            <div className="flex items-center justify-start min-w-0">
              <img
                src={getImageUrl("vit-bhopal-logo.png")}
                alt="VIT Bhopal University"
                decoding="async"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                className="h-6 sm:h-9 lg:h-10 w-auto object-contain dark:bg-white/90 dark:px-2 dark:py-0.5 dark:rounded-md"
              />
            </div>

            {/* Center: Bhopal Student Community Day Mark */}
            <div className="flex items-center justify-center gap-2 sm:gap-2.5 shrink-0">
              <div className="flex flex-col items-center leading-none text-[#2B5797] dark:text-[#60A5FA]">
                <svg viewBox="0 0 64 36" className="w-9 sm:w-12 h-auto" aria-hidden="true">
                  <path
                    d="M8 31 V16 M12 31 V12 L14 8 L16 12 V31 M22 31 V20 C22 14 27 10 32 7 C37 10 42 14 42 20 V31 M48 31 V12 L50 8 L52 12 V31 M56 31 V16 M4 31 H60"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M27 31 V23 C27 20 29.5 18 32 18 C34.5 18 37 20 37 23 V31"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <img
                  src="/bhopal.png"
                  alt="Bhopal"
                  decoding="async"
                  className="h-8 sm:h-10 lg:h-11 w-auto object-contain -mt-1 select-none dark:brightness-0 dark:invert"
                />
              </div>
              <span className="h-10 sm:h-12 w-[1.5px] bg-[#1B2C4E]/75 dark:bg-[#93C5FD]/60" aria-hidden="true" />
              <div className="flex flex-col text-left leading-[1.1] text-[#2B5797] dark:text-[#60A5FA]">
                <span
                  className="text-[11px] sm:text-sm italic font-semibold tracking-wide"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Student
                </span>
                <span className="text-[8.5px] sm:text-[10.5px] font-bold tracking-tight">
                  Community
                </span>
                <span className="text-[8.5px] sm:text-[10.5px] font-bold tracking-tight">
                  Day
                </span>
              </div>
            </div>

            {/* Right: AWS Student Builder Group VIT Bhopal */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 min-w-0">
              <svg viewBox="0 0 48 48" className="w-6 h-6 sm:w-8 sm:h-8 shrink-0 text-[#2B5797] dark:text-[#60A5FA]" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  fill="currentColor"
                  d="M14 12 H34 V36 H14 Z M19 17 V31 H29 V17 Z"
                />
                <rect x="17" y="7" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="22.25" y="7" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="27.5" y="7" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="17" y="36" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="22.25" y="36" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="27.5" y="36" width="3.5" height="5" rx="0.6" fill="currentColor" />
                <rect x="9" y="16" width="5" height="3.5" rx="0.6" fill="currentColor" />
                <rect x="9" y="22.25" width="5" height="3.5" rx="0.6" fill="currentColor" />
                <rect x="9" y="28.5" width="5" height="3.5" rx="0.6" fill="currentColor" />
                <rect x="34" y="16" width="5" height="3.5" rx="0.6" fill="currentColor" />
                <rect x="34" y="22.25" width="5" height="3.5" rx="0.6" fill="currentColor" />
                <rect x="34" y="28.5" width="5" height="3.5" rx="0.6" fill="currentColor" />
              </svg>
              <div className="hidden xs:flex sm:flex flex-col text-left leading-[1.15]">
                <span className="text-[9px] sm:text-[11px] font-medium text-[#1B2C4E] dark:text-[#E6EEF9] whitespace-nowrap">
                  AWS Student Builder Group
                </span>
                <span className="text-[8.5px] sm:text-[10.5px] font-extrabold tracking-wide text-[#1B2C4E] dark:text-[#93C5FD] uppercase whitespace-nowrap">
                  VIT BHOPAL
                </span>
              </div>
            </div>
          </div>

          {/* Upper-Right Minimalist Bird Silhouettes */}
          <svg
            viewBox="0 0 180 76"
            aria-hidden="true"
            className={`absolute bottom-[11.5rem] right-4 sm:bottom-auto sm:top-40 sm:right-16 lg:right-24 w-16 sm:w-32 h-auto text-[#1B2C4E] dark:text-[#93C5FD] pointer-events-none select-none z-20 transition-all duration-[1000ms] delay-300 ${isHeroRevealed ? "opacity-30 translate-x-0" : "opacity-0 translate-x-3"
              }`}
          >
            <g className="bird-hover-1">
              <path d="M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <animate attributeName="d" dur="2.8s" repeatCount="indefinite" calcMode="spline" keyTimes="0; 0.3; 0.6; 0.85; 1" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1" values="M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42; M16 32 C22 33, 29 37, 33 42 C37 37, 44 33, 50 32; M14 46 C22 39, 29 37, 33 40 C37 37, 44 39, 52 46; M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42; M14 42 C21 35, 29 36, 33 41 C37 36, 45 35, 52 42" />
              </path>
            </g>
            <g className="bird-hover-2">
              <path d="M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
                <animate attributeName="d" dur="3.2s" begin="-1.1s" repeatCount="indefinite" calcMode="spline" keyTimes="0; 0.3; 0.6; 0.85; 1" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1" values="M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26; M60 19 C64 20, 69 22, 72 26 C75 22, 80 20, 84 19; M58 29 C64 24, 69 22, 72 24 C75 22, 80 24, 86 29; M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26; M58 26 C63 21, 69 21, 72 25 C75 21, 81 21, 86 26" />
              </path>
            </g>
            <g className="bird-hover-3">
              <path d="M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <animate attributeName="d" dur="2.6s" begin="-0.6s" repeatCount="indefinite" calcMode="spline" keyTimes="0; 0.3; 0.6; 0.85; 1" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1" values="M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48; M93 42 C97 43, 101 45, 104 48 C107 45, 111 43, 115 42; M92 50 C97 46, 101 45, 104 46 C107 45, 111 46, 116 50; M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48; M92 48 C96 44, 101 44, 104 47 C107 44, 112 44, 116 48" />
              </path>
            </g>
          </svg>

          {/* Full-Bleed Bhopal Skyline & Water Ripples */}
          <div className="relative order-2 -mt-10 sm:mt-0 sm:order-none sm:absolute sm:inset-x-0 sm:bottom-[5.25rem] lg:bottom-[6.5rem] w-full aspect-[978/562] pointer-events-none z-20 select-none">
            <LakeWaterRipple isRevealed={isHeroRevealed} />
            <div
              className="absolute inset-0 z-10"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 90.8%, transparent 91.5%)",
                maskImage: "linear-gradient(to bottom, black 0%, black 90.8%, transparent 91.5%)",
              }}
            >
              <img
                src={getImageUrl("hero/hero-lake-hills.webp")}
                alt="Bhopal Upper Lake and Hills"
                decoding="async"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                className={`absolute inset-0 w-full h-full object-cover object-bottom transition-all duration-[750ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                  }`}
              />
              <img
                src={getImageUrl("hero/hero-taj-ul-masajid.webp")}
                alt="Taj-ul-Masajid Bhopal"
                decoding="async"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                className={`absolute inset-0 w-full h-full object-cover object-bottom transition-all duration-[750ms] delay-75 ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                  }`}
              />
            </div>
            <div
              className={`absolute inset-0 z-10 pointer-events-none transition-opacity duration-700 ${isHeroRevealed ? "opacity-100" : "opacity-0"
                }`}
              style={{
                clipPath: "inset(90.9% 0 0 0)",
                WebkitMaskImage: "radial-gradient(ellipse 5.4% 3.2% at 33.2% 93.7%, black 52%, transparent 100%)",
                maskImage: "radial-gradient(ellipse 5.4% 3.2% at 33.2% 93.7%, black 52%, transparent 100%)",
              }}
            >
              <img
                src={getImageUrl("hero/hero-lake-hills.webp")}
                alt=""
                aria-hidden="true"
                decoding="async"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                className="absolute inset-0 w-full h-full object-cover object-bottom"
              />
            </div>
            <div className="absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#F8FAFD] dark:from-[#0B1220] to-transparent" />
          </div>

          {/* Centerpiece Typography Composition — Clean Single Primary CTA */}
          <div
            className={`relative z-30 order-1 sm:order-none flex-1 sm:flex-none sm:min-h-[calc(100vh-7.5rem)] flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-6 sm:pt-8 pb-4 sm:pb-36 lg:pb-44 transition-all duration-[850ms] delay-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${isHeroRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              }`}
          >
            <p className="text-[9.5px] sm:text-[11px] font-mono uppercase tracking-[0.16em] sm:tracking-[0.22em] text-[#8A9EBC] dark:text-[#94A3B8] mb-2 sm:mb-4">
              24 Dec 2026 • 10 AM ONWARDS • AUDITORIUM AB-1
            </p>

            {/* AWS Smile Mark */}
            <svg
              viewBox="0 0 120 52"
              className="w-11 sm:w-[4.5rem] h-auto mb-2 sm:mb-4 text-[#1B2C4E] dark:text-[#E6EEF9]"
              aria-hidden="true"
            >
              <text x="60" y="28" textAnchor="middle" fill="currentColor" fontFamily="'Plus Jakarta Sans', system-ui, sans-serif" fontWeight="800" fontSize="30" letterSpacing="-1">
                aws
              </text>
              <path d="M26 36 C46 47, 74 47, 94 37" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M88 34 L96 36.5 L92.5 43.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <h1
              className="font-semibold tracking-[-0.02em] text-[#2B5797] dark:text-[#60A5FA] leading-[1.05] uppercase"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "clamp(1.95rem, 1.5rem + 4vw, 5rem)",
              }}
            >
              AWS Student <br />
              <span className="whitespace-nowrap">Community Day</span>
            </h1>

            {/* Bhopal Heritage Wordmark */}
            <div className="mt-3.5 sm:mt-6 w-full max-w-[23rem] sm:max-w-2xl flex items-center justify-center gap-3 sm:gap-6 px-1 sm:px-2">
              <div className="flex-1 text-center min-w-0">
                <p className="text-[9.5px] sm:text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide whitespace-nowrap">
                  VIT Bhopal
                </p>
                <div className="flex items-center my-1.5 sm:my-2">
                  <span className="h-[1px] flex-1 bg-[#1B2C4E] dark:bg-[#93C5FD]/60" />
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#1B2C4E] dark:bg-[#93C5FD] flex-none" />
                </div>
                <p className="text-[9.5px] sm:text-xs font-medium text-[#2B5797] dark:text-[#60A5FA] tracking-wide whitespace-nowrap">
                  Auditorium AB-1
                </p>
              </div>

              <img
                src="/bhopal.png"
                alt="Bhopal"
                decoding="async"
                className="h-16 sm:h-20 md:h-24 w-auto object-contain px-0.5 sm:px-1 flex-none select-none dark:brightness-0 dark:invert"
              />

              <div className="flex-1 text-center min-w-0">
                <p className="text-[9.5px] sm:text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide whitespace-nowrap">
                  24.12.2026
                </p>
                <div className="flex items-center my-1.5 sm:my-2">
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#1B2C4E] dark:bg-[#93C5FD] flex-none" />
                  <span className="h-[1px] flex-1 bg-[#1B2C4E] dark:bg-[#93C5FD]/60" />
                </div>
                <p className="text-[9.5px] sm:text-xs font-medium text-[#2B5797] dark:text-[#60A5FA] tracking-wide whitespace-nowrap">
                  {COMMUNITY_DAY_MAX_CAPACITY} Builders
                </p>
              </div>
            </div>

            {/* Single Focused Hero CTA */}
            <div className="mt-6 sm:mt-9 flex items-center justify-center">
              <button
                type="button"
                onClick={() => onNavigate("community-day")}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-full bg-[#1B2C4E] dark:bg-[#2B5797] hover:bg-[#2B5797] dark:hover:bg-[#3B82F6] text-[#F8FAFD] text-xs sm:text-sm font-bold uppercase tracking-[0.1em] shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 whitespace-nowrap"
              >
                <span>Register for Event</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </div>
          </div>

          <div className="order-3 sm:order-none h-[2.25rem] sm:h-[5.25rem] lg:h-[6.5rem] w-full pointer-events-none" aria-hidden="true" />
        </section>

        {/* ══════════════════════════════════════════════════════════════
            AWS SCD BHOPAL 2026 — AT A GLANCE & PASSES
        ══════════════════════════════════════════════════════════════ */}
        <section id="events" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2]/55 dark:bg-[#121C2E] relative noise-bg">
          <div className="max-w-7xl mx-auto relative z-10 space-y-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {SCD_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl p-4 sm:p-5 shadow-sm"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#2B5797] dark:text-[#60A5FA]">
                    {stat.label}
                  </p>
                  <p className="text-base sm:text-xl font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#232F3E]/70 dark:text-[#94A3B8] mt-0.5">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className={`grid gap-6 ${events.length <= 1 ? "grid-cols-1 max-w-3xl mx-auto" : "grid-cols-1 md:grid-cols-2"}`}>
              {events.map((ev) => {
                const effectiveCap = getEffectiveEventCapacity(ev);
                const seatsLeft = effectiveCap === 0 ? "Unlimited" : Math.max(0, effectiveCap - ev.currentRegistrations);
                return (
                  <div
                    key={ev.id}
                    className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-6 sm:p-7 rounded-2xl flex flex-col justify-between hover:border-[#2B5797] dark:hover:border-[#60A5FA] shadow-sm transition duration-200"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="inline-block bg-[#D8E3F2]/80 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#8A9EBC]/40 dark:border-[#334A6E]">
                          {ev.category} • {ev.mode}
                        </span>
                        <span className="text-[11px] font-bold text-[#2B5797] dark:text-[#60A5FA]">
                          Free Pass &amp; Premium (₹{resolvePremiumPassPrice(ev)})
                        </span>
                      </div>
                      <h2 className="text-2xl font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">{ev.title}</h2>
                      <p className="text-xs text-[#2B5797] dark:text-[#93C5FD] font-bold mb-3">
                        {new Date(ev.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} | {ev.timeDisplay} • {seatsLeft} seats left
                      </p>
                      <p className="text-sm text-[#232F3E]/85 dark:text-[#CBD5E1] leading-relaxed mb-4">{ev.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (ev.category === "Community Day" || ev.slug.includes("community-day")) {
                          onNavigate("community-day");
                        } else {
                          onSelectEvent(ev);
                        }
                      }}
                      className="w-full sm:w-fit px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <span>
                        {ev.category === "Community Day" || ev.slug.includes("community-day")
                          ? "Book Ticket & Check Status"
                          : "Learn More & Register"}
                      </span>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <SectionDivider bgClass="bg-[#D8E3F2]/55 dark:bg-[#121C2E]" />

        {/* ══════════════════════════════════════════════════════════════
            PROGRAMME SCHEDULE & FIVE PILLARS (CRISP)
        ══════════════════════════════════════════════════════════════ */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#F8FAFD] dark:bg-[#0B1220]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <span className="section-tag mb-1.5 inline-block">Programme</span>
                  <h2 className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    Day Schedule • 24 Dec 2026
                  </h2>
                </div>
                <span className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA]">10:00 AM – 5:30 PM</span>
              </div>
              <div className="divide-y divide-[#D8E3F2] dark:divide-[#243554]">
                {SCD_SCHEDULE.map((item) => (
                  <div key={item.time} className="py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-mono text-[11px] sm:text-xs font-semibold text-[#2B5797] dark:text-[#60A5FA] sm:w-44 flex-none">
                      {item.time}
                    </span>
                    <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] flex-1 min-w-[160px]">
                      {item.session}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#D8E3F2]/70 dark:bg-[#1E293B] text-[#1B2C4E] dark:text-[#CBD5E1]">
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <span className="section-tag inline-block">Five Pillars</span>
              <h2 className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                What the Day Brings
              </h2>
              <div className="space-y-2.5">
                {SCD_PILLARS.map((p) => (
                  <div
                    key={p.title}
                    className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-3.5 shadow-sm"
                  >
                    <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{p.title}</h3>
                    <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-0.5">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <SectionDivider bgClass="bg-[#F8FAFD] dark:bg-[#0B1220]" />

        {/* ══════════════════════════════════════════════════════════════
            SPONSOR SECTION
        ══════════════════════════════════════════════════════════════ */}
        <SponsorSection events={events} />

        <SectionDivider bgClass="bg-[#F8FAFD] dark:bg-[#0B1220]" />

        {/* ══════════════════════════════════════════════════════════════
            CONTACT SECTION
        ══════════════════════════════════════════════════════════════ */}
        <section id="contact" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-12 bg-[#D8E3F2] dark:bg-[#121C2E] relative">
          <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
            <div>
              <span className="section-tag mb-2 block mx-auto">Contact</span>
              <h2 className="text-3xl sm:text-4xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Event Leads &amp; Inquiries
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA] mb-1">Event Leads</h3>
                <p className="text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">Shreyansh Uttam • 7905170950</p>
                <p className="text-xs font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">Navya Gupta • 81711 80217</p>
              </div>
              <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA] mb-1">Email</h3>
                <a href={`mailto:${settings.contactEmail}`} className="text-sm text-[#1B2C4E] dark:text-[#E6EEF9] font-bold hover:underline break-all">
                  {settings.contactEmail}
                </a>
              </div>
              <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA] mb-2">Socials</h3>
                <div className="flex justify-center space-x-4">
                  <a href="https://www.instagram.com/awscloudclub.vitb" aria-label="Instagram" className="text-[#8A9EBC] hover:text-[#2B5797] dark:hover:text-[#60A5FA] transition" target="_blank" rel="noreferrer">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5A4.25 4.25 0 0 0 20.5 16.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.25 5.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" /></svg>
                  </a>
                  <a href="https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/" aria-label="LinkedIn" className="text-[#8A9EBC] hover:text-[#2B5797] dark:hover:text-[#60A5FA] transition" target="_blank" rel="noreferrer">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAFD] dark:bg-[#162238] border border-[#8A9EBC]/45 dark:border-[#243554] rounded-xl p-5 sm:p-6 text-left shadow-sm">
              <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-3">Send Us a Direct Message</h3>
              {contactSent ? (
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-600/30 text-xs text-emerald-800 dark:text-emerald-300 flex flex-wrap justify-between items-center gap-2">
                  <span>Message received! Our team will get back to you soon.</span>
                  <button type="button" onClick={() => setContactSent(false)} className="underline font-semibold">
                    Send another
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setContactErr(null);
                    try {
                      await apiClient.submitContactMessage({
                        fullName: contactName,
                        email: contactEmail,
                        subject: contactSubject,
                        message: contactBody,
                      });
                      setContactSent(true);
                      setContactName("");
                      setContactEmail("");
                      setContactSubject("");
                      setContactBody("");
                    } catch (err: any) {
                      setContactErr(err?.message || "Failed to send message.");
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {contactErr && <p className="sm:col-span-2 text-xs text-red-600 dark:text-red-400">{contactErr}</p>}
                  <input
                    required
                    placeholder="Your Name *"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Your Email *"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Subject *"
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Your Message (10+ characters) *"
                    value={contactBody}
                    onChange={(e) => setContactBody(e.target.value)}
                    className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
                    >
                      Send Message
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        <SiteFooter onNavigate={onNavigate} />
      </main>
    </div>
  );
};

export default Homepage;
