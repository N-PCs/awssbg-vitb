import React, { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Send, Upload } from 'lucide-react';
import DockNavbar from './DockNavbar';
import { formatCountdown } from './AnnouncementBanner';
import { apiClient } from '../lib/apiClient';
import type {
  ActiveDomain,
  ApplicationRecord,
  RecruitmentDomain,
  SystemSettings,
} from '../shared/types';

interface RecruitmentPageProps {
  settings: SystemSettings;
  onNavigate: (page: string) => void;
}

const RecruitmentPage: React.FC<RecruitmentPageProps> = ({ settings, onNavigate }) => {
  const [domains, setDomains] = useState<RecruitmentDomain[]>([]);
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
    apiClient.getRecruitmentDomains().then(setDomains).catch(() => {});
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
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col" style={{ fontFamily: "'Montserrat', system-ui, sans-serif" }}>
      <DockNavbar onNavigate={onNavigate} currentPage="recruitment" />

      <main className="flex-1 pt-24 pb-20 px-6 lg:px-12 max-w-6xl mx-auto w-full space-y-10">
        <div className="text-center space-y-3">
          <span className="section-tag">Core Team Recruitment</span>
          <h1 className="text-4xl sm:text-5xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            Join the AWS SBG Builder Team
          </h1>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#111] border border-[#2a2a2a] text-xs">
            <Clock className="w-3.5 h-3.5 text-[#8b5cf6]" />
            {settings.isHiringOpen ? (
              <span className="text-emerald-400 font-bold">
                HIRING OPEN {countdown ? `• ${countdown}` : ''}
              </span>
            ) : (
              <span className="text-red-400 font-bold">RECRUITMENT CURRENTLY CLOSED</span>
            )}
          </div>
        </div>

        {/* Interactive Domain Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {domains.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setPrimaryTeam(d.id)}
              className={`text-left p-5 rounded-xl border transition ${
                primaryTeam === d.id
                  ? 'bg-[#171226] border-[#8b5cf6]'
                  : 'bg-[#111] border-[#1f1f1f] hover:border-[#2a2a2a]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <Briefcase className="w-4 h-4 text-[#8b5cf6]" />
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    d.isOpen ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {d.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <h3 className="text-xl text-white tracking-wide" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                {d.name}
              </h3>
              <p className="text-[11px] text-[#a78bfa] font-semibold mb-2">{d.tagline}</p>
              <p className="text-xs text-[#888] leading-relaxed mb-3">{d.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {d.requiredSkills.map((sk) => (
                  <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-[#0a0a0a] border border-[#222] text-[#bbb]">
                    {sk}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Application Form */}
        {settings.isHiringOpen && (
          <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 sm:p-8">
            {submitted ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h2 className="text-3xl text-white" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Application Submitted!
                </h2>
                <p className="text-sm text-[#aaa]">
                  Reference Code:{' '}
                  <span className="font-mono text-[#a78bfa] font-bold">{submitted.applicationCode}</span>
                </p>
                <p className="text-xs text-[#777]">
                  Teams Applied: {submitted.teams.join(' & ')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Candidate Application
                </h2>
                {error && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#aaa] mb-1">1st Choice Team *</label>
                    <select
                      value={primaryTeam}
                      onChange={(e) => setPrimaryTeam(e.target.value as ActiveDomain)}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    >
                      {domains.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#aaa] mb-1">2nd Choice Team (Optional)</label>
                    <select
                      value={secondaryTeam}
                      onChange={(e) => setSecondaryTeam(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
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
                  <input
                    required
                    placeholder="Full Name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Registration / ID Number *"
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Official Email *"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Phone Number *"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Branch *"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Year / Semester *"
                    value={yearSemester}
                    onChange={(e) => setYearSemester(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    type="url"
                    placeholder="GitHub URL"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    type="url"
                    placeholder="LinkedIn URL"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                </div>

                <input
                  type="url"
                  placeholder="Portfolio / Personal Website URL"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />

                <div>
                  <label className="block text-xs font-bold text-[#aaa] mb-1">
                    Why do you want to join AWS SBG VIT Bhopal? *
                  </label>
                  <textarea
                    required
                    minLength={20}
                    rows={3}
                    value={statementOfPurpose}
                    onChange={(e) => setStatementOfPurpose(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                </div>

                {activeQuestions.map((q) => (
                  <div key={q.id}>
                    <label className="block text-xs font-bold text-[#a78bfa] mb-1">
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
                        className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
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
                        className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                      />
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-[#ccc] cursor-pointer hover:border-[#8b5cf6]">
                    <Upload className="w-4 h-4 text-[#8b5cf6]" />
                    <span>{resumeFile ? resumeFile.name : 'Upload Resume (PDF/DOC, max 5MB)'}</span>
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
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default RecruitmentPage;
