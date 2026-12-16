import React, { useEffect, useState } from 'react';
import { Download, Mail, Plus, Power, Settings2, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { exportApplicationsSheet } from '../../lib/exports';
import { isSafeHttpUrl } from '../../shared/validators';
import type {
  ApplicationRecord,
  ApplicationStatus,
  RecruitmentDomain,
  SystemSettings,
} from '../../shared/types';

interface Props {
  isSuperAdmin: boolean;
  isReadOnly: boolean;
  applications: ApplicationRecord[];
  settings?: SystemSettings;
  onSettingsUpdated?: (settings: SystemSettings) => void;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export const RecruitmentAdminTab: React.FC<Props> = ({
  isSuperAdmin,
  isReadOnly,
  applications,
  settings,
  onSettingsUpdated,
  onRefresh,
  onStatus,
  onError,
}) => {
  const [togglingHiring, setTogglingHiring] = useState(false);
  const [stageFilter, setStageFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState<ApplicationRecord | null>(null);
  const [notesForm, setNotesForm] = useState({ reviewerNotes: '', interviewNotes: '', evaluationScore: '' });
  const [showEmailTemplates, setShowEmailTemplates] = useState(false);

  const [domains, setDomains] = useState<RecruitmentDomain[]>([]);
  const [editingDomain, setEditingDomain] = useState<RecruitmentDomain | null>(null);
  const [newQuestionLabel, setNewQuestionLabel] = useState('');

  useEffect(() => {
    apiClient.getRecruitmentDomains().then(setDomains).catch(() => {});
  }, []);

  const filtered = applications.filter((a) => {
    if (stageFilter && a.status !== stageFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      a.fullName.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      a.applicationCode.toLowerCase().includes(q) ||
      a.teams.join(' ').toLowerCase().includes(q)
    );
  });

  const shortlistedEmails = applications.filter((a) => a.status === 'shortlisted').map((a) => a.email);
  const selectedEmails = applications.filter((a) => a.status === 'selected').map((a) => a.email);

  const openInspector = (app: ApplicationRecord) => {
    setSelectedApp(app);
    setNotesForm({
      reviewerNotes: app.reviewerNotes || '',
      interviewNotes: app.interviewNotes || '',
      evaluationScore: app.evaluationScore !== null ? String(app.evaluationScore) : '',
    });
  };

  const handleToggleRecruitments = async () => {
    if (!settings || togglingHiring) return;
    setTogglingHiring(true);
    try {
      const nextOpen = !settings.isHiringOpen;
      const updated = await apiClient.updateSettings({ isHiringOpen: nextOpen });
      onStatus(
        nextOpen
          ? 'Recruitments started! Public applications are now OPEN.'
          : 'Recruitments turned OFF. Public application form is now CLOSED.'
      );
      onSettingsUpdated?.(updated);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed updating recruitment status.');
    } finally {
      setTogglingHiring(false);
    }
  };

  return (
    <div className="space-y-5">
      {settings && (
        <div className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  settings.isHiringOpen
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-500/15 text-red-700 dark:text-red-300'
                }`}
              >
                {settings.isHiringOpen ? 'Recruitments Active' : 'Recruitments Off'}
              </span>
              <span className="text-xs font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">
                Global Recruitment Window
              </span>
            </div>
            <p className="text-xs text-[#232F3E]/75 dark:text-[#A3B8D8] mt-1">
              {settings.isHiringOpen
                ? 'Students can currently submit applications on the Join page.'
                : 'Public application form is currently closed.'}
            </p>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              disabled={togglingHiring}
              onClick={handleToggleRecruitments}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-60 ${
                settings.isHiringOpen
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {togglingHiring
                  ? 'Updating...'
                  : settings.isHiringOpen
                    ? 'Turn Off Recruitments'
                    : 'Start Recruitments'}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <input
            placeholder="Search candidate, email, team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD] placeholder-[#8A9EBC] flex-1 sm:w-56"
          />
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]">
            <option value="">All Stages ({applications.length})</option>
            {['applied', 'shortlisted', 'interview', 'selected', 'rejected'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowEmailTemplates(!showEmailTemplates)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 hover:border-[#2B5797] text-xs font-bold text-[#2B5797] dark:text-[#7DA7FF]"
          >
            <Mail className="w-3.5 h-3.5" /> Email Templates
          </button>
          <button
            onClick={() => exportApplicationsSheet(filtered)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] transition"
          >
            <Download className="w-3.5 h-3.5" /> Export XLSX
          </button>
        </div>
      </div>

      {showEmailTemplates && (
        <div className="bg-white dark:bg-[#111C33] border border-[#2B5797]/40 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs shadow-sm">
          <div className="space-y-2">
            <h4 className="font-bold text-[#2B5797] dark:text-[#7DA7FF]">Shortlisted Batch ({shortlistedEmails.length})</h4>
            <p className="text-[#232F3E]/80 dark:text-[#D8E3F2] bg-[#F8FAFD] dark:bg-[#0B1222] p-3 rounded-lg border border-[#D8E3F2] dark:border-[#2B5797]/40">
              Subject: AWS SBG VITB Recruitment — Interview Shortlist!<br />
              Hi Builder, congratulations! You have been shortlisted for the interview round. Please check the schedule and join on time.
            </p>
            <a
              href={`mailto:?bcc=${encodeURIComponent(shortlistedEmails.join(','))}&subject=${encodeURIComponent('AWS SBG VITB Recruitment — Interview Shortlist')}`}
              className="inline-block px-3 py-1.5 rounded-lg bg-[#2B5797] text-[#F8FAFD] font-bold"
            >
              Open Mailto Batch
            </a>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold text-emerald-700 dark:text-emerald-300">Selected Batch ({selectedEmails.length})</h4>
            <p className="text-[#232F3E]/80 dark:text-[#D8E3F2] bg-[#F8FAFD] dark:bg-[#0B1222] p-3 rounded-lg border border-[#D8E3F2] dark:border-[#2B5797]/40">
              Subject: Welcome to AWS Student Builder Group VIT Bhopal!<br />
              Congratulations! You have been officially selected to join the AWS SBG core team.
            </p>
            <a
              href={`mailto:?bcc=${encodeURIComponent(selectedEmails.join(','))}&subject=${encodeURIComponent('Welcome to AWS SBG VIT Bhopal Core Team!')}`}
              className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
            >
              Open Mailto Batch
            </a>
          </div>
        </div>
      )}

      {selectedApp && (
        <div className="bg-[#D8E3F2]/75 dark:bg-[#162442] border border-[#2B5797] rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex justify-between items-start">
            <div>
              <span className="font-mono text-[#2B5797] dark:text-[#7DA7FF] font-bold">{selectedApp.applicationCode}</span>
              <h3 className="text-lg font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">{selectedApp.fullName} ({selectedApp.regNumber})</h3>
              <p className="text-[#232F3E]/80 dark:text-[#D8E3F2]">{selectedApp.email} • {selectedApp.phone} • {selectedApp.branch} ({selectedApp.yearSemester})</p>
            </div>
            <button onClick={() => setSelectedApp(null)} className="px-3 py-1 rounded bg-white dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]">Close</button>
          </div>
          <div className="flex flex-wrap gap-3 text-[#2B5797] dark:text-[#7DA7FF] font-semibold">
            {isSafeHttpUrl(selectedApp.githubUrl) && <a href={selectedApp.githubUrl} target="_blank" rel="noopener noreferrer" className="underline">GitHub</a>}
            {isSafeHttpUrl(selectedApp.linkedinUrl) && <a href={selectedApp.linkedinUrl} target="_blank" rel="noopener noreferrer" className="underline">LinkedIn</a>}
            {isSafeHttpUrl(selectedApp.portfolioUrl) && <a href={selectedApp.portfolioUrl} target="_blank" rel="noopener noreferrer" className="underline">Portfolio</a>}
          </div>
          <div className="bg-[#F8FAFD] dark:bg-[#0B1222] p-3 rounded-lg border border-[#8A9EBC]/40 dark:border-[#2B5797]/40 space-y-1">
            <p className="font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">Statement of Purpose:</p>
            <p className="text-[#232F3E]/85 dark:text-[#D8E3F2]">{selectedApp.statementOfPurpose}</p>
            {Object.entries(selectedApp.domainAnswers || {}).map(([k, v]) => (
              <p key={k} className="text-[#232F3E]/80 dark:text-[#D8E3F2] pt-1"><strong className="text-[#1B2C4E] dark:text-[#F8FAFD]">{k}:</strong> {v}</p>
            ))}
          </div>
          {!isReadOnly && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const updated = await apiClient.evaluateApplication(selectedApp.id, {
                    reviewerNotes: notesForm.reviewerNotes,
                    interviewNotes: notesForm.interviewNotes,
                    evaluationScore: notesForm.evaluationScore ? Number(notesForm.evaluationScore) : null,
                  });
                  setSelectedApp(updated);
                  onStatus('Evaluation notes & score saved.');
                  await onRefresh();
                } catch (err: any) {
                  onError(err?.message || 'Save failed.');
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <textarea rows={2} placeholder="Reviewer Notes" value={notesForm.reviewerNotes} onChange={(e) => setNotesForm({ ...notesForm, reviewerNotes: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]" />
              <textarea rows={2} placeholder="Interview Notes" value={notesForm.interviewNotes} onChange={(e) => setNotesForm({ ...notesForm, interviewNotes: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]" />
              <div className="space-y-2">
                <input type="number" min={0} max={100} placeholder="Score (0-100)" value={notesForm.evaluationScore} onChange={(e) => setNotesForm({ ...notesForm, evaluationScore: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]" />
                <button type="submit" className="w-full py-2 rounded-lg bg-[#2B5797] text-[#F8FAFD] font-bold">Save Evaluation</button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((app) => (
          <div key={app.id} className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-mono text-xs text-[#2B5797] dark:text-[#7DA7FF] font-bold">{app.applicationCode}</span>
                <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">{app.fullName} ({app.regNumber})</h3>
                <p className="text-xs text-[#8A9EBC]">
                  {app.email} • Teams: {app.teams.join(', ')} • Status: <strong className="text-[#1B2C4E] dark:text-[#F8FAFD]">{app.status}</strong>
                  {app.evaluationScore !== null && ` • Score: ${app.evaluationScore}/100`}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 items-center">
                <button onClick={() => openInspector(app)} className="px-2.5 py-1 rounded bg-[#D8E3F2]/75 dark:bg-[#1B2C4E] text-[#2B5797] dark:text-[#7DA7FF] text-[10px] font-bold">
                  Inspect / Notes
                </button>
                {!isReadOnly &&
                  (isSuperAdmin
                    ? (['applied', 'shortlisted', 'interview', 'selected', 'rejected'] as ApplicationStatus[])
                    : (['applied', 'shortlisted', 'interview'] as ApplicationStatus[])
                  ).map((st) => (
                    <button
                      key={st}
                      onClick={async () => {
                        try {
                          await apiClient.evaluateApplication(app.id, { status: st });
                          await onRefresh();
                        } catch (e: any) {
                          onError(e.message);
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase ${app.status === st ? 'bg-[#2B5797] text-[#F8FAFD]' : 'bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#D8E3F2] dark:border-[#2B5797]/40 text-[#232F3E]/75 dark:text-[#D8E3F2] hover:text-[#1B2C4E] dark:hover:text-white'}`}
                    >
                      {st}
                    </button>
                  ))}
                {isSuperAdmin && (
                  <button
                    onClick={async () => {
                      await apiClient.deleteApplication(app.id);
                      onStatus(`Deleted application ${app.applicationCode}.`);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded bg-red-500/10 text-red-700 dark:text-red-300"
                    title="Delete application"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[#232F3E]/85 dark:text-[#D8E3F2]">{app.statementOfPurpose}</p>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-8 bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-xl text-center text-xs text-[#8A9EBC]">
            No candidate applications match filters.
          </div>
        )}
      </div>

      {/* Super Admin Domain & Question Manager */}
      {isSuperAdmin && domains.length > 0 && (
        <div className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-2xl p-5 space-y-3 shadow-sm">
          <h3 className="text-xl text-[#1B2C4E] dark:text-[#F8FAFD] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Settings2 className="w-4 h-4 text-[#2B5797] dark:text-[#5B8DEF]" /> Manage Recruitment Domains & Custom Questions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {domains.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#D8E3F2] dark:border-[#2B5797]/40 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">{d.name}</span>
                  <button
                    onClick={async () => {
                      const updated = await apiClient.updateRecruitmentDomain(d.id, { isOpen: !d.isOpen });
                      setDomains((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
                      onStatus(`${d.name} marked ${updated.isOpen ? 'OPEN' : 'CLOSED'}.`);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${d.isOpen ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/15 text-red-700 dark:text-red-300'}`}
                  >
                    {d.isOpen ? 'OPEN' : 'CLOSED'}
                  </button>
                </div>
                <p className="text-[#8A9EBC]">{d.questions.length} custom question(s)</p>
                <button onClick={() => setEditingDomain(d)} className="text-[#2B5797] dark:text-[#7DA7FF] font-semibold underline">
                  Add / Edit Questions
                </button>
              </div>
            ))}
          </div>

          {editingDomain && (
            <div className="bg-[#D8E3F2]/75 dark:bg-[#162442] border border-[#2B5797] rounded-xl p-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <h4 className="font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">Questions for {editingDomain.name}</h4>
                <button onClick={() => setEditingDomain(null)} className="text-[#2B5797] dark:text-[#7DA7FF] font-semibold">Close</button>
              </div>
              {editingDomain.questions.map((q) => (
                <div key={q.id} className="flex justify-between items-center bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/40 dark:border-[#2B5797]/40 p-2 rounded">
                  <span className="text-[#1B2C4E] dark:text-[#F8FAFD]">{q.label} ({q.type}{q.required ? ', required' : ''})</span>
                  <button
                    onClick={async () => {
                      const nextQs = editingDomain.questions.filter((x) => x.id !== q.id);
                      const updated = await apiClient.updateRecruitmentDomain(editingDomain.id, { questions: nextQs });
                      setEditingDomain(updated);
                      setDomains((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                    }}
                    className="text-red-600 dark:text-red-400 font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  placeholder="New question label..."
                  value={newQuestionLabel}
                  onChange={(e) => setNewQuestionLabel(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newQuestionLabel.trim()) return;
                    const nextQs = [
                      ...editingDomain.questions,
                      { id: `q_${Date.now()}`, label: newQuestionLabel.trim(), type: 'text' as const, required: false },
                    ];
                    const updated = await apiClient.updateRecruitmentDomain(editingDomain.id, { questions: nextQs });
                    setEditingDomain(updated);
                    setDomains((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                    setNewQuestionLabel('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded bg-[#2B5797] text-[#F8FAFD] font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
