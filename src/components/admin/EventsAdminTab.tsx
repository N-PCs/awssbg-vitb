import React, { useState } from 'react';
import { Archive, Edit3, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import {
  ORGANIZATIONAL_DOMAINS,
  type AuthenticatedActor,
  type EventMode,
  type EventRecord,
  type LeadDomain,
} from '../../shared/types';

interface Props {
  actor: AuthenticatedActor;
  isSuperAdmin: boolean;
  isTeamLead: boolean;
  isReadOnly: boolean;
  events: EventRecord[];
  onRefresh: () => Promise<void>;
  onEventsUpdated: () => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export const EventsAdminTab: React.FC<Props> = ({
  actor,
  isSuperAdmin,
  isTeamLead,
  isReadOnly,
  events,
  onRefresh,
  onEventsUpdated,
  onStatus,
  onError,
}) => {
  const [newEvent, setNewEvent] = useState({
    title: '',
    tagline: '',
    category: 'Workshop',
    domainScope: 'Technical' as LeadDomain,
    startDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 10 * 86400000 + 3 * 3600000).toISOString().slice(0, 16),
    registrationDeadline: new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 16),
    timeDisplay: '10:00 AM - 1:00 PM IST',
    venue: 'VIT Bhopal Campus',
    mode: 'In-Person' as EventMode,
    speaker: '',
    description: '',
    longBio: '',
    maxCapacity: 100,
    registrationFee: 0,
  });

  const [editing, setEditing] = useState<EventRecord | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createDraftEvent({
        ...newEvent,
        domainScope: isTeamLead ? actor.leadDomain : newEvent.domainScope,
        startDate: new Date(newEvent.startDate).toISOString(),
        endDate: new Date(newEvent.endDate).toISOString(),
        registrationDeadline: new Date(newEvent.registrationDeadline).toISOString(),
      });
      onStatus('Draft event created.');
      setNewEvent({ ...newEvent, title: '', tagline: '', description: '', longBio: '', speaker: '' });
      await onRefresh();
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || 'Failed creating event.');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiClient.updateEventContent(editing.id, {
        title: editing.title,
        tagline: editing.tagline,
        category: editing.category,
        venue: editing.venue,
        timeDisplay: editing.timeDisplay,
        mode: editing.mode,
        speaker: editing.speaker,
        description: editing.description,
        longBio: editing.longBio,
        maxCapacity: editing.maxCapacity,
        registrationFee: editing.registrationFee,
        domainScope: editing.domainScope,
        version: editing.version,
      });
      setEditing(null);
      onStatus('Event updated.');
      await onRefresh();
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || 'Failed updating event.');
    }
  };

  const handleLifecycle = async (
    ev: EventRecord,
    action: 'publish' | 'unpublish' | 'archive' | 'delete'
  ) => {
    try {
      await apiClient.transitionEventLifecycle(ev.id, action, ev.version);
      onStatus(`Event "${ev.title}" -> ${action} completed.`);
      await onRefresh();
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || 'Lifecycle transition failed.');
    }
  };

  return (
    <div className="space-y-6">
      {!isReadOnly && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-xl text-[#1B2C4E] dark:text-[#F8FAFD] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Plus className="w-4 h-4 text-[#2B5797] dark:text-[#5B8DEF]" /> Create Draft Event
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required minLength={5} placeholder="Event Title (5-120 chars) *" value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input required placeholder="Tagline" value={newEvent.tagline} onChange={(e) => setNewEvent({ ...newEvent, tagline: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <select value={newEvent.category} onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]">
              {['Workshop', 'Hackathon', 'Bootcamp', 'Community Day', 'Study Group', 'Tech Talk', 'Meetup'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select disabled={isTeamLead} value={isTeamLead ? actor.leadDomain : newEvent.domainScope} onChange={(e) => setNewEvent({ ...newEvent, domainScope: e.target.value as LeadDomain })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD] disabled:opacity-60">
              {ORGANIZATIONAL_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input required placeholder="Venue *" value={newEvent.venue} onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input placeholder="Speaker(s)" value={newEvent.speaker} onChange={(e) => setNewEvent({ ...newEvent, speaker: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <select value={newEvent.mode} onChange={(e) => setNewEvent({ ...newEvent, mode: e.target.value as EventMode })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]">
              <option value="In-Person">In-Person</option>
              <option value="Online">Online</option>
              <option value="Hybrid">Hybrid</option>
            </select>
            <input required type="number" min={0} placeholder="Fee (0 = Free)" value={newEvent.registrationFee} onChange={(e) => setNewEvent({ ...newEvent, registrationFee: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input required type="number" min={0} placeholder="Max Capacity (0 = Unlimited)" value={newEvent.maxCapacity} onChange={(e) => setNewEvent({ ...newEvent, maxCapacity: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input required type="datetime-local" value={newEvent.startDate} onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input required type="datetime-local" value={newEvent.endDate} onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input required type="datetime-local" value={newEvent.registrationDeadline} onChange={(e) => setNewEvent({ ...newEvent, registrationDeadline: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          </div>
          <textarea required minLength={20} rows={2} placeholder="Short Description (20+ chars) *" value={newEvent.description} onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          <textarea required minLength={50} rows={2} placeholder="Detailed Long Bio (50+ chars) *" value={newEvent.longBio} onChange={(e) => setNewEvent({ ...newEvent, longBio: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase transition">
            Save as Draft
          </button>
        </form>
      )}

      {editing && !isReadOnly && (
        <form onSubmit={handleSaveEdit} className="bg-[#D8E3F2]/75 dark:bg-[#162442] border border-[#2B5797] rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#F8FAFD] uppercase">Editing: {editing.title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input value={editing.venue} onChange={(e) => setEditing({ ...editing, venue: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input value={editing.timeDisplay} onChange={(e) => setEditing({ ...editing, timeDisplay: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input type="number" min={0} value={editing.maxCapacity} onChange={(e) => setEditing({ ...editing, maxCapacity: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input type="number" min={0} value={editing.registrationFee} onChange={(e) => setEditing({ ...editing, registrationFee: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
            <input value={editing.speaker} onChange={(e) => setEditing({ ...editing, speaker: e.target.value })} placeholder="Speaker" className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          </div>
          <textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          <textarea rows={3} value={editing.longBio} onChange={(e) => setEditing({ ...editing, longBio: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-1.5 rounded-lg bg-white dark:bg-[#0B1222] border border-[#8A9EBC]/50 dark:border-[#2B5797]/40 text-xs text-[#1B2C4E] dark:text-[#F8FAFD]">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#2B5797] text-xs font-bold text-[#F8FAFD]">Save Changes</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {events.map((ev) => {
          const canEdit = isSuperAdmin || (isTeamLead && ev.status === 'draft' && ev.domainScope === actor.leadDomain);
          return (
            <div key={ev.id} className="bg-white dark:bg-[#111C33] border border-[#D8E3F2] dark:border-[#2B5797]/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${ev.status === 'published' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : ev.status === 'draft' ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : 'bg-[#D8E3F2] dark:bg-[#162442] text-[#8A9EBC]'}`}>
                    {ev.status}
                  </span>
                  <span className="text-[11px] text-[#8A9EBC] font-medium">{ev.domainScope} • {ev.category}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${ev.isRegistrationOpen ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-[#D8E3F2] dark:bg-[#162442] text-[#232F3E]/70 dark:text-[#D8E3F2]'}`}>
                    {ev.isRegistrationOpen ? 'Reg Open' : 'Reg Closed'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#1B2C4E] dark:text-[#F8FAFD] mt-1">{ev.title}</h3>
                <p className="text-xs text-[#232F3E]/75 dark:text-[#A3B8D8]">
                  Seats: {ev.currentRegistrations}/{ev.maxCapacity || '∞'} • Premium Fee: INR {ev.registrationFee} (Free Pass ₹0 available) • v{ev.version}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {canEdit && (
                  <button onClick={() => setEditing(ev)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1B2C4E] hover:bg-[#D8E3F2] dark:hover:bg-[#2B5797] text-xs font-bold text-[#2B5797] dark:text-[#F8FAFD]">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
                {isSuperAdmin && (
                  <>
                    {ev.status === 'published' && (
                      <button
                        onClick={async () => {
                          await apiClient.updateEventContent(ev.id, { isRegistrationOpen: !ev.isRegistrationOpen, version: ev.version });
                          onStatus(`Registration ${ev.isRegistrationOpen ? 'closed' : 'opened'} for ${ev.title}.`);
                          await onRefresh();
                          onEventsUpdated();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1222] border border-[#D8E3F2] dark:border-[#2B5797]/40 hover:border-[#2B5797] text-xs font-bold text-[#1B2C4E] dark:text-[#F8FAFD]"
                      >
                        {ev.isRegistrationOpen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        {ev.isRegistrationOpen ? 'Close Reg' : 'Open Reg'}
                      </button>
                    )}
                    {ev.status !== 'published' && (
                      <button onClick={() => handleLifecycle(ev, 'publish')} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                        Publish
                      </button>
                    )}
                    {ev.status === 'published' && (
                      <button onClick={() => handleLifecycle(ev, 'unpublish')} className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">
                        Unpublish
                      </button>
                    )}
                    {ev.status !== 'archived' && (
                      <button onClick={() => handleLifecycle(ev, 'archive')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1B2C4E] hover:bg-[#D8E3F2] dark:hover:bg-[#2B5797] text-xs font-bold text-[#1B2C4E] dark:text-[#F8FAFD]">
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                    )}
                    <button onClick={() => handleLifecycle(ev, 'delete')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-bold text-red-700 dark:text-red-300">
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
