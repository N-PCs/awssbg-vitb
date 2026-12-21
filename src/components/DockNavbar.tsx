import React from "react";
import { useIntroPhase } from "./IntroSplash";
import PillNav, { type PillNavItem } from "./PillNav";

interface DockNavbarProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

const NAV_ITEMS: Array<{ id: string; label: string; href: string; icon: React.ReactNode }> = [
  {
    id: "home",
    label: "Home",
    href: "/",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    id: "overview",
    label: "About",
    href: "/overview",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 16v-4m0-4h.01" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "gallery",
    label: "Gallery",
    href: "/gallery",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M21 15l-5-5L5 21" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "shop",
    label: "Shop",
    href: "/shop",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" />
      </svg>
    ),
  },
  {
    id: "recruitment",
    label: "Join",
    href: "/recruitment",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: "about",
    label: "Team",
    href: "/about",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="7" r="4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 21a7 7 0 0114 0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "sponsors",
    label: "Sponsors",
    href: "#sponsors",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: "connect",
    label: "Connect",
    href: "#contact",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
      </svg>
    ),
  },
];

const PAGE_TO_HREF: Record<string, string> = {
  home: "/",
  overview: "/overview",
  recruitment: "/recruitment",
  about: "/about",
  gallery: "/gallery",
  shop: "/shop",
};

const DockNavbar: React.FC<DockNavbarProps> = ({ onNavigate, currentPage }) => {
  const introPhase = useIntroPhase();

  const isNavbarVisible = introPhase !== "loading";
  const isLogoDocked = introPhase === "done";

  const handleBrandClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onNavigate("home");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const pillItems: PillNavItem[] = NAV_ITEMS.map(({ label, href, icon }) => ({
    label,
    href,
    icon,
  }));

  const activeHref = PAGE_TO_HREF[currentPage] ?? "";

  return (
    <header
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
      className={`fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] sm:w-[92%] max-w-5xl transition-opacity duration-300 ${
        isNavbarVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-center justify-center w-full">
        <div className="flex-1 min-w-0 flex items-center justify-center">
          <PillNav
            logo={
              <div
                data-brand-logo-target="true"
                className={`w-full h-full rounded-full overflow-hidden bg-[#1B2C4E] transition-opacity duration-200 ${
                  isLogoDocked ? "opacity-100" : "opacity-0"
                }`}
              >
                <img
                  src="/favicon.png"
                  alt=""
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>
            }
            logoAlt="AWS Student Builder Group — VIT Bhopal"
            logoHref="/"
            onLogoClick={handleBrandClick}
            items={pillItems}
            activeHref={activeHref}
            onItemClick={(_item, index, event) => {
              event.preventDefault();
              const target = NAV_ITEMS[index];
              if (target) onNavigate(target.id);
            }}
            theme="light"
            layout="split"
            size="md"
            surface="glass"
            itemStyle="pill"
            hoverEffect="fill"
            indicator="dot"
            highlightColor="#1B2C4E"
            highlightTextColor="#F8FAFD"
            intro={false}
            collapse="auto"
            ariaLabel="Primary"
            style={{ "--pn-mark": "36px" } as React.CSSProperties}
          />
        </div>
      </div>
    </header>
  );
};

export default DockNavbar;
