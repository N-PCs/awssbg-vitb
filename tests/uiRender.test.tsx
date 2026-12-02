import React from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import Homepage from '../src/components/homepage';
import About from '../src/components/about';
import DockNavbar from '../src/components/DockNavbar';
import SponsorSection from '../src/components/SponsorSection';
import EventModal from '../src/components/EventModal';
import GalleryModal from '../src/components/GalleryModal';
import RecruitmentPage from '../src/components/RecruitmentPage';
import ManagementPanel from '../src/components/ManagementPanel';
import AnnouncementBanner from '../src/components/AnnouncementBanner';
import { AnnouncementsSettingsTab } from '../src/components/admin/AnnouncementsSettingsTab';
import { EventsAdminTab } from '../src/components/admin/EventsAdminTab';
import { RegistrationsAdminTab } from '../src/components/admin/RegistrationsAdminTab';
import { RecruitmentAdminTab } from '../src/components/admin/RecruitmentAdminTab';
import { SponsorsContactTab } from '../src/components/admin/SponsorsContactTab';
import { fallbackStore } from '../src/lib/fallbackStore';

describe('UI Component Render & Button Wiring Smoke Tests', () => {
  beforeEach(() => {
    fallbackStore.reset();
  });

  it('renders Homepage with Events, Sponsor Section, Contact form, and DockNavbar buttons', () => {
    const settings = fallbackStore.getSettings();
    const events = fallbackStore.getEvents(null);
    const html = renderToString(
      <Homepage
        onNavigate={() => {}}
        events={events}
        settings={settings}
        onSelectEvent={() => {}}
        onOpenGallery={() => {}}
      />
    );
    expect(html).toContain('AWS Student');
    expect(html).toContain('Learn More &amp; Register');
    expect(html).toContain('Sponsor');
    expect(html).toContain('Submit Sponsorship Inquiry');
    expect(html).toContain('Send Message');
    expect(html).toContain('Management Portal');
  });

  it('renders About, RecruitmentPage, GalleryModal, EventModal, and AnnouncementBanner', () => {
    const settings = fallbackStore.getSettings();
    const events = fallbackStore.getEvents(null);

    const aboutHtml = renderToString(<About onNavigate={() => {}} />);
    expect(aboutHtml).toContain('Admin');
    expect(aboutHtml).toContain('Technical Team');
    expect(aboutHtml).toContain('Management Portal');

    const recruitHtml = renderToString(
      <RecruitmentPage settings={settings} onNavigate={() => {}} />
    );
    expect(recruitHtml).toContain('Join the AWS SBG Builder Team');
    expect(recruitHtml).toContain('Submit Application');
    expect(recruitHtml).toContain('Management Portal');

    const galleryHtml = renderToString(<GalleryModal onClose={() => {}} />);
    expect(galleryHtml).toContain('AWS SBG VITB Gallery');

    const dockHtml = renderToString(
      <DockNavbar onNavigate={() => {}} currentPage="home" />
    );
    expect(dockHtml).toContain('Sponsors');
    expect(dockHtml).not.toContain('>Learn<');
    expect(dockHtml).not.toContain('>Portal<');
    expect(dockHtml).toContain('Switch to dark theme');
    const orderedLabels = ['Home', 'About', 'Gallery', 'Join', 'Team', 'Sponsors', 'Connect'];
    const positions = orderedLabels.map((l) => dockHtml.indexOf(`>${l}<`));
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i]).toBeGreaterThan(positions[i - 1]);
    }

    const eventModalHtml = renderToString(
      <EventModal
        event={events[0]}
        settings={settings}
        onClose={() => {}}
        onRegistered={() => {}}
      />
    );
    expect(eventModalHtml).toContain('Proceed to Pass Selection');
    expect(eventModalHtml).toContain('Ticket Status / Lookup');

    const bannerHtml = renderToString(
      <AnnouncementBanner settings={settings} onAction={() => {}} />
    );
    expect(bannerHtml).toContain('AWS SBG VIT Bhopal Core Recruitment');
    expect(bannerHtml).toContain('Recruitment window closes in');
  });

  it('renders SponsorSection with all 4 sponsorship tiers', () => {
    const events = fallbackStore.getEvents(null);
    const html = renderToString(<SponsorSection events={events} />);
    expect(html).toContain('Title Sponsor');
    expect(html).toContain('Track Partner');
    expect(html).toContain('Community Patron');
    expect(html).toContain('In-Kind / Swag Partner');
  });

  it('renders ManagementPanel sign-in screen', () => {
    const settings = fallbackStore.getSettings();
    const html = renderToString(
      <ManagementPanel
        settings={settings}
        onSettingsUpdated={() => {}}
        onEventsUpdated={() => {}}
        onNavigate={() => {}}
      />
    );
    expect(html).toContain('Verifying identity session');

    const admin = fallbackStore.demoSignIn('neelpandeyofficial@gmail.com');
    const events = fallbackStore.getEvents(admin);
    const annHtml = renderToString(
      <AnnouncementsSettingsTab
        actor={admin}
        isSuperAdmin={true}
        announcements={fallbackStore.listAnnouncements(true)}
        roles={fallbackStore.listRoles(admin)}
        settings={settings}
        onSettingsUpdated={(_s) => {}}
        onRefresh={async () => {}}
        onStatus={() => {}}
        onError={() => {}}
      />
    );
    expect(annHtml).toContain('Announcements Manager');
    expect(annHtml).toContain('Add Announcement');

    const evHtml = renderToString(
      <EventsAdminTab
        actor={admin}
        isSuperAdmin={true}
        isTeamLead={false}
        isReadOnly={false}
        events={events}
        onRefresh={async () => {}}
        onEventsUpdated={() => {}}
        onStatus={() => {}}
        onError={() => {}}
      />
    );
    expect(evHtml).toContain('Create Draft Event');
    expect(evHtml).toContain('Edit');

    const regHtml = renderToString(
      <RegistrationsAdminTab
        isSuperAdmin={true}
        isReadOnly={false}
        events={events}
        registrations={[]}
        settings={settings}
        onRefresh={async () => {}}
        onEventsUpdated={() => {}}
        onStatus={() => {}}
        onError={() => {}}
      />
    );
    expect(regHtml).toContain('Export XLSX');
    expect(regHtml).toContain('Set Seats Available');

    const recHtml = renderToString(
      <RecruitmentAdminTab
        isSuperAdmin={true}
        isReadOnly={false}
        applications={[]}
        settings={settings}
        onSettingsUpdated={(_s) => {}}
        onRefresh={async () => {}}
        onStatus={() => {}}
        onError={() => {}}
      />
    );
    expect(recHtml).toContain('Email Templates');
    expect(recHtml).toMatch(/Turn Off Recruitments|Start Recruitments/);

    const spHtml = renderToString(
      <SponsorsContactTab
        isSuperAdmin={true}
        sponsors={[]}
        contacts={[]}
        onRefresh={async () => {}}
        onStatus={() => {}}
        onError={() => {}}
      />
    );
    expect(spHtml).toContain('Sponsor Pipeline');
  });
});
