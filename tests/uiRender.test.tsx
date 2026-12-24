import React from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import Homepage from '../src/components/homepage';
import CommunityDayPage from '../src/components/CommunityDayPage';
import About from '../src/components/about';
import DockNavbar from '../src/components/DockNavbar';
import SponsorSection from '../src/components/SponsorSection';
import EventModal from '../src/components/EventModal';
import TicketPassCard from '../src/components/TicketPassCard';
import GalleryPage from '../src/components/GalleryPage';
import AboutOverviewPage from '../src/components/AboutOverviewPage';
import RecruitmentPage from '../src/components/RecruitmentPage';
import ManagementPanel from '../src/components/ManagementPanel';
import AnnouncementBanner from '../src/components/AnnouncementBanner';
import { AnnouncementsSettingsTab } from '../src/components/admin/AnnouncementsSettingsTab';
import { EventsAdminTab } from '../src/components/admin/EventsAdminTab';
import { RegistrationsAdminTab } from '../src/components/admin/RegistrationsAdminTab';
import { RecruitmentAdminTab } from '../src/components/admin/RecruitmentAdminTab';
import { SponsorsContactTab } from '../src/components/admin/SponsorsContactTab';
import { AnalyticsAdminTab } from '../src/components/admin/AnalyticsAdminTab';
import { ShopAdminTab } from '../src/components/admin/ShopAdminTab';
import ShopPage from '../src/components/ShopPage';
import { fallbackStore } from '../src/lib/fallbackStore';

const stripComments = (html: string) => html.replace(/<!-- -->/g, '');

describe('UI Component Render & Button Wiring Smoke Tests', () => {
  beforeEach(() => {
    fallbackStore.reset();
  });

  it('renders Homepage with Events, Sponsor Section, Contact form, and DockNavbar buttons', () => {
    const settings = fallbackStore.getSettings();
    const events = fallbackStore.getEvents(null);
    const html = stripComments(
      renderToString(
        <Homepage
          onNavigate={() => { }}
          events={events}
          settings={settings}
          onSelectEvent={() => { }}
        />
      )
    );
    expect(html).toContain('AWS Student');
    expect(html).toContain('Community Day');
    expect(html).toContain('₹249');
    expect(html).toContain('SHOP MERCH');
    expect(html).toContain('Book Ticket &amp; Check Status');
    expect(html).toContain('Sponsor');
    expect(html).toContain('Submit Sponsorship Inquiry');
    expect(html).toContain('Send Message');
    expect(html).toContain('Management Portal');
    expect(html).toContain('/bhopal.png');
    expect(html).not.toContain('Explore Domains');
    expect(html).not.toContain('Join Core Team');
  });

  it('renders the dedicated Community Day page with auth gate, booking, verification, ₹249 pricing, and 350 capacity', () => {
    const events = fallbackStore.getEvents(null);
    const settings = fallbackStore.getSettings();
    const html = stripComments(renderToString(<CommunityDayPage event={events[0]} settings={settings} />));
    expect(html).toContain('AWS Student');
    expect(html).toContain('Community Day');
    expect(html).toContain('24 Dec 2026');
    expect(html).toContain('Auditorium AB-1');
    expect(html).toContain('AWS Desk Mat');
    expect(html).toContain('Tote Bag');
    expect(html).toContain('goodies/tote-bag.png');
    expect(html).toContain('goodies/keychain.png');
    expect(html).toContain('Mouse Pad');
    expect(html).toContain('Digital Credly Certificate');
    expect(html).toContain('Pick your pass');
    expect(html).toContain('Come to learn.');
    expect(html).toContain('Leave with the loot.');
    expect(html).toContain('Proceed to Book Your Pass');
    expect(html).not.toContain('Varsity Jacket');
    expect(html).not.toContain('Buffet Coupon');
    expect(html).toContain('@vitbhopal.ac.in');
    expect(html).toContain('Book Your Community Day Pass');
    expect(html).toContain('My Registered Pass &amp; Status Lookup');
    expect(html).not.toContain('Free Pass Verification');
    expect(html).toContain('Register Free Pass');
    expect(html).toContain('Get Premium Pass (₹249)');
    expect(html).toContain('350 of 350 seats left');
    expect(html).toContain('250 passes');
    expect(html).toContain('Contact the organizing team');
    expect(html).toContain('href="/"');
    expect(html).toContain('class="cd-heritage-divider"');
    expect(html).toContain('/bhopal.png');
    expect(html).toContain('Upper Lake in Bhopal separates the overview from the pass goodies');
    expect(html).toContain('class="cd-art-photo"');
    expect(html).toContain('20261008_143538.webp');
    expect(html).toContain('Jatin Mehrotra');
    expect(html).toContain('Vaibhav Shukla');
    expect(html).toContain('linkedin.com');
    expect(html).not.toContain('Mentor sessions');

    const fullHtml = stripComments(
      renderToString(
        <CommunityDayPage
          event={{ ...events[0], currentRegistrations: 350, maxCapacity: 350 }}
          settings={settings}
        />
      )
    );
    expect(fullHtml).toContain('0 of 350 seats left');
  });

  it('renders distinct ordinary Free Pass and designed Premium Pass tickets', () => {
    const settings = fallbackStore.getSettings();
    const events = fallbackStore.getEvents(null);
    const freeReg = fallbackStore.registerForEvent({
      eventId: events[0].id,
      registrationMode: 'individual',
      passType: 'free',
      fullName: 'Free Attendee',
      regNumber: '24BCE10001',
      email: 'free.attendee@vitbhopal.ac.in',
      phone: '9876543210',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Hosteller',
    }).registration;
    const paidReg = fallbackStore.registerForEvent({
      eventId: events[0].id,
      registrationMode: 'individual',
      passType: 'paid',
      paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/proof.png',
      transactionRef: 'UTR123456789',
      fullName: 'Premium Attendee',
      regNumber: '24BCE10002',
      email: 'premium.attendee@vitbhopal.ac.in',
      phone: '9876543211',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Day Scholar',
    }).registration;

    const freeHtml = renderToString(<TicketPassCard registration={freeReg} settings={settings} />);
    const paidHtml = renderToString(<TicketPassCard registration={paidReg} settings={settings} />);

    expect(freeHtml).toContain('Free Pass (Standard)');
    expect(freeHtml).toContain('ON HOLD');
    expect(freeHtml).toContain('Download Pass PDF');

    expect(paidHtml).toContain('Premium All-Access Pass');
    expect(paidHtml).toContain('Priority Seating');
    expect(paidHtml).toContain('Swag Kit');
    expect(paidHtml).toContain('INR 249');
    expect(paidHtml).toContain('ON HOLD');
    expect(paidHtml).toContain('Download Premium Ticket');
  });

  it('renders About, AboutOverviewPage, RecruitmentPage, GalleryPage, EventModal, and AnnouncementBanner', () => {
    const settings = fallbackStore.getSettings();
    const events = fallbackStore.getEvents(null);

    const aboutHtml = renderToString(<About onNavigate={() => { }} />);
    expect(aboutHtml).toContain('Admin');
    expect(aboutHtml).toContain('Technical Team');
    expect(aboutHtml).toContain('Management Portal');

    const recruitHtml = renderToString(
      <RecruitmentPage settings={settings} onNavigate={() => { }} />
    );
    expect(recruitHtml).toContain('Join the AWS SBG Builder Team');
    expect(recruitHtml).toContain('Submit Application');
    expect(recruitHtml).toContain('Management Portal');

    const closedRecruitHtml = renderToString(
      <RecruitmentPage settings={{ ...settings, isHiringOpen: false }} onNavigate={() => { }} />
    );
    expect(closedRecruitHtml).toContain('RECRUITMENT CURRENTLY CLOSED');
    expect(closedRecruitHtml).toContain('Applications Closed');
    expect(closedRecruitHtml).not.toContain('>Open<');
    expect(closedRecruitHtml).not.toContain('HIRING OPEN');

    const galleryHtml = renderToString(<GalleryPage onNavigate={() => { }} />);
    expect(galleryHtml).toContain('Gallery');

    const overviewHtml = renderToString(<AboutOverviewPage onNavigate={() => { }} />);
    expect(overviewHtml).toContain('Cloud Infrastructure');

    const dockHtml = renderToString(
      <DockNavbar onNavigate={() => { }} currentPage="home" />
    );
    expect(dockHtml).toContain('Sponsors');
    expect(dockHtml).not.toContain('>Learn<');
    expect(dockHtml).not.toContain('>Portal<');
    expect(dockHtml).not.toContain('Switch to dark theme');
    const orderedLabels = ['Home', 'About', 'Gallery', 'Shop', 'Join', 'Team', 'Sponsors', 'Connect'];
    const positions = orderedLabels.map((l) => dockHtml.indexOf(`>${l}<`));
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i]).toBeGreaterThan(positions[i - 1]);
    }

    const eventModalHtml = renderToString(
      <EventModal
        event={events[0]}
        settings={settings}
        onClose={() => { }}
        onRegistered={() => { }}
      />
    );
    expect(eventModalHtml).toContain('Proceed to Pass Selection');
    expect(eventModalHtml).toContain('Check Ticket Status');

    const freeModalHtml = renderToString(
      <EventModal
        event={events[0]}
        settings={settings}
        initialTab="register"
        onClose={() => { }}
        onRegistered={() => { }}
      />
    );
    expect(freeModalHtml).toContain('Free Pass (₹0) — No Payment Required');
    expect(freeModalHtml).not.toContain('Free Pass Verification');
    expect(freeModalHtml).toContain('Confirm Free Pass Registration');

    const fullModalHtml = stripComments(
      renderToString(
        <EventModal
          event={{ ...events[0], currentRegistrations: 350, maxCapacity: 350 }}
          settings={settings}
          initialTab="register"
          onClose={() => { }}
          onRegistered={() => { }}
        />
      )
    );
    expect(fullModalHtml).toContain('Registrations Closed — All 350 combined seats');

    const communityDayModalHtml = renderToString(
      <EventModal
        event={events[0]}
        settings={settings}
        initialTab="register"
        initialPass="premium"
        passOptions={[
          { id: 'free', label: 'Free Pass', amountInr: 0, description: 'Community entry.' },
          { id: 'premium', label: 'Premium Pass', amountInr: 179, description: 'Includes workshop access.' },
        ]}
        registrationPreview
        onClose={() => { }}
        onRegistered={() => { }}
      />
    );
    expect(communityDayModalHtml).toContain('Free Pass');
    expect(communityDayModalHtml).toContain('Premium Pass');
    expect(communityDayModalHtml).toContain('Payment screenshot preview');
    expect(communityDayModalHtml).toContain('/qr.jpeg');
    expect(communityDayModalHtml).toContain('Official Email *');
    expect(communityDayModalHtml).toContain('Static form preview only');
    expect(communityDayModalHtml).toContain('Preview Premium Pass (₹179)');

    const bannerHtml = renderToString(
      <AnnouncementBanner settings={settings} onAction={() => { }} />
    );
    expect(bannerHtml).toContain('Official AWS SBG');
    expect(bannerHtml).toContain('Merch Drop');
    expect(bannerHtml).toContain('Shop Our Merch');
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
        onSettingsUpdated={() => { }}
        onEventsUpdated={() => { }}
        onNavigate={() => { }}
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
        onSettingsUpdated={(_s) => { }}
        onRefresh={async () => { }}
        onStatus={() => { }}
        onError={() => { }}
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
        onRefresh={async () => { }}
        onEventsUpdated={() => { }}
        onStatus={() => { }}
        onError={() => { }}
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
        onRefresh={async () => { }}
        onEventsUpdated={() => { }}
        onStatus={() => { }}
        onError={() => { }}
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
        onSettingsUpdated={(_s) => { }}
        onRefresh={async () => { }}
        onStatus={() => { }}
        onError={() => { }}
      />
    );
    expect(recHtml).toContain('Email Templates');
    expect(recHtml).toMatch(/Turn Off Recruitments|Start Recruitments/);

    const spHtml = renderToString(
      <SponsorsContactTab
        isSuperAdmin={true}
        sponsors={[]}
        contacts={[]}
        onRefresh={async () => { }}
        onStatus={() => { }}
        onError={() => { }}
      />
    );
    expect(spHtml).toContain('Sponsor Pipeline');

    const analyticsHtml = renderToString(
      <AnalyticsAdminTab
        events={events}
        registrations={[]}
        premiumQueue={[]}
        premiumPrice={249}
      />
    );
    expect(analyticsHtml).toContain('Seat Capacity Mix');
    expect(analyticsHtml).toContain('Verification Status Breakdown');
    expect(analyticsHtml).toContain('Revenue &amp; Pipeline Snapshot');
    expect(analyticsHtml).toContain('24-Hour Registration Activity Heatmap');
    expect(analyticsHtml).toContain('Data Quality &amp; Integrity');

    const shopClosedHtml = renderToString(
      <ShopPage settings={{ ...settings, isShopOpen: false }} onNavigate={() => { }} />
    );
    expect(shopClosedHtml).toContain('Shop Our');
    expect(shopClosedHtml).toContain('AWS Builder Combo');
    expect(shopClosedHtml).toContain('₹399');
    expect(shopClosedHtml).toContain('₹420');
    expect(shopClosedHtml).toContain('Save ₹21');
    expect(shopClosedHtml).toContain('Sold Out');
    expect(shopClosedHtml).toContain('AWS Desk Mat');
    expect(shopClosedHtml).toContain('₹300');
    expect(shopClosedHtml).toContain('AWS Keychain (New)');
    expect(shopClosedHtml).toContain('₹50');
    expect(shopClosedHtml).toContain('AWS Keychain (Old)');
    expect(shopClosedHtml).toContain('/goodies/keychain.png');
    expect(shopClosedHtml).toContain('/goodies/keychain-old.jpg');
    expect(shopClosedHtml).toContain('/goodies/notepad.jpg');
    expect(shopClosedHtml).toContain('/goodies/paper-bag.jpg');
    expect(shopClosedHtml).toContain('/goodies/pen.jpg');
    expect(shopClosedHtml).toContain('₹25');
    expect(shopClosedHtml).toContain('₹20');
    expect(shopClosedHtml).not.toContain('tote-bag.png');
    expect(shopClosedHtml).not.toContain('Tote Bag');
    expect(shopClosedHtml).not.toContain('keychain.jpeg');
    expect(shopClosedHtml).not.toContain('AWS Varsity Jacket');
    expect(shopClosedHtml).not.toContain('38%');
    expect(shopClosedHtml).not.toContain('qr.jpeg');
    expect(shopClosedHtml).not.toContain('Open Order Form');
    expect(shopClosedHtml).not.toContain('Sign in with Google');
    expect(shopClosedHtml).toContain('shop-letter-section');
    expect(shopClosedHtml).toContain('SHOP OUR MERCHANDISE');
    expect(shopClosedHtml).not.toContain('Reserve');
    expect(shopClosedHtml).toContain('Opens on Event Day');

    const shopAdminHtml = renderToString(
      <ShopAdminTab
        isSuperAdmin={true}
        isReadOnly={false}
        settings={{ ...settings, isShopOpen: false }}
        orders={[
          {
            id: 'ord-1',
            orderCode: 'AWSSBG-SHOP-TEST01',
            fullName: 'Aarav Sharma',
            email: 'aarav@vitbhopal.ac.in',
            regNumber: '24BCE10303',
            itemId: 'aws-builder-combo,aws-pen',
            itemName: 'AWS Builder Combo, AWS Pen ×2',
            items: [
              { itemId: 'aws-builder-combo', itemName: 'AWS Builder Combo', quantity: 1, unitPriceInr: 399, lineTotalInr: 399 },
              { itemId: 'aws-pen', itemName: 'AWS Pen', quantity: 2, unitPriceInr: 20, lineTotalInr: 40 },
            ],
            quantity: 3,
            size: '',
            unitPriceInr: 0,
            totalInr: 439,
            transactionRef: 'UTRDUPE001',
            paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/p1.png',
            paymentProofPublicId: 'p1',
            status: 'confirmed',
            notes: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: 'ord-2',
            orderCode: 'AWSSBG-SHOP-TEST02',
            fullName: 'Diya Patel',
            email: 'diya@vitbhopal.ac.in',
            regNumber: '24BCE10304',
            itemId: 'aws-keychain',
            itemName: 'AWS Keychain (New)',
            items: [
              { itemId: 'aws-keychain', itemName: 'AWS Keychain (New)', quantity: 1, unitPriceInr: 50, lineTotalInr: 50 },
            ],
            quantity: 1,
            size: '',
            unitPriceInr: 50,
            totalInr: 50,
            transactionRef: 'UTRDUPE001',
            paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/p2.png',
            paymentProofPublicId: 'p2',
            status: 'pending',
            notes: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]}
        onSettingsUpdated={() => { }}
        onRefresh={async () => { }}
        onStatus={() => { }}
        onError={() => { }}
      />
    );
    expect(shopAdminHtml).toContain('Turn ON Shop Orders');
    expect(shopAdminHtml).toContain('Verified Revenue');
    expect(shopAdminHtml).toContain('₹439');
    expect(shopAdminHtml).toContain('₹489');
    expect(stripComments(shopAdminHtml)).toContain('3 units');
    expect(shopAdminHtml).toContain('Duplicate UTR');
    expect(shopAdminHtml).toContain('Export Shop XLSX');
    expect(stripComments(shopAdminHtml)).toContain('1 / 5');
    expect(stripComments(shopAdminHtml)).toContain('0 / 10');
    expect(stripComments(shopAdminHtml)).toContain('1 / 10');

    const shopOpenHtml = renderToString(
      <ShopPage settings={{ ...settings, isShopOpen: true }} onNavigate={() => { }} />
    );
    expect(shopOpenHtml).toContain('Shop Live');
    expect(shopOpenHtml).toContain('Buy Combo · ₹399');
    expect(stripComments(shopOpenHtml)).toContain('5 / 5 left');
    expect(stripComments(shopOpenHtml)).toContain('10 left');
    expect(shopOpenHtml).toContain('Buy Now · ₹300');
    expect(shopOpenHtml).toContain('Buy Now · ₹50');
    expect(shopOpenHtml).toContain('Buy Now · ₹25');
    expect(shopOpenHtml).toContain('Buy Now · ₹20');
    expect(shopOpenHtml).toContain('Sold Out');
    expect(shopOpenHtml).toContain('my-orders-section');
    expect(shopOpenHtml).toContain('Sign In to Track Orders');
    expect(shopOpenHtml).not.toContain('tote-bag.png');
  });

  it('renders Join Premium Queue and live waiting count when Premium Pass is closed and Premium Queue is launched', () => {
    const events = fallbackStore.getEvents(null);
    const settings = {
      ...fallbackStore.getSettings(),
      isPremiumPassOpen: false,
      isPremiumQueueOpen: true,
    };
    const html = stripComments(renderToString(<CommunityDayPage event={events[0]} settings={settings} />));
    expect(html).toContain('Join Premium Queue');
    expect(html).toContain('in the Premium Queue ready to pay along with you');

    const soldOutSettings = {
      ...fallbackStore.getSettings(),
      isPremiumPassOpen: false,
      isFreePassOpen: false,
      isPremiumQueueOpen: false,
    };
    const soldOutHtml = stripComments(
      renderToString(<CommunityDayPage event={events[0]} settings={soldOutSettings} />)
    );
    expect(soldOutHtml).toContain('Premium Pass Sold Out');
    expect(soldOutHtml).toContain('Free Pass Sold Out');
    expect(soldOutHtml).not.toContain('closed by administrators');
  });
});
