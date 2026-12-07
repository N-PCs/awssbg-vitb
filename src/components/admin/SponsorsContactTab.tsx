import React, { useState } from 'react';
import { Edit3, Mail, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import type { ContactMessage, SponsorInquiry, SponsorStatus } from '../../shared/types';
import { SPONSOR_STATUSES } from '../../shared/validators';

interface Props {
  isSuperAdmin: boolean;
  sponsors: SponsorInquiry[];
  contacts: ContactMessage[];
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export const SponsorsContactTab: React.FC<Props> = ({
  isSuperAdmin,
  sponsors,
  contacts,
  onRefresh,
  onStatus,
  onError,
}) => {
  const [editingSponsor, setEditingSponsor] = useState<SponsorInquiry | null>(null);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl text-[#1B2C4E] dark:text-[#F8FAFD] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
        Sponsor Pipeline ({sponsors.length})
      </h2>

      {editingSponsor && isSuperAdmin && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiClient.updateSponsor(editingSponsor.id, {
                status: editingSponsor.status,
                pledgedAmount: editingSponsor.pledgedAmount,
                internalNotes: editingSponsor.internalNotes,
              });
              setEditingSponsor(null);
              onStatus('Sponsor notes & pledged amount updated.');
              await onRefresh();
            } catch (err: any) {
              onError(err?.message || 'Update failed.');
            }
          }}
          className="bg-[#D8E3F2]/75 dark:bg-[#162442] border border-[#2B5797] rounded-xl p-4 space-y-3 text-xs"
        >
          <h4 className="font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">Edit Sponsor: {editingSponsor.organizationName}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="Pledged Amount (INR)"
              value={editingSponsor.pledgedAmount ?? ''}
              onChange={(e) =>
                setEditingSponsor({
                  ...editingSponsor,
                  pledgedAmount: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="px-3 py-2 rounded bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]"
            />
            <input
              placeholder="Internal Notes"
              value={editingSponsor.internalNotes}
              onChange={(e) => setEditingSponsor({ ...editingSponsor, internalNotes: e.target.value })}
              className="px-3 py-2 rounded bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingSponsor(null)} className="px-3 py-1.5 rounded bg-white dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD]">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded bg-[#2B5797] text-[#F8FAFD] font-bold">Save</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sponsors.map((sp) => (
          <div key={sp.id} className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-xl p-4 flex flex-wrap justify-between gap-4 shadow-sm">
            <div className="space-y-1 max-w-xl">
              <span className="font-mono text-xs text-[#2B5797] dark:text-[#7DA7FF] font-bold">{sp.inquiryCode} • {sp.tier}</span>
              <h3 className="text-base font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">{sp.organizationName} ({sp.contactName})</h3>
              <p className="text-xs text-[#8A9EBC] font-medium">{sp.email} • {sp.phone} • {sp.eventInterest}</p>
              <p className="text-xs text-[#232F3E]/85 dark:text-[#D8E3F2]">{sp.message}</p>
              {sp.internalNotes && <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">Note: {sp.internalNotes}</p>}
            </div>
            {isSuperAdmin && (
              <div className="flex flex-col gap-2 items-end">
                <div className="flex items-center gap-2">
                  <select
                    value={sp.status}
                    onChange={async (e) => {
                      await apiClient.updateSponsor(sp.id, { status: e.target.value as SponsorStatus });
                      await onRefresh();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]"
                  >
                    {SPONSOR_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <button onClick={() => setEditingSponsor(sp)} className="p-1.5 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1B2C4E] text-[#2B5797] dark:text-[#7DA7FF]" title="Edit notes/amount">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      await apiClient.deleteSponsor(sp.id);
                      onStatus(`Deleted sponsor inquiry ${sp.inquiryCode}.`);
                      await onRefresh();
                    }}
                    className="p-1.5 rounded-lg bg-red-500/10 text-red-700 dark:text-red-300"
                    title="Delete inquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {!sp.syncedFinanceTxId ? (
                  <button
                    onClick={async () => {
                      const amtStr = window.prompt('Confirmed sponsorship amount (INR):', String(sp.pledgedAmount || 25000));
                      if (!amtStr) return;
                      try {
                        await apiClient.updateSponsor(sp.id, { pledgedAmount: Number(amtStr), syncToFinance: true });
                        onStatus('Synced confirmed sponsorship to Finance income ledger!');
                        await onRefresh();
                      } catch (err: any) {
                        onError(err.message);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white"
                  >
                    Sync to Finance Income
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">Synced to Treasury</span>
                )}
              </div>
            )}
          </div>
        ))}
        {sponsors.length === 0 && <p className="text-xs text-[#8A9EBC]">No sponsor inquiries submitted yet.</p>}
      </div>

      <h2 className="text-2xl text-[#1B2C4E] dark:text-[#F8FAFD] uppercase tracking-wider pt-4" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
        Contact Messages ({contacts.length})
      </h2>
      <div className="space-y-2">
        {contacts.map((m) => (
          <div key={m.id} className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-xl p-4 flex flex-wrap justify-between gap-3 shadow-sm">
            <div className="space-y-1 max-w-xl">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${m.status === 'unread' ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
                {m.status}
              </span>
              <p className="text-xs font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">{m.subject} — {m.fullName} ({m.email})</p>
              <p className="text-xs text-[#232F3E]/80 dark:text-[#D8E3F2]">{m.message}</p>
            </div>
            {isSuperAdmin && (
              <div className="flex items-center gap-2 flex-none">
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1B2C4E] text-[#2B5797] dark:text-[#7DA7FF] text-xs font-bold"
                >
                  <Mail className="w-3.5 h-3.5" /> Reply
                </a>
                <button
                  onClick={async () => {
                    await apiClient.updateContactStatus(m.id, m.status === 'replied' ? 'archived' : 'replied');
                    await onRefresh();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#D8E3F2] dark:border-[#2B5797]/40 text-[#1B2C4E] dark:text-[#F8FAFD] text-xs font-bold"
                >
                  {m.status === 'replied' ? 'Archive' : 'Mark Replied'}
                </button>
                <button
                  onClick={async () => {
                    await apiClient.deleteContactMessage(m.id);
                    onStatus('Contact message deleted.');
                    await onRefresh();
                  }}
                  className="p-1.5 rounded-lg bg-red-500/10 text-red-700 dark:text-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
        {contacts.length === 0 && <p className="text-xs text-[#8A9EBC]">No contact messages yet.</p>}
      </div>
    </div>
  );
};
