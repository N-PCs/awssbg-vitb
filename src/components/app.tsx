import React, { Suspense, lazy, useEffect, useState } from 'react';
import Homepage from './homepage';
import IntroSplash, { IntroPhaseContext, type IntroSplashPhase } from './IntroSplash';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import type { AnnouncementRecord, EventRecord, SystemSettings } from '../shared/types';

const About = lazy(() => import('./about'));
const RecruitmentPage = lazy(() => import('./RecruitmentPage'));
const ManagementPanel = lazy(() => import('./ManagementPanel'));
const GalleryModal = lazy(() => import('./GalleryModal'));
const EventModal = lazy(() => import('./EventModal'));

function App() {
  const [currentPage, setCurrentPage] = useState<string>(() => {
    const path = window.location.pathname.replace(/^\//, '').toLowerCase();
    if (['about', 'recruitment', 'admin'].includes(path)) return path;
    return 'home';
  });
  const [settings, setSettings] = useState<SystemSettings>(() => fallbackStore.getSettings());
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(() =>
    fallbackStore.listAnnouncements(false)
  );
  const [events, setEvents] = useState<EventRecord[]>(() => fallbackStore.getEvents(null));
  const [showGallery, setShowGallery] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [introPhase, setIntroPhase] = useState<IntroSplashPhase>('loading');

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    loadPublicData();
  }, []);

  const loadPublicData = async () => {
    try {
      const [s, evs, anns] = await Promise.all([
        apiClient.getSettings(),
        apiClient.getEvents(),
        apiClient.listAnnouncements(false),
      ]);
      setSettings(s);
      setEvents(evs.filter((e) => e.status === 'published'));
      setAnnouncements(anns);
    } catch {
      // Fallback store already initialized
    }
  };

  const handleNavigation = (page: string) => {
    if (page === 'gallery') {
      setShowGallery(true);
      return;
    }
    if (page === 'topics') {
      setCurrentPage('home');
      setTimeout(() => {
        document.getElementById('explore-cloud')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (page === 'connect') {
      setCurrentPage('home');
      setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (page === 'sponsors') {
      setCurrentPage('home');
      setTimeout(() => {
        document.getElementById('sponsors')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (page === 'events') {
      setCurrentPage('home');
      setTimeout(() => {
        document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }

    setCurrentPage(page);
    const targetPath = page === 'home' ? '/' : `/${page}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo(0, 0);
  };

  return (
    <IntroPhaseContext.Provider value={introPhase}>
      <div className="App">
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
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFD]" />}>
          {currentPage === 'about' && <About onNavigate={handleNavigation} />}
          {currentPage === 'recruitment' && (
            <RecruitmentPage settings={settings} onNavigate={handleNavigation} />
          )}
          {currentPage === 'admin' && (
            <ManagementPanel
              settings={settings}
              onSettingsUpdated={setSettings}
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

export default App;
