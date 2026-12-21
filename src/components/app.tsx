import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import Homepage from './homepage';
import ErrorBoundary from './ErrorBoundary';
import IntroSplash, { IntroPhaseContext, type IntroSplashPhase } from './IntroSplash';
import ScrollProgressBar from './ui/scroll-progress-bar';
import GtaHalftoneCursor from './ui/gta-halftone-cursor';
import {
  apiClient,
  cleanAuthParamsFromUrl,
  clearPendingAuthReturn,
  consumePendingAuthReturn,
  extractAuthErrorFromLocation,
  hasAuthCallbackParams,
  readCachedPublicBootstrap,
  savePendingAuthError,
} from '../lib/apiClient';
import { getSupabaseClient } from '../lib/supabaseClient';
import { isVitBhopalEmail } from '../shared/validators';
import { fallbackStore } from '../lib/fallbackStore';
import type {
  AnnouncementRecord,
  EventRecord,
  RecruitmentDomain,
  SystemSettings,
} from '../shared/types';

const CommunityDayPage = lazy(() => import('./CommunityDayPage'));
const About = lazy(() => import('./about'));
const AboutOverviewPage = lazy(() => import('./AboutOverviewPage'));
const RecruitmentPage = lazy(() => import('./RecruitmentPage'));
const ManagementPanel = lazy(() => import('./ManagementPanel'));
const GalleryPage = lazy(() => import('./GalleryPage'));
const ShopPage = lazy(() => import('./ShopPage'));
const EventModal = lazy(() => import('./EventModal'));
const ShopPopup = lazy(() => import('./ShopPopup'));

type PageRoute = 'home' | 'about' | 'overview' | 'recruitment' | 'admin' | 'community-day' | 'gallery' | 'shop';

const SCROLL_TARGETS: Record<string, string> = {
  connect: 'contact',
  contact: 'contact',
  sponsors: 'sponsors',
  events: 'events',
};

function resolvePageFromPath(pathname: string): PageRoute {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (clean === 'overview' || clean === 'about-us') return 'overview';
  if (clean === 'about' || clean === 'team') return 'about';
  if (clean === 'recruitment' || clean === 'join') return 'recruitment';
  if (clean === 'admin' || clean === 'portal') return 'admin';
  if (clean === 'community-day') return 'community-day';
  if (clean === 'gallery') return 'gallery';
  if (clean === 'shop' || clean === 'merch' || clean === 'store') return 'shop';
  return 'home';
}

function AppContent() {
  const initialCache = readCachedPublicBootstrap();
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    resolvePageFromPath(window.location.pathname)
  );
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(() => {
    const clean = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    return SCROLL_TARGETS[clean] || null;
  });

  const [settings, setSettings] = useState<SystemSettings>(
    () => initialCache?.settings || fallbackStore.getSettings()
  );
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(
    () => initialCache?.announcements || fallbackStore.listAnnouncements(false)
  );
  const [events, setEvents] = useState<EventRecord[]>(
    () => initialCache?.events || fallbackStore.getEvents(null)
  );
  const [domains, setDomains] = useState<RecruitmentDomain[]>(
    () => initialCache?.domains || fallbackStore.getRecruitmentDomains()
  );
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [shopPopupDismissed, setShopPopupDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.sessionStorage.getItem('awssbg_shop_popup_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [introPhase, setIntroPhase] = useState<IntroSplashPhase>(() => {
    const initialRoute = resolvePageFromPath(window.location.pathname);
    return initialRoute === 'admin' || (initialRoute === 'home' && hasAuthCallbackParams(window.location))
      ? 'done'
      : 'loading';
  });
  const lenisRef = useRef<Lenis | null>(null);
  const activeCommunityDayEvent =
    events.find((e) => e.category === 'Community Day' || e.slug.includes('community-day')) ||
    events[0] ||
    fallbackStore.getEvents(null)[0];

  const loadPublicData = useCallback(async () => {
    try {
      const boot = await apiClient.getPublicBootstrap();
      setSettings(boot.settings);
      setEvents(boot.events.filter((e) => e.status === 'published'));
      setAnnouncements(boot.announcements);
      if (boot.domains.length > 0) setDomains(boot.domains);
    } catch {
      // Cached or fallback data remains rendered gracefully
    }
  }, []);

  useEffect(() => {
    document.title = currentPage === 'community-day'
      ? 'AWS Student Community Day — VIT Bhopal'
      : currentPage === 'gallery'
        ? 'Gallery — AWS SBG VITB'
        : currentPage === 'shop'
          ? 'Merch Shop — AWS SBG VITB'
          : currentPage === 'overview'
          ? 'About — AWS SBG VITB'
          : currentPage === 'about'
            ? 'Team — AWS SBG VITB'
            : 'AWS SBG - VITB';
  }, [currentPage]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Recover OAuth / Magic Link callbacks if Supabase redirected to "/" instead of "/community-day" or "/admin"
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (resolvePageFromPath(window.location.pathname) !== 'home') return;
    if (!hasAuthCallbackParams(window.location)) return;

    let cancelled = false;
    (async () => {
      const urlErr = extractAuthErrorFromLocation(window.location);
      if (urlErr) savePendingAuthError(urlErr);

      const supabase = getSupabaseClient();
      let sessionEmail = '';
      if (supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          sessionEmail = data.session?.user?.email || '';
        } catch {
          // ignore getSession errors; URL error already captured
        }
      }
      if (cancelled) return;

      const pending = consumePendingAuthReturn();
      const targetPath =
        pending?.path && pending.path !== '/'
          ? pending.path
          : isVitBhopalEmail(sessionEmail) || urlErr
            ? '/community-day'
            : null;

      if (targetPath) {
        if (targetPath === '/community-day') {
          try {
            window.sessionStorage.setItem(
              'cd_post_login_scroll',
              pending?.scrollTarget || 'book-ticket'
            );
          } catch {
            // ignore storage errors
          }
        }
        setIntroPhase('done');
        cleanAuthParamsFromUrl(targetPath);
        setCurrentPage(resolvePageFromPath(targetPath));
      } else {
        cleanAuthParamsFromUrl('/');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize smooth Lenis scrolling & ensure light mode
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Keep browser Back/Forward buttons synchronized with SPA routes
  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Scroll to target section reliably once Home view has mounted
  useEffect(() => {
    if (currentPage !== 'home' || !pendingScrollId) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const targetEl = document.getElementById(pendingScrollId);
        if (targetEl) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(targetEl);
          } else {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        setPendingScrollId(null);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [currentPage, pendingScrollId]);

  const handleNavigation = useCallback(
    (target: string) => {
      clearPendingAuthReturn();
      const normalized = (target || 'home').trim().toLowerCase();

      const sectionId = SCROLL_TARGETS[normalized];
      if (sectionId) {
        if (window.location.pathname !== '/') {
          window.history.pushState({}, '', '/');
        }
        if (currentPage === 'home') {
          const targetEl = document.getElementById(sectionId);
          if (targetEl) {
            if (lenisRef.current) {
              lenisRef.current.scrollTo(targetEl);
            } else {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }
        } else {
          setCurrentPage('home');
          setPendingScrollId(sectionId);
        }
        return;
      }

      const nextPage: PageRoute =
        normalized === 'overview' || normalized === 'about-section'
          ? 'overview'
          : normalized === 'about' || normalized === 'team'
            ? 'about'
            : normalized === 'recruitment' || normalized === 'join'
            ? 'recruitment'
            : normalized === 'admin' || normalized === 'portal'
              ? 'admin'
              : normalized === 'community-day'
                ? 'community-day'
                : normalized === 'gallery'
                  ? 'gallery'
                  : normalized === 'shop' || normalized === 'merch' || normalized === 'store'
                    ? 'shop'
                    : 'home';

      setCurrentPage(nextPage);
      if (nextPage === 'admin') {
        setIntroPhase('done');
      }
      const targetPath = nextPage === 'home' ? '/' : `/${nextPage}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPage]
  );

  if (currentPage === 'community-day') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220]" />}>
        <GtaHalftoneCursor />
        <ScrollProgressBar />
        <CommunityDayPage
          event={activeCommunityDayEvent}
          settings={settings}
          onRegistered={loadPublicData}
          onNavigate={handleNavigation}
        />
      </Suspense>
    );
  }

  return (
    <IntroPhaseContext.Provider value={introPhase}>
      <div className="App min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] transition-colors duration-200">
        <GtaHalftoneCursor />
        <ScrollProgressBar />
        {currentPage !== 'admin' && <IntroSplash onPhaseChange={setIntroPhase} />}

        {currentPage === 'home' && (
          <Homepage
            onNavigate={handleNavigation}
            events={events}
            settings={settings}
            announcements={announcements}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
          />
        )}
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220]" />}>
          {currentPage === 'overview' && <AboutOverviewPage onNavigate={handleNavigation} />}
          {currentPage === 'about' && <About onNavigate={handleNavigation} />}
          {currentPage === 'gallery' && <GalleryPage onNavigate={handleNavigation} />}
          {currentPage === 'shop' && <ShopPage settings={settings} onNavigate={handleNavigation} />}
          {currentPage === 'recruitment' && (
            <RecruitmentPage settings={settings} initialDomains={domains} onNavigate={handleNavigation} />
          )}
          {currentPage === 'admin' && (
            <ManagementPanel
              settings={settings}
              onSettingsUpdated={(s) => {
                setSettings(s);
                loadPublicData();
              }}
              onEventsUpdated={loadPublicData}
              onNavigate={handleNavigation}
            />
          )}

          {selectedEvent && (
            <EventModal
              event={selectedEvent}
              settings={settings}
              onClose={() => setSelectedEvent(null)}
              onRegistered={loadPublicData}
            />
          )}

          {currentPage === 'home' && introPhase === 'done' && !shopPopupDismissed && !selectedEvent && (
            <ShopPopup
              isShopOpen={Boolean(settings.isShopOpen)}
              onGoToShop={() => {
                setShopPopupDismissed(true);
                try {
                  window.sessionStorage.setItem('awssbg_shop_popup_dismissed', '1');
                } catch {
                  // ignore storage errors
                }
                handleNavigation('shop');
              }}
              onDismiss={() => {
                setShopPopupDismissed(true);
                try {
                  window.sessionStorage.setItem('awssbg_shop_popup_dismissed', '1');
                } catch {
                  // ignore storage errors
                }
              }}
            />
          )}
        </Suspense>
      </div>
    </IntroPhaseContext.Provider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;
