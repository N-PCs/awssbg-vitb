import React, { useEffect, useState } from 'react';
import Homepage from './homepage';
import CommunityDayPage from './CommunityDayPage';
import About from './about';
import RecruitmentPage from './RecruitmentPage';
import ManagementPanel from './ManagementPanel';
import GalleryModal from './GalleryModal';
import EventModal from './EventModal';
import IntroSplash, { IntroPhaseContext, type IntroSplashPhase } from './IntroSplash';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import type { AnnouncementRecord, EventRecord, SystemSettings } from '../shared/types';

function App() {
  const [currentPage, setCurrentPage] = useState<string>(() => {
    const path = window.location.pathname.replace(/^\//, '').toLowerCase();
    if (['about', 'recruitment', 'admin'].includes(path)) return path;
    if (path === 'sbg') return 'home';
    if (path === 'community-day') return 'community-day';
    return 'home';
  });
  const [settings, setSettings] = useState<SystemSettings>(() => fallbackStore.getSettings());
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(() =>
    fallbackStore.listAnnouncements(false)
  );
  const [events, setEvents] = useState<EventRecord[]>(() => fallbackStore.getEvents(null));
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

  useEffect(() => {
    document.title = currentPage === 'community-day'
      ? 'AWS Cloud Community Day — VIT Bhopal'
      : 'AWS SBG - VITB';
  }, [currentPage]);

  useEffect(() => {
    if (currentPage === 'community-day') return;
    document.documentElement.classList.remove('dark');
    loadPublicData();
  }, [currentPage]);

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

  if (currentPage === 'community-day') {
    return (
      <>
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
      </>
    );
  }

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
      </div>
    </IntroPhaseContext.Provider>
  );
}

export default App;
