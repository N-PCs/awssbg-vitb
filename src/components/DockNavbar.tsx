import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { useIntroPhase } from "./IntroSplash";
import { useTheme } from "../lib/theme";

interface DockNavbarProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

const DockNavbar: React.FC<DockNavbarProps> = ({ onNavigate, currentPage }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const introPhase = useIntroPhase();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  const navItems = [
    {
      id: "home",
      label: "Home",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
        </svg>
      ),
    },
    {
      id: "overview",
      label: "About",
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
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 15l-5-5L5 21" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "recruitment",
      label: "Join",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
        </svg>
      ),
    },
    {
      id: "about",
      label: "Team",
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
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      ),
    },
    {
      id: "connect",
      label: "Connect",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
        </svg>
      ),
    },
  ];

  const isNavbarVisible = introPhase !== "loading";
  const isLogoDocked = introPhase === "done";

  const handleBrandClick = () => {
    onNavigate("home");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      <header
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
        className={`fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] sm:w-[92%] max-w-5xl rounded-full border transition-[opacity,background-color,border-color,box-shadow] duration-300 ${
          scrolled
            ? "border-[#8A9EBC]/60 dark:border-[#334A6E] bg-[#F8FAFD]/95 dark:bg-[#0F172A]/95 shadow-lg shadow-[#1B2C4E]/10 dark:shadow-black/40"
            : "border-[#D8E3F2] dark:border-[#243554] bg-[#F8FAFD]/90 dark:bg-[#0F172A]/85 shadow-sm shadow-[#1B2C4E]/5 dark:shadow-black/25"
        } ${
          isNavbarVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        } backdrop-blur-md`}
      >
        <div className="flex items-center justify-between h-14 px-3.5 sm:px-5 gap-2">
          <button
            type="button"
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group text-left min-w-0"
            onClick={handleBrandClick}
          >
            <div
              data-brand-logo-target="true"
              className={`w-9 h-9 sm:w-10 sm:h-10 flex-none rounded-full overflow-hidden bg-[#1B2C4E] border border-[#2B5797]/40 shadow-[0_4px_12px_rgba(27,44,78,0.18)] group-hover:border-[#2B5797] group-hover:shadow-[0_6px_16px_rgba(43,87,151,0.28)] transition-[border-color,box-shadow] duration-300 ${
                isLogoDocked ? "opacity-100" : "opacity-0"
              }`}
            >
              <BrandLogo className="w-full h-full" />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="text-[#1B2C4E] dark:text-[#E6EEF9] font-semibold text-[11.5px] sm:text-[14px] tracking-[-0.01em] leading-tight whitespace-nowrap truncate"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                AWS Student Builder Group
              </span>
              <span
                className="text-[#2B5797] dark:text-[#60A5FA] font-medium text-[9px] sm:text-[11px] tracking-[0.14em] uppercase leading-tight mt-0.5 whitespace-nowrap"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                VIT BHOPAL
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 flex-none" aria-label="Primary">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={currentPage === item.id ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition duration-150 ${
                  currentPage === item.id
                    ? "bg-[#1B2C4E] dark:bg-[#2B5797] text-[#F8FAFD] shadow-sm"
                    : "text-[#232F3E]/80 dark:text-[#CBD5E1] hover:text-[#1B2C4E] dark:hover:text-white hover:bg-[#D8E3F2]/70 dark:hover:bg-[#1E293B]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={theme === "dark"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="ml-1 p-2 rounded-full border border-[#D8E3F2] dark:border-[#334A6E] bg-white/80 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#FBBF24] hover:border-[#2B5797] dark:hover:border-[#60A5FA] transition"
            >
              {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </nav>

          {/* Mobile Controls */}
          <div className="lg:hidden flex items-center gap-1.5 flex-none">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={theme === "dark"}
              className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-[#D8E3F2] dark:border-[#334A6E] bg-white/80 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#FBBF24]"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#1B2C4E] dark:text-[#E6EEF9] hover:bg-[#D8E3F2]/50 dark:hover:bg-[#1E293B] focus:outline-none"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle mobile menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Panel */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="absolute top-16 left-0 right-0 bg-[#F8FAFD]/98 dark:bg-[#0F172A]/98 backdrop-blur-md border border-[#D8E3F2] dark:border-[#243554] rounded-2xl shadow-xl shadow-[#1B2C4E]/15 dark:shadow-black/50 p-3 lg:hidden flex flex-col gap-1 z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={currentPage === item.id ? "page" : undefined}
                onClick={() => {
                  onNavigate(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2.5 text-sm font-semibold py-3 px-3.5 rounded-xl w-full text-left transition duration-150 ${
                  currentPage === item.id
                    ? "bg-[#1B2C4E] dark:bg-[#2B5797] text-[#F8FAFD]"
                    : "text-[#232F3E] dark:text-[#E6EEF9] hover:bg-[#D8E3F2]/60 dark:hover:bg-[#1E293B]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        )}
      </header>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-[#1B2C4E]/35 dark:bg-black/60 backdrop-blur-[2px]"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
};

export default DockNavbar;
