import React, { useState } from 'react';
import { Award, CheckCircle2, Handshake, Send, Sparkles } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import type { EventRecord, SponsorInquiry, SponsorTier } from '../shared/types';
import { SPONSOR_TIERS } from '../shared/validators';

interface SponsorSectionProps {
  events: EventRecord[];
}

const TIER_HIGHLIGHTS: Array<{
  tier: SponsorTier;
  badge: string;
  perks: string[];
}> = [
  {
    tier: 'Title Sponsor',
    badge: 'Flagship Partner',
    perks: ['Co-branded Summit & Hackathons', 'Keynote Speaking Slot', 'Direct Talent Resume Book'],
  },
  {
    tier: 'Track Partner',
    badge: 'Problem Statement & Jury',
    perks: ['Dedicated Hackathon Track', 'API / SDK Workshop Session', 'Campus Booth & Swag'],
  },
  {
    tier: 'Community Patron',
    badge: 'Year-Round Support',
    perks: ['Logo Across Web & Posters', 'Newsletter & Social Spotlight', 'VIP Mentor Access'],
  },
  {
    tier: 'In-Kind / Swag Partner',
    badge: 'Credits, Cloud & Merch',
    perks: ['Cloud Credits / Dev Tools', 'Merchandise & Prize Pool', 'Builder Community Shoutouts'],
  },
];

const SponsorSection: React.FC<SponsorSectionProps> = ({ events }) => {
  const [organizationName, setOrganizationName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [websiteOrLinkedin, setWebsiteOrLinkedin] = useState('');
  const [tier, setTier] = useState<SponsorTier>('Title Sponsor');
  const [budgetRange, setBudgetRange] = useState('');
  const [eventInterest, setEventInterest] = useState('General Club Partnership');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SponsorInquiry | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiClient.submitSponsorInquiry({
        organizationName,
        contactName,
        email,
        phone,
        websiteOrLinkedin,
        tier,
        budgetRange,
        eventInterest,
        message,
      });
      setSubmitted(res);
      setOrganizationName('');
      setContactName('');
      setEmail('');
      setPhone('');
      setWebsiteOrLinkedin('');
      setBudgetRange('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Could not submit sponsorship inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="sponsors" className="py-16 px-6 lg:px-12 bg-[#F8FAFD] relative noise-bg">
      <div className="max-w-7xl mx-auto relative z-10 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="section-tag">Partnerships & Sponsorships</span>
          <h2 className="text-4xl md:text-5xl text-[#1B2C4E] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            Sponsor{" "}
            <span className="text-[#2B5797]">
              AWS SBG VIT Bhopal
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#232F3E]/85">
            Partner with 500+ passionate cloud builders, AI engineers, and student developers at VIT Bhopal through flagship summits, hackathons, and technical bootcamps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TIER_HIGHLIGHTS.map((item) => (
            <button
              key={item.tier}
              type="button"
              onClick={() => setTier(item.tier)}
              className={`text-left p-5 rounded-xl border transition duration-200 ${
                tier === item.tier
                  ? 'bg-[#D8E3F2] border-[#2B5797] shadow-lg shadow-[#2B5797]/15'
                  : 'bg-white border-[#D8E3F2] hover:border-[#8A9EBC]'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#2B5797]/10 text-[#2B5797] border border-[#2B5797]/30">
                  {item.badge}
                </span>
                <Award className={`w-4 h-4 ${tier === item.tier ? 'text-[#2B5797]' : 'text-[#8A9EBC]'}`} />
              </div>
              <h3 className="text-xl text-[#1B2C4E] tracking-wide mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                {item.tier}
              </h3>
              <ul className="space-y-1.5 text-xs text-[#232F3E]/80">
                {item.perks.map((p) => (
                  <li key={p} className="flex items-start gap-1.5">
                    <Sparkles className="w-3 h-3 text-[#2B5797] mt-0.5 flex-none" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>

        <div className="bg-white border border-[#D8E3F2] rounded-2xl p-6 sm:p-8 max-w-4xl mx-auto shadow-sm">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#D8E3F2]">
            <div className="p-2.5 rounded-xl bg-[#D8E3F2]/70 border border-[#8A9EBC]/40 text-[#2B5797]">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-2xl text-[#1B2C4E] tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Reach Out to Sponsor or Collaborate
              </h3>
              <p className="text-xs text-[#232F3E]/75">
                Submit your partnership details below — our PR & Executive Board responds within 24 hours.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="bg-[#F8FAFD] border border-emerald-600/35 rounded-xl p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h4 className="text-lg font-bold text-[#1B2C4E]">Sponsorship Inquiry Received!</h4>
              <p className="text-sm text-[#232F3E]/85">
                Thank you, <span className="text-[#1B2C4E] font-semibold">{submitted.contactName}</span> ({submitted.organizationName}).
                Your reference code is{' '}
                <span className="font-mono text-[#2B5797] font-bold">{submitted.inquiryCode}</span>.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(null)}
                className="px-4 py-2 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Acme Cloud Tech"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="partnerships@company.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Sponsorship Tier *</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as SponsorTier)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                  >
                    {SPONSOR_TIERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Event / Program Interest</label>
                  <select
                    value={eventInterest}
                    onChange={(e) => setEventInterest(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                  >
                    <option value="General Club Partnership">General Club Partnership</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.title}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Estimated Budget / Support</label>
                  <input
                    type="text"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    placeholder="e.g., INR 25,000 / Cloud Credits / Swag"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Website / LinkedIn</label>
                  <input
                    type="url"
                    value={websiteOrLinkedin}
                    onChange={(e) => setWebsiteOrLinkedin(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Collaboration Proposal *</label>
                <textarea
                  rows={3}
                  required
                  minLength={15}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your sponsorship goals, developer relations objectives, or workshop ideas..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-sm text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-50 text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit Sponsorship Inquiry'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default SponsorSection;
