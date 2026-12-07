import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import Homepage from './homepage';
import ErrorBoundary from './ErrorBoundary';
import IntroSplash, { IntroPhaseContext, type IntroSplashPhase } from './IntroSplash';
import { apiClient, readCachedPublicBootstrap } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import { ThemeProvider } from '../lib/theme';
import type {
  AnnouncementRecord,
  EventRecord,
  RecruitmentDomain,
  SystemSettings,
} from '../shared/types';

const CommunityDayPage = lazy(() => import('./CommunityDayPage'));
const About = lazy(() => import('./about'));
const RecruitmentPage = lazy(() => import('./RecruitmentPage'));
const ManagementPanel = lazy(() => import('./ManagementPanel'));
const GalleryModal = lazy(() => import('./GalleryModal'));
const EventModal = lazy(() => import('./EventModal'));

type PageRoute = 'home' | 'about' | 'recruitment' | 'admin' | 'community-day';

const SCROLL_TARGETS: Record<string, string> = {
  overview: 'about',
  'about-section': 'about',
  topics: 'explore-cloud',
  connect: 'contact',
  contact: 'contact',
  sponsors: 'sponsors',
  events: 'events',
};

function resolvePageFromPath(pathname: string): PageRoute {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (clean === 'about' || clean === 'team') return 'about';
  if (clean === 'recruitment' || clean === 'join') return 'recruitment';
  if (clean === 'admin' || clean === 'portal') return 'admin';
  if (clean === 'community-day') return 'community-day';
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
  const [showGallery, setShowGallery] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [communityDayPass, setCommunityDayPass] = useState<'free' | 'premium' | null>(null);
  const [communityDayEvent] = useState<EventRecord | null>(() => {
    const event = fallbackStore.getEvents(null).find((candidate) =>
      candidate.slug === 'aws-student-community-day-vitb'
    );
    if (!event) return null;

    return {
      ...event,
      title: 'AWS Cloud Community Day',
      tagline: 'Flagship Campus Cloud Summit — Free Pass & Premium Pass (INR 200)',
      category: 'Community Day',
      startDate: '2026-12-24T00:00:00.000Z',
      endDate: '2026-12-24T12:00:00.000Z',
      timeDisplay: '10:00 AM - 5:00 PM IST',
      venue: 'VIT Bhopal Auditorium & Cloud Labs',
      mode: 'In-Person',
      speaker: 'AWS Developer Advocates, Community Builders, and VIT Bhopal AWS SBG mentors',
      speakersList: [
        'AWS Developer Advocates & Community Builders',
        'Industry Cloud Architects & GenAI Practitioners',
        'VIT Bhopal AWS SBG Core Mentors',
      ],
      highlights: [
        'Free Community Pass and Premium Pass with swag, priority seating, and workshop access',
        'Keynotes, live serverless and GenAI demos, and hands-on cloud booths',
        'Verified digital ticket and PDF pass after admin verification',
      ],
      description:
        'AWS Cloud Community Day at VIT Bhopal brings together student developers, AWS Community Builders, and cloud architects for a full-day summit.',
      longBio:
        'AWS Cloud Community Day at VIT Bhopal on 24th December 2026 brings together student developers, AWS Community Builders, and cloud architects for a full-day summit covering serverless engineering, Generative AI on Amazon Bedrock, DevOps, and cloud security. Choose between our Free Community Pass or the Premium Pass (INR 200).',
      maxCapacity: 0,
      currentRegistrations: 0,
      registrationDeadline: '2026-12-23T18:29:59.000Z',
      isRegistrationOpen: true,
      registrationFee: 0,
    };
  });
  const [introPhase, setIntroPhase] = useState<IntroSplashPhase>('loading');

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
      ? 'AWS Cloud Community Day — VIT Bhopal'
      : 'AWS SBG - VITB';
  }, [currentPage]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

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
        document.getElementById(pendingScrollId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      const normalized = (target || 'home').trim().toLowerCase();

      if (normalized === 'gallery') {
        setShowGallery(true);
        return;
      }

      const sectionId = SCROLL_TARGETS[normalized];
      if (sectionId) {
        if (window.location.pathname !== '/') {
          window.history.pushState({}, '', '/');
        }
        if (currentPage === 'home') {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          setCurrentPage('home');
          setPendingScrollId(sectionId);
        }
        return;
      }

      const nextPage: PageRoute =
        normalized === 'about' || normalized === 'team'
          ? 'about'
          : normalized === 'recruitment' || normalized === 'join'
            ? 'recruitment'
            : normalized === 'admin' || normalized === 'portal'
              ? 'admin'
              : normalized === 'community-day'
                ? 'community-day'
                : 'home';

      setCurrentPage(nextPage);
      const targetPath = nextPage === 'home' ? '/' : `/${nextPage}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentPage]
  );

  if (currentPage === 'community-day') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220]" />}>
        <CommunityDayPage onSelectPass={setCommunityDayPass} />
        {communityDayPass && communityDayEvent && (
          <EventModal
            event={communityDayEvent}
            settings={settings}
            initialTab="register"
            initialPass={communityDayPass}
            passOptions={[
              {
                id: 'free',
                label: 'Free Pass',
                amountInr: 0,
                description: 'General community entry, keynotes, live demos, and cloud booths.',
              },
              {
                id: 'premium',
                label: 'Premium Pass',
                amountInr: 200,
                description: 'Everything in Free, plus a swag kit, priority seating, and workshop access.',
              },
            ]}
            registrationPreview
            onClose={() => setCommunityDayPass(null)}
            onRegistered={() => {}}
          />
        )}
      </Suspense>
    );
  }

  return (
    <IntroPhaseContext.Provider value={introPhase}>
      <div className="App min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] transition-colors duration-200">
        <IntroSplash onPhaseChange={setIntroPhase} />

        {currentPage === 'home' && (
          <Homepage
            onNavigate={handleNavigation}
            events={events}
            settings={settings}
            announcements={announcements}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
            onOpenGallery={() => setShowGallery(true)}
          />
        )}
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220]" />}>
          {currentPage === 'about' && <About onNavigate={handleNavigation} />}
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

          {showGallery && <GalleryModal onClose={() => setShowGallery(false)} />}

          {selectedEvent && (
            <EventModal
              event={selectedEvent}
              settings={settings}
              onClose={() => setSelectedEvent(null)}
              onRegistered={loadPublicData}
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
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
