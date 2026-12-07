import React from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  Cloud,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
} from 'lucide-react';
import lakeHills from '../assets/images/hero/hero-lake-hills.webp';
import '../styles/community-day.css';

type PassType = 'free' | 'premium';

interface CommunityDayPageProps {
  onSelectPass?: (pass: PassType) => void;
}

const focusAreas = [
  { number: '01', title: 'Serverless Engineering', detail: 'Build event-driven systems that scale.' },
  { number: '02', title: 'Generative AI on Amazon Bedrock', detail: 'Turn foundation models into useful products.' },
  { number: '03', title: 'DevOps', detail: 'Ship reliable software with modern workflows.' },
  { number: '04', title: 'Cloud Security', detail: 'Design for trust, resilience, and least privilege.' },
];

const speakers = [
  { category: 'AWS Developer Advocates & Community Builders', name: 'Speaker reveal coming soon', session: 'Session title coming soon' },
  { category: 'Industry Cloud Architects & GenAI Practitioners', name: 'Speaker reveal coming soon', session: 'Session title coming soon' },
  { category: 'VIT Bhopal AWS SBG Core Mentors', name: 'Mentor names coming soon', session: 'Session title coming soon' },
];

const faqs = [
  {
    question: 'What should I bring to VIT Bhopal?',
    answer: 'Bring your valid campus or government-issued photo ID and the verified digital ticket sent to you by the organizing team. A laptop is useful for hands-on sessions.',
  },
  {
    question: 'What is the difference between the two passes?',
    answer: 'The Free Pass includes general community entry, keynotes, live demos, and cloud booths. The Premium Pass includes all Free Pass benefits, plus a swag kit, priority seating, and workshop access.',
  },
  {
    question: 'Who can attend the Community Day?',
    answer: 'Students, developers, cloud enthusiasts, and professionals are welcome. This is an in-person event at VIT Bhopal; attendees must follow campus entry requirements.',
  },
  {
    question: "I registered, but haven't received my pass. What should I do?",
    answer: 'Registrations are reviewed manually. Please allow the organizing team time to verify your details, then contact us with your registration name and email if your pass has not arrived.',
  },
];

function CommunityDayPage({ onSelectPass }: CommunityDayPageProps) {
  const pageRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const page = pageRef.current;
    if (
      !page ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const revealTargets = page.querySelectorAll<HTMLElement>('[data-reveal]');
    if (revealTargets.length === 0) return;

    page.classList.add('cd-motion-ready');
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('cd-revealed');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

    revealTargets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      page.classList.remove('cd-motion-ready');
    };
  }, []);

  return (
    <div className="community-day" ref={pageRef}>
      <header className="cd-header">
        <div className="cd-header-inner">
          <a className="cd-back-link" href="/">
            <ArrowLeft aria-hidden="true" size={16} />
            <span>Back to AWS SBG Bhopal</span>
          </a>
          <nav className="cd-nav" aria-label="Event sections">
            <a href="#overview">Overview</a>
            <a href="#focus-areas">Focus Areas</a>
            <a href="#speakers">Speakers</a>
            <a href="#passes">Passes</a>
            <a href="#faq">Verification &amp; FAQ</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="cd-hero" aria-labelledby="event-title">
          <div className="cd-hero-inner">
            <div className="cd-hero-copy">
              <span className="cd-eyebrow"><span className="cd-live-dot" /> Community Day <span aria-hidden="true">•</span> In-Person</span>
              <h1 id="event-title">AWS Cloud<br /><span>Community Day</span></h1>
              <p className="cd-hero-subtitle">Flagship Campus Cloud Summit — Free Pass &amp; Premium Pass (INR 200)</p>
              <p className="cd-hero-description">A full day to learn, build, and connect with the people shaping what comes next in cloud.</p>
              <div className="cd-hero-actions">
                <a className="cd-button cd-button-primary" href="#passes">Select a Pass <ArrowRight aria-hidden="true" size={17} /></a>
                <a className="cd-button cd-button-secondary" href="#overview">View Highlights <ArrowDownRight aria-hidden="true" size={17} /></a>
              </div>
            </div>

            <div className="cd-hero-art" aria-label="Cloud topics and Bhopal's Upper Lake">
              <img className="cd-art-lake" src={lakeHills} alt="Upper Lake and hills in Bhopal" />
              <div className="cd-art-orbit cd-art-orbit-one" />
              <div className="cd-art-orbit cd-art-orbit-two" />
              <div className="cd-art-cloud">
                <Cloud aria-hidden="true" size={53} strokeWidth={1.4} />
                <span>Build in the cloud</span>
              </div>
              <span className="cd-art-node cd-art-node-serverless">Serverless</span>
              <span className="cd-art-node cd-art-node-ai"><Sparkles aria-hidden="true" size={14} /> GenAI</span>
              <span className="cd-art-node cd-art-node-devops">DevOps</span>
              <div className="cd-art-people" aria-hidden="true">
                <span className="cd-art-person cd-art-person-one"><UserRound size={32} strokeWidth={1.5} /></span>
                <span className="cd-art-person cd-art-person-two"><UserRound size={32} strokeWidth={1.5} /></span>
              </div>
              <span className="cd-art-caption">BHOPAL · CITY OF LAKES</span>
            </div>
          </div>

          <div className="cd-summary-grid" aria-label="Event details">
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><CalendarDays aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Schedule</p><h2>24 December 2026</h2><p>10:00 AM – 5:00 PM IST</p></div>
            </article>
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><MapPin aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Venue</p><h2>VIT Bhopal Auditorium &amp; Cloud Labs</h2><p>Technical Domain</p></div>
            </article>
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><Ticket aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Passes</p><h2>Free Pass (₹0) <span className="cd-inline-dot">•</span> Premium Pass (₹200)</h2><p>In-Person Campus Summit</p></div>
            </article>
          </div>
        </section>

        <div className="cd-heritage-divider">
          <div className="cd-hero-heritage" aria-label="AWS Cloud Club, VIT Bhopal; build, learn, innovate together" data-reveal>
            <div>
              <strong>VIT Bhopal</strong>
              <span className="cd-heritage-rule"><i /></span>
              <span>AWS Cloud Club</span>
            </div>
            <span className="cd-heritage-bhopal" lang="hi">भोपाल</span>
            <div>
              <strong>Build • Learn</strong>
              <span className="cd-heritage-rule"><i /></span>
              <span>Innovate Together</span>
            </div>
          </div>
        </div>

        <section className="cd-section cd-overview" id="overview">
          <div className="cd-section-inner">
            <div className="cd-section-heading" data-reveal>
              <p className="cd-kicker">01 / The gathering</p>
              <h2>Cloud is better<br /><span>built together</span></h2>
            </div>
            <div className="cd-overview-copy" data-reveal>
              <p className="cd-lead">A campus full of ideas & one day to bring them to life.</p>
              <p>AWS Cloud Community Day at VIT Bhopal on 24th December 2026 brings together student developers, AWS Community Builders, and cloud architects for a full-day summit covering serverless engineering, Generative AI on Amazon Bedrock, DevOps, and cloud security. Choose between our Free Community Pass or the Premium Pass (INR 200).</p>
              <a className="cd-text-link" href="#focus-areas">Explore the focus areas <ArrowRight aria-hidden="true" size={16} /></a>
            </div>
          </div>
        </section>

        <figure className="cd-lake-divider" aria-label="Upper Lake in Bhopal separates the overview from the focus areas" data-reveal>
          <img src={lakeHills} alt="Bhopal's Upper Lake, with hills and a boat along the shore" />
          <figcaption>Upper Lake · Bhopal</figcaption>
        </figure>

        <section className="cd-section cd-focus-section" id="focus-areas">
          <div className="cd-section-inner">
            <div className="cd-section-topline">
              <div><p className="cd-kicker">02 / What we’ll explore</p><h2>Four tracks<br /><span>Room to go deep</span></h2></div>
              <p>Practical ideas and real conversations across the cloud stack.</p>
            </div>
            <div className="cd-focus-grid">
              {focusAreas.map((area) => (
                <article className="cd-focus-card" key={area.number} data-reveal>
                  <span className="cd-card-number">{area.number}</span>
                  <span className="cd-focus-mark" aria-hidden="true"><Cloud size={18} /></span>
                  <h3>{area.title}</h3>
                  <p>{area.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="cd-section cd-speakers-section" id="speakers">
          <div className="cd-section-inner">
            <div className="cd-section-topline">
              <div><p className="cd-kicker">03 / The people</p><h2>Learn from<br /><span>builders</span></h2></div>
              <p>Meet the practitioners sharing their experience from across the AWS community.</p>
            </div>
            <div className="cd-speaker-grid">
              {speakers.map((speaker, index) => (
                <article className="cd-speaker-card" key={speaker.category} data-reveal>
                  <div className={`cd-speaker-avatar cd-speaker-avatar-${index + 1}`} aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
                  <p className="cd-speaker-category">{speaker.category}</p>
                  <h3>{speaker.name}</h3>
                  <p className="cd-speaker-session">{speaker.session}</p>
                  <span className="cd-speaker-edit">Speaker details to be announced</span>
                </article>
              ))}
            </div>

            <div className="cd-highlights" data-reveal>
              <div className="cd-highlights-heading">
                <p className="cd-kicker">A day well spent</p>
                <h3>Made for curious minds.</h3>
              </div>
              <ul>
                <li><Check aria-hidden="true" size={17} /><span><strong>Choose your pass.</strong> Free community entry or Premium with a swag kit, priority seating, and workshop access.</span></li>
                <li><Check aria-hidden="true" size={17} /><span><strong>See ideas in action.</strong> Keynotes, live serverless &amp; GenAI demos, and hands-on cloud booths.</span></li>
                <li><Check aria-hidden="true" size={17} /><span><strong>Leave with a verified ticket.</strong> Receive your digital ticket and PDF pass after admin verification.</span></li>
              </ul>
            </div>
          </div>
        </section>

        <section className="cd-section cd-passes-section" id="passes">
          <div className="cd-section-inner">
            <div className="cd-pass-intro" data-reveal>
              <p className="cd-kicker">04 / Your invitation</p>
              <h2>Pick your pass<br /><span>Be part of the day</span></h2>
              <p>Both passes bring you into the community. Choose the experience that’s right for you.</p>
            </div>
            <div className="cd-pass-grid">
              <article className="cd-pass-card" data-reveal>
                <div className="cd-pass-card-top"><span className="cd-pass-label">The community pass</span><span className="cd-pass-icon"><Ticket aria-hidden="true" size={20} /></span></div>
                <h3>Free Pass</h3>
                <p className="cd-pass-price">₹0 <span> / attendee</span></p>
                <p className="cd-pass-description">Everything you need to be part of the conversation.</p>
                <ul className="cd-pass-benefits">
                  <li><Check aria-hidden="true" size={16} /> General Community Entry</li>
                  <li><Check aria-hidden="true" size={16} /> Keynotes &amp; Live Demos</li>
                  <li><Check aria-hidden="true" size={16} /> Cloud Booths</li>
                </ul>
                <button
                  className="cd-button cd-button-outline"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onSelectPass?.('free')}
                >
                  Register Free Pass <ArrowRight aria-hidden="true" size={17} />
                </button>
              </article>

              <article className="cd-pass-card cd-pass-card-featured" data-reveal>
                <span className="cd-featured-label">More to take away</span>
                <div className="cd-pass-card-top"><span className="cd-pass-label">The all-access pass</span><span className="cd-pass-icon"><Sparkles aria-hidden="true" size={20} /></span></div>
                <h3>Premium Pass</h3>
                <p className="cd-pass-price">₹200 <span> / attendee</span></p>
                <p className="cd-pass-description">A little extra access, and something to take home.</p>
                <ul className="cd-pass-benefits">
                  <li><Check aria-hidden="true" size={16} /> Everything in Free Pass</li>
                  <li><Check aria-hidden="true" size={16} /> Community Swag Kit</li>
                  <li><Check aria-hidden="true" size={16} /> Priority Seating</li>
                  <li><Check aria-hidden="true" size={16} /> Workshop Access</li>
                </ul>
                <button
                  className="cd-button cd-button-primary"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onSelectPass?.('premium')}
                >
                  Get Premium Pass (₹200) <ArrowRight aria-hidden="true" size={17} />
                </button>
              </article>
            </div>
            <p className="cd-registration-note"><ShieldCheck aria-hidden="true" size={16} /> Passes are issued after the organizing team verifies your registration.</p>
          </div>
        </section>

        <section className="cd-section cd-faq-section" id="faq">
          <div className="cd-section-inner cd-faq-layout">
            <div className="cd-faq-intro">
              <p className="cd-kicker">05 / Good to know</p>
              <h2>Ticket verification<br /><span>&amp; FAQs.</span></h2>
              <div className="cd-verification-note">
                <ShieldCheck aria-hidden="true" size={22} />
                <p><strong>A note on verification</strong>Because this is a static event page, registrations are processed and verified manually by the organizing team. Your Verified Digital Ticket and PDF Pass will be sent after admin verification.</p>
              </div>
              <p className="cd-contact-prompt">
                Still have a question?{' '}
                <a href="/#contact">
                  Contact the organizing team <ArrowRight aria-hidden="true" size={14} />
                </a>
              </p>
            </div>
            <div className="cd-faq-list">
              {faqs.map((faq, index) => (
                <details className="cd-faq-item" key={faq.question} open={index === 0}>
                  <summary><span className="cd-faq-index">{String(index + 1).padStart(2, '0')}</span><span>{faq.question}</span><span className="cd-faq-toggle" aria-hidden="true" /></summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="cd-footer">
        <div className="cd-footer-inner">
          <div className="cd-footer-brand"><span className="cd-footer-monogram">AWS</span><div><strong>AWS Student Builder Groups</strong><span>VIT Bhopal</span></div></div>
          <p>24 Dec 2026 <span aria-hidden="true">·</span> Built for the cloud community.</p>
          <a href="/">AWS SBG Bhopal <ArrowUpRight aria-hidden="true" size={15} /></a>
        </div>
      </footer>
    </div>
  );
}

export default CommunityDayPage;
