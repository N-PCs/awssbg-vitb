import React, { useState, useEffect } from "react";
import BrandLogo from "./BrandLogo";
import { useIntroPhase } from "./IntroSplash";

interface DockNavbarProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

const DockNavbar: React.FC<DockNavbarProps> = ({ onNavigate, currentPage }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const introPhase = useIntroPhase();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const navItems = [
    {
      id: "home",
      label: "Home",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
        </svg>
      ),
    },
    {
      id: "about",
      label: "Team",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="7" r="4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 21a7 7 0 0114 0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "gallery",
      label: "Gallery",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 15l-5-5L5 21" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "learn",
      label: "Learn",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
        </svg>
      ),
      submenu: [
        { label: "Domains & AWS Topics", action: () => onNavigate("topics") },
        { label: "Team Directory", action: () => onNavigate("about") },
        { label: "Join Core Team", action: () => onNavigate("recruitment") },
      ],
    },
    {
      id: "connect",
      label: "Connect",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
        </svg>
      )
    },
    {
      id: "admin",
      label: "Portal",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
        </svg>
      )
    },
  ];

  const isNavbarVisible = introPhase !== 'loading';
  const isLogoDocked = introPhase === 'done';

  const handleBrandClick = () => {
    onNavigate('home');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <header
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] sm:w-[90%] max-w-5xl rounded-full border transition-[opacity,background-color,border-color,box-shadow] duration-500 ${
          scrolled
            ? 'border-[#8A9EBC]/60 bg-[#F8FAFD]/95 shadow-lg shadow-[#1B2C4E]/10'
            : 'border-[#D8E3F2] bg-[#F8FAFD]/85 shadow-sm shadow-[#1B2C4E]/5'
        } ${
          isNavbarVisible
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        } backdrop-blur-md`}
      >
        <div className="flex items-center justify-between h-14 px-3.5 sm:px-5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 cursor-pointer group" onClick={handleBrandClick}>
            <div
              data-brand-logo-target="true"
              className={`w-9 h-9 sm:w-10 sm:h-10 flex-none rounded-full overflow-hidden bg-[#1B2C4E] border border-[#2B5797]/40 shadow-[0_4px_12px_rgba(27,44,78,0.18)] group-hover:border-[#2B5797] group-hover:shadow-[0_6px_16px_rgba(43,87,151,0.28)] transition-[border-color,box-shadow] duration-300 ${
                isLogoDocked ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <BrandLogo className="w-full h-full" />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="text-[#1B2C4E] font-semibold text-[11.5px] sm:text-[14px] tracking-[-0.01em] leading-tight whitespace-nowrap truncate"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                AWS Student Builder Group
              </span>
              <span
                className="text-[#2B5797] font-medium text-[9px] sm:text-[11px] tracking-[0.14em] uppercase leading-tight mt-0.5 whitespace-nowrap"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                VIT BHOPAL
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <div key={item.id} className="relative group">
                <button
                  onClick={() => {
                    if (item.submenu) {
                      setActiveMenu(activeMenu === item.id ? null : item.id);
                    } else {
                      onNavigate(item.id);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition duration-150 ${
                    currentPage === item.id
                      ? "bg-[#1B2C4E] text-[#F8FAFD] shadow-sm"
                      : "text-[#232F3E]/75 hover:text-[#1B2C4E] hover:bg-[#D8E3F2]/70"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.submenu && (
                    <svg className="w-3 h-3 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  )}
                </button>
                {item.submenu && activeMenu === item.id && (
                  <div
                    className="absolute right-0 top-full mt-2 bg-[#F8FAFD] border border-[#D8E3F2] rounded-xl py-2 w-48 shadow-xl shadow-[#1B2C4E]/15 z-50"
                    onMouseLeave={() => setActiveMenu(null)}
                  >
                    <div className="px-3 py-1 text-[10px] font-bold text-[#8A9EBC] uppercase tracking-wider border-b border-[#D8E3F2] mb-1">
                      {item.label}
                    </div>
                    {item.submenu.map((sub) => (
                      <button
                        key={sub.label}
                        onClick={() => {
                          sub.action();
                          setActiveMenu(null);
                        }}
                        className="block w-full text-left px-3 py-1.5 text-xs text-[#1B2C4E] hover:bg-[#D8E3F2]/70 hover:text-[#2B5797] transition duration-150 font-medium"
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="md:hidden flex items-center">
            <button
              className="text-[#1B2C4E] focus:outline-none p-1"
              onClick={toggleMobileMenu}
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Panel */}
        {isMobileMenuOpen && (
          <div className="absolute top-16 left-0 right-0 bg-[#F8FAFD]/95 backdrop-blur-md border border-[#D8E3F2] rounded-2xl shadow-xl shadow-[#1B2C4E]/15 p-4 md:hidden flex flex-col gap-2 z-50">
            {navItems.map((item) => (
              <div key={item.id} className="w-full">
                <button
                  onClick={() => {
                    if (item.submenu) {
                      setActiveMenu(activeMenu === item.id ? null : item.id);
                    } else {
                      onNavigate(item.id);
                      setIsMobileMenuOpen(false);
                    }
                  }}
                  className={`flex items-center gap-2 text-sm font-semibold py-2 px-3 rounded-lg w-full text-left transition duration-150 ${
                    currentPage === item.id
                      ? "bg-[#1B2C4E] text-[#F8FAFD]"
                      : "text-[#232F3E] hover:bg-[#D8E3F2]/60 hover:text-[#1B2C4E]"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.submenu && (
                    <svg className={`w-3.5 h-3.5 ml-auto transition-transform ${activeMenu === item.id ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  )}
                </button>
                {item.submenu && activeMenu === item.id && (
                  <div className="ml-6 mt-1 space-y-1 border-l border-[#D8E3F2] pl-3">
                    {item.submenu.map((sub) => (
                      <button
                        key={sub.label}
                        onClick={() => {
                          sub.action();
                          setActiveMenu(null);
                          setIsMobileMenuOpen(false);
                        }}
                        className="block text-xs text-[#232F3E]/80 hover:text-[#2B5797] py-2 w-full text-left font-medium"
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </header>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden bg-[#1B2C4E]/30 backdrop-blur-[2px]"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
};

export default DockNavbar;
