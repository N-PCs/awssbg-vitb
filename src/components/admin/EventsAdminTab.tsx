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
        <form onSubmit={handleCreate} className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
          <h2 className="text-xl text-white uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Plus className="w-4 h-4 text-[#8b5cf6]" /> Create Draft Event
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required minLength={5} placeholder="Event Title (5-120 chars) *" value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input required placeholder="Tagline" value={newEvent.tagline} onChange={(e) => setNewEvent({ ...newEvent, tagline: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <select value={newEvent.category} onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white">
              {['Workshop', 'Hackathon', 'Bootcamp', 'Community Day', 'Study Group', 'Tech Talk', 'Meetup'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select disabled={isTeamLead} value={isTeamLead ? actor.leadDomain : newEvent.domainScope} onChange={(e) => setNewEvent({ ...newEvent, domainScope: e.target.value as LeadDomain })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white disabled:opacity-60">
              {ORGANIZATIONAL_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input required placeholder="Venue *" value={newEvent.venue} onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input placeholder="Speaker(s)" value={newEvent.speaker} onChange={(e) => setNewEvent({ ...newEvent, speaker: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <select value={newEvent.mode} onChange={(e) => setNewEvent({ ...newEvent, mode: e.target.value as EventMode })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white">
              <option value="In-Person">In-Person</option>
              <option value="Online">Online</option>
              <option value="Hybrid">Hybrid</option>
            </select>
            <input required type="number" min={0} placeholder="Fee (0 = Free)" value={newEvent.registrationFee} onChange={(e) => setNewEvent({ ...newEvent, registrationFee: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input required type="number" min={0} placeholder="Max Capacity (0 = Unlimited)" value={newEvent.maxCapacity} onChange={(e) => setNewEvent({ ...newEvent, maxCapacity: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input required type="datetime-local" value={newEvent.startDate} onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input required type="datetime-local" value={newEvent.endDate} onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input required type="datetime-local" value={newEvent.registrationDeadline} onChange={(e) => setNewEvent({ ...newEvent, registrationDeadline: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          </div>
          <textarea required minLength={20} rows={2} placeholder="Short Description (20+ chars) *" value={newEvent.description} onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          <textarea required minLength={50} rows={2} placeholder="Detailed Long Bio (50+ chars) *" value={newEvent.longBio} onChange={(e) => setNewEvent({ ...newEvent, longBio: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase">
            Save as Draft
          </button>
        </form>
      )}

      {editing && !isReadOnly && (
        <form onSubmit={handleSaveEdit} className="bg-[#171226] border border-[#8b5cf6] rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#a78bfa] uppercase">Editing: {editing.title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input value={editing.venue} onChange={(e) => setEditing({ ...editing, venue: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input value={editing.timeDisplay} onChange={(e) => setEditing({ ...editing, timeDisplay: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input type="number" min={0} value={editing.maxCapacity} onChange={(e) => setEditing({ ...editing, maxCapacity: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input type="number" min={0} value={editing.registrationFee} onChange={(e) => setEditing({ ...editing, registrationFee: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
            <input value={editing.speaker} onChange={(e) => setEditing({ ...editing, speaker: e.target.value })} placeholder="Speaker" className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          </div>
          <textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          <textarea rows={3} value={editing.longBio} onChange={(e) => setEditing({ ...editing, longBio: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-1.5 rounded-lg bg-[#222] text-xs text-[#ccc]">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#8b5cf6] text-xs font-bold text-white">Save Changes</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {events.map((ev) => {
          const canEdit = isSuperAdmin || (isTeamLead && ev.status === 'draft' && ev.domainScope === actor.leadDomain);
          return (
            <div key={ev.id} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${ev.status === 'published' ? 'bg-emerald-500/15 text-emerald-400' : ev.status === 'draft' ? 'bg-amber-500/15 text-amber-300' : 'bg-[#222] text-[#999]'}`}>
                    {ev.status}
                  </span>
                  <span className="text-[11px] text-[#888]">{ev.domainScope} • {ev.category}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded ${ev.isRegistrationOpen ? 'bg-emerald-500/10 text-emerald-300' : 'bg-[#222] text-[#777]'}`}>
                    {ev.isRegistrationOpen ? 'Reg Open' : 'Reg Closed'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">{ev.title}</h3>
                <p className="text-xs text-[#888]">
                  Seats: {ev.currentRegistrations}/{ev.maxCapacity || '∞'} • Fee: INR {ev.registrationFee} • v{ev.version}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {canEdit && (
                  <button onClick={() => setEditing(ev)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs font-bold text-[#a78bfa]">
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs font-bold text-[#ccc]"
                      >
                        {ev.isRegistrationOpen ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        {ev.isRegistrationOpen ? 'Close Reg' : 'Open Reg'}
                      </button>
                    )}
                    {ev.status !== 'published' && (
                      <button onClick={() => handleLifecycle(ev, 'publish')} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
                        Publish
                      </button>
                    )}
                    {ev.status === 'published' && (
                      <button onClick={() => handleLifecycle(ev, 'unpublish')} className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">
                        Unpublish
                      </button>
                    )}
                    {ev.status !== 'archived' && (
                      <button onClick={() => handleLifecycle(ev, 'archive')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#333] text-xs font-bold text-[#ccc]">
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                    )}
                    <button onClick={() => handleLifecycle(ev, 'delete')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold text-red-300">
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
