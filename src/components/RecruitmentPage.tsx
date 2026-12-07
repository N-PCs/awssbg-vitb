import React, { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Send, Upload } from 'lucide-react';
import DockNavbar from './DockNavbar';
import SiteFooter from './SiteFooter';
import { formatCountdown } from './AnnouncementBanner';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import type {
  ActiveDomain,
  ApplicationRecord,
  RecruitmentDomain,
  SystemSettings,
} from '../shared/types';

interface RecruitmentPageProps {
  settings: SystemSettings;
  initialDomains?: RecruitmentDomain[];
  onNavigate: (page: string) => void;
}

const inputCls =
  'w-full px-3 py-2.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] dark:focus:border-[#60A5FA] focus:outline-none';

const RecruitmentPage: React.FC<RecruitmentPageProps> = ({
  settings,
  initialDomains,
  onNavigate,
}) => {
  const [domains, setDomains] = useState<RecruitmentDomain[]>(() =>
    initialDomains && initialDomains.length > 0 ? initialDomains : fallbackStore.getRecruitmentDomains()
  );
  const [primaryTeam, setPrimaryTeam] = useState<ActiveDomain>('Technical');
  const [secondaryTeam, setSecondaryTeam] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [yearSemester, setYearSemester] = useState('2nd Year');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [statementOfPurpose, setStatementOfPurpose] = useState('');
  const [domainAnswers, setDomainAnswers] = useState<Record<string, string>>({});
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ApplicationRecord | null>(null);
  const [countdown, setCountdown] = useState<string | null>(() =>
    formatCountdown(settings.hiringDeadline)
  );

  useEffect(() => {
    apiClient
      .getRecruitmentDomains()
      .then((list) => {
        if (list.length > 0) setDomains(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCountdown(formatCountdown(settings.hiringDeadline)), 30000);
    return () => clearInterval(t);
  }, [settings.hiringDeadline]);

  const activeQuestions = [
    ...(domains.find((d) => d.id === primaryTeam)?.questions || []),
    ...(secondaryTeam && secondaryTeam !== primaryTeam
      ? domains.find((d) => d.id === secondaryTeam)?.questions || []
      : []),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      let resumePath = '';
      let resumeUrl = '';
      if (resumeFile) {
        const up = await apiClient.uploadResume(resumeFile);
        resumePath = up.path;
        resumeUrl = up.url;
      }
      const created = await apiClient.submitApplication({
        fullName,
        regNumber,
        email,
        phone,
        branch,
        yearSemester,
        primaryTeam,
        secondaryTeam: secondaryTeam || null,
        portfolioUrl,
        githubUrl,
        linkedinUrl,
        statementOfPurpose,
        resumePath,
        resumeUrl,
        domainAnswers,
      });
      setSubmitted(created);
    } catch (err: any) {
      setError(err?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <DockNavbar onNavigate={onNavigate} currentPage="recruitment" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-6 lg:px-12 max-w-6xl mx-auto w-full space-y-8 sm:space-y-10">
        <div className="text-center space-y-3">
          <span className="section-tag">Core Team Recruitment</span>
          <h1
            className="text-3xl sm:text-5xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Join the AWS SBG Builder Team
          </h1>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D8E3F2]/75 dark:bg-[#162238] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs">
            <Clock className="w-3.5 h-3.5 text-[#2B5797] dark:text-[#60A5FA]" />
            {settings.isHiringOpen ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                HIRING OPEN {countdown ? `• ${countdown}` : ''}
              </span>
            ) : (
              <span className="text-red-600 dark:text-red-400 font-bold">RECRUITMENT CURRENTLY CLOSED</span>
            )}
          </div>
        </div>

        {!settings.isHiringOpen ? (
          <div className="bg-white dark:bg-[#111B2E] border border-red-500/30 dark:border-red-500/30 rounded-2xl p-8 sm:p-10 text-center space-y-4 shadow-sm max-w-2xl mx-auto">
            <h2
              className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Applications Closed
            </h2>
            <p className="text-sm text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
              Core team recruitment is currently closed. No applications are being accepted right now—check back for the next recruitment cycle.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#1B2C4E] dark:bg-[#2B5797] hover:bg-[#2B5797] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
            >
              Back to AWS SCD Bhopal
            </button>
          </div>
        ) : (
          <>
            {/* Interactive Domain Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {domains.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={!d.isOpen}
                  onClick={() => d.isOpen && setPrimaryTeam(d.id)}
                  className={`text-left p-5 rounded-xl border transition ${
                    !d.isOpen
                      ? 'opacity-60 cursor-not-allowed bg-white dark:bg-[#111B2E] border-[#D8E3F2] dark:border-[#243554]'
                      : primaryTeam === d.id
                        ? 'bg-[#D8E3F2] dark:bg-[#1E293B] border-[#2B5797] dark:border-[#60A5FA] shadow-md shadow-[#2B5797]/10'
                        : 'bg-white dark:bg-[#111B2E] border-[#D8E3F2] dark:border-[#243554] hover:border-[#8A9EBC]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Briefcase className="w-4 h-4 text-[#2B5797] dark:text-[#60A5FA]" />
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        d.isOpen
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/15 text-red-600 dark:text-red-300'
                      }`}
                    >
                      {d.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  <h3 className="text-xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    {d.name}
                  </h3>
                  <p className="text-[11px] text-[#2B5797] dark:text-[#60A5FA] font-semibold mb-2">{d.tagline}</p>
                  <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed mb-3">{d.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {d.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="text-[10px] px-2 py-0.5 rounded bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/40 dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#CBD5E1]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            {/* Application Form */}
            <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-8 shadow-sm">
            {submitted ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h2 className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9]" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Application Submitted!
                </h2>
                <p className="text-sm text-[#232F3E]/85 dark:text-[#CBD5E1]">
                  Reference Code:{' '}
                  <span className="font-mono text-[#2B5797] dark:text-[#60A5FA] font-bold">{submitted.applicationCode}</span>
                </p>
                <p className="text-xs text-[#8A9EBC] font-semibold">
                  Teams Applied: {submitted.teams.join(' & ')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Candidate Application
                </h2>
                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">1st Choice Team *</label>
                    <select
                      value={primaryTeam}
                      onChange={(e) => setPrimaryTeam(e.target.value as ActiveDomain)}
                      className={inputCls}
                    >
                      {domains.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">2nd Choice Team (Optional)</label>
                    <select
                      value={secondaryTeam}
                      onChange={(e) => setSecondaryTeam(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">None</option>
                      {domains
                        .filter((d) => d.id !== primaryTeam)
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <input required placeholder="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} />
                  <input required placeholder="Registration / ID Number *" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} className={inputCls} />
                  <input required type="email" placeholder="Official Email *" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
                  <input required placeholder="Phone Number *" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
                  <input required placeholder="Branch *" value={branch} onChange={(e) => setBranch(e.target.value)} className={inputCls} />
                  <input required placeholder="Year / Semester *" value={yearSemester} onChange={(e) => setYearSemester(e.target.value)} className={inputCls} />
                  <input type="url" placeholder="GitHub URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className={inputCls} />
                  <input type="url" placeholder="LinkedIn URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className={inputCls} />
                </div>

                <input
                  type="url"
                  placeholder="Portfolio / Personal Website URL"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  className={inputCls}
                />

                <div>
                  <label className="block text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">
                    Why do you want to join AWS SBG VIT Bhopal? *
                  </label>
                  <textarea
                    required
                    minLength={20}
                    rows={3}
                    value={statementOfPurpose}
                    onChange={(e) => setStatementOfPurpose(e.target.value)}
                    className={inputCls}
                  />
                </div>

                {activeQuestions.map((q) => (
                  <div key={q.id}>
                    <label className="block text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] mb-1">
                      {q.label} {q.required ? '*' : ''}
                    </label>
                    {q.type === 'textarea' ? (
                      <textarea
                        required={q.required}
                        rows={2}
                        placeholder={q.placeholder}
                        value={domainAnswers[q.id] || ''}
                        onChange={(e) =>
                          setDomainAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        className={inputCls}
                      />
                    ) : (
                      <input
                        type={q.type === 'url' ? 'url' : 'text'}
                        required={q.required}
                        placeholder={q.placeholder}
                        value={domainAnswers[q.id] || ''}
                        onChange={(e) =>
                          setDomainAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        className={inputCls}
                      />
                    )}
                  </div>
                ))}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] cursor-pointer hover:border-[#2B5797]">
                    <Upload className="w-4 h-4 text-[#2B5797] dark:text-[#60A5FA]" />
                    <span className="truncate max-w-[240px]">{resumeFile ? resumeFile.name : 'Upload Resume (PDF/DOC, max 5MB)'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-50 text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
          </>
        )}
      </main>
      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default RecruitmentPage;
