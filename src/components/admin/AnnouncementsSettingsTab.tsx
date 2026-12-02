import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Megaphone, Plus, Trash2, Users } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import {
  ALLOWED_ROLES,
  ORGANIZATIONAL_DOMAINS,
  type AnnouncementRecord,
  type AnnouncementTarget,
  type AppRole,
  type AuthenticatedActor,
  type LeadDomain,
  type SystemSettings,
  type UserRoleRecord,
} from '../../shared/types';

interface Props {
  actor: AuthenticatedActor;
  isSuperAdmin: boolean;
  announcements: AnnouncementRecord[];
  roles: UserRoleRecord[];
  settings: SystemSettings;
  onSettingsUpdated: (s: SystemSettings) => void;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

const TARGETS: AnnouncementTarget[] = ['events', 'recruitment', 'sponsors', 'contact', 'about', 'home'];

export const AnnouncementsSettingsTab: React.FC<Props> = ({
  actor,
  isSuperAdmin,
  announcements,
  roles,
  settings,
  onSettingsUpdated,
  onRefresh,
  onStatus,
  onError,
}) => {
  const [newAnn, setNewAnn] = useState({
    title: '',
    body: '',
    badge: 'LIVE',
    ctaLabel: 'Explore',
    ctaTarget: 'events' as AnnouncementTarget,
    priority: 10,
    expiresAt: '',
  });
  const [editingAnn, setEditingAnn] = useState<AnnouncementRecord | null>(null);

  const [roleForm, setRoleForm] = useState({
    targetEmail: '',
    role: 'team_lead' as AppRole,
    leadDomain: 'Technical' as LeadDomain,
    title: '',
  });

  const [settingsForm, setSettingsForm] = useState(settings);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createAnnouncement({
        title: newAnn.title,
        body: newAnn.body,
        badge: newAnn.badge,
        ctaLabel: newAnn.ctaLabel,
        ctaTarget: newAnn.ctaTarget,
        priority: newAnn.priority,
        expiresAt: newAnn.expiresAt ? new Date(newAnn.expiresAt).toISOString() : null,
        isActive: true,
      });
      setNewAnn({
        title: '',
        body: '',
        badge: 'LIVE',
        ctaLabel: 'Explore',
        ctaTarget: 'events',
        priority: 10,
        expiresAt: '',
      });
      onStatus('Announcement added and published.');
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed adding announcement.');
    }
  };

  const handleSaveAnnouncementEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;
    try {
      await apiClient.updateAnnouncement(editingAnn.id, {
        title: editingAnn.title,
        body: editingAnn.body,
        badge: editingAnn.badge,
        ctaLabel: editingAnn.ctaLabel,
        ctaTarget: editingAnn.ctaTarget,
        priority: editingAnn.priority,
        isActive: editingAnn.isActive,
      });
      setEditingAnn(null);
      onStatus('Announcement updated.');
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed updating announcement.');
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.assignRole({
        targetEmail: roleForm.targetEmail,
        role: roleForm.role,
        leadDomain: roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None',
        title: roleForm.title,
      });
      setRoleForm({ targetEmail: '', role: 'team_lead', leadDomain: 'Technical', title: '' });
      onStatus('Role updated & logged to audit trail.');
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Role assignment failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Announcements Manager */}
      <div className="bg-white border border-[#D8E3F2] rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-2xl text-[#1B2C4E] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Megaphone className="w-5 h-5 text-[#2B5797]" /> Announcements Manager ({announcements.length})
          </h2>
          <span className="text-xs text-[#8A9EBC] font-medium">Active announcements appear in the public floating banner</span>
        </div>

        {isSuperAdmin && (
          <form onSubmit={handleCreateAnnouncement} className="bg-[#F8FAFD] border border-[#D8E3F2] rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add New Announcement
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                minLength={3}
                maxLength={160}
                placeholder="Announcement Headline *"
                value={newAnn.title}
                onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                placeholder="Badge (e.g. LIVE, NEW)"
                value={newAnn.badge}
                onChange={(e) => setNewAnn({ ...newAnn, badge: e.target.value })}
                className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                type="number"
                placeholder="Priority (higher = first)"
                value={newAnn.priority}
                onChange={(e) => setNewAnn({ ...newAnn, priority: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                placeholder="Short sub-description (optional)"
                value={newAnn.body}
                onChange={(e) => setNewAnn({ ...newAnn, body: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                placeholder="CTA Button Label"
                value={newAnn.ctaLabel}
                onChange={(e) => setNewAnn({ ...newAnn, ctaLabel: e.target.value })}
                className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <select
                value={newAnn.ctaTarget}
                onChange={(e) => setNewAnn({ ...newAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>Target: {t}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-[11px] text-[#232F3E]/75 flex items-center gap-2">
                Optional Expiry:
                <input
                  type="datetime-local"
                  value={newAnn.expiresAt}
                  onChange={(e) => setNewAnn({ ...newAnn, expiresAt: e.target.value })}
                  className="px-2 py-1 rounded bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Announcement
              </button>
            </div>
          </form>
        )}

        {editingAnn && isSuperAdmin && (
          <form onSubmit={handleSaveAnnouncementEdit} className="bg-[#D8E3F2]/75 border border-[#2B5797] rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase text-[#1B2C4E]">Edit Announcement</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                required
                value={editingAnn.title}
                onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                value={editingAnn.badge}
                onChange={(e) => setEditingAnn({ ...editingAnn, badge: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                value={editingAnn.body}
                onChange={(e) => setEditingAnn({ ...editingAnn, body: e.target.value })}
                placeholder="Body"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <select
                value={editingAnn.ctaTarget}
                onChange={(e) => setEditingAnn({ ...editingAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setEditingAnn(null)} className="px-3 py-1.5 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#2B5797] text-xs font-bold text-[#F8FAFD]">
                Save Changes
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#D8E3F2] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${a.isActive ? 'bg-emerald-500/15 text-emerald-700' : 'bg-[#D8E3F2] text-[#8A9EBC]'}`}>
                    {a.isActive ? 'Active' : 'Hidden'}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#2B5797]/15 text-[#2B5797] font-bold">{a.badge}</span>
                  <span className="text-[10px] text-[#8A9EBC]">Priority {a.priority} → {a.ctaTarget}</span>
                </div>
                <p className="text-sm font-bold text-[#1B2C4E] mt-1">{a.title}</p>
                {a.body && <p className="text-xs text-[#232F3E]/75">{a.body}</p>}
              </div>

              {isSuperAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await apiClient.updateAnnouncement(a.id, { isActive: !a.isActive });
                      onStatus(a.isActive ? 'Announcement hidden.' : 'Announcement activated.');
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8E3F2] hover:border-[#2B5797] text-xs text-[#1B2C4E]"
                  >
                    {a.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {a.isActive ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => setEditingAnn(a)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D8E3F2]/75 hover:bg-[#D8E3F2] text-xs text-[#2B5797] font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={async () => {
                      await apiClient.deleteAnnouncement(a.id);
                      onStatus('Announcement deleted.');
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
          {announcements.length === 0 && (
            <p className="text-xs text-[#8A9EBC]">No announcements yet. Add one above!</p>
          )}
        </div>
      </div>

      {/* Roles & System Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#D8E3F2] rounded-2xl p-6 space-y-4 shadow-sm">
          <h2 className="text-2xl text-[#1B2C4E] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Users className="w-5 h-5 text-[#2B5797]" /> RBAC Role Roster
          </h2>

          {isSuperAdmin && (
            <form onSubmit={handleAssignRole} className="space-y-3 border-b border-[#D8E3F2] pb-4">
              <input
                required
                type="email"
                placeholder="Target User Email (must have signed in once)"
                value={roleForm.targetEmail}
                onChange={(e) => setRoleForm({ ...roleForm, targetEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={roleForm.role}
                  onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value as AppRole })}
                  className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
                >
                  {ALLOWED_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  disabled={roleForm.role !== 'team_lead'}
                  value={roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None'}
                  onChange={(e) => setRoleForm({ ...roleForm, leadDomain: e.target.value as LeadDomain })}
                  className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] disabled:opacity-50"
                >
                  {ORGANIZATIONAL_DOMAINS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <input
                placeholder="Custom Title (optional)"
                value={roleForm.title}
                onChange={(e) => setRoleForm({ ...roleForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <button type="submit" className="w-full py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition">
                Assign / Update Role
              </button>
            </form>
          )}

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {roles.map((r) => {
              const isSelf = r.email.toLowerCase() === actor.email.toLowerCase();
              return (
                <div key={r.id} className="p-3 rounded-xl bg-[#F8FAFD] border border-[#D8E3F2] flex justify-between items-center gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#1B2C4E] truncate">{r.email}</p>
                    <p className="text-[#8A9EBC]">{r.title} • Domain: {r.leadDomain}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-none">
                    <span className="px-2 py-0.5 rounded bg-[#D8E3F2] text-[#2B5797] font-bold uppercase text-[10px]">
                      {r.role}
                    </span>
                    {isSuperAdmin && !isSelf && r.role !== 'member' && (
                      <button
                        onClick={async () => {
                          try {
                            await apiClient.assignRole({
                              targetEmail: r.email,
                              role: 'member',
                              leadDomain: 'None',
                              title: 'Member',
                            });
                            onStatus(`Revoked role for ${r.email}.`);
                            await onRefresh();
                          } catch (err: any) {
                            onError(err?.message || 'Failed revoking role.');
                          }
                        }}
                        className="px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-700 text-[10px] font-bold"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#D8E3F2] rounded-2xl p-6 space-y-4 shadow-sm">
          <h2 className="text-2xl text-[#1B2C4E] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            Global System Settings
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isSuperAdmin) return;
              try {
                const updated = await apiClient.updateSettings(settingsForm);
                onSettingsUpdated(updated);
                onStatus('Global system settings updated.');
              } catch (err: any) {
                onError(err?.message || 'Settings update failed.');
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                disabled={!isSuperAdmin}
                value={settingsForm.organizationName}
                onChange={(e) => setSettingsForm({ ...settingsForm, organizationName: e.target.value })}
                placeholder="Organization Name"
                className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
              <input
                disabled={!isSuperAdmin}
                value={settingsForm.organizationShort}
                onChange={(e) => setSettingsForm({ ...settingsForm, organizationShort: e.target.value })}
                placeholder="Short Code (AWSSBG)"
                className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#1B2C4E] font-medium">
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settingsForm.isHiringOpen}
                onChange={(e) => setSettingsForm({ ...settingsForm, isHiringOpen: e.target.checked })}
              />
              Recruitment Hiring Open
            </label>
            <div>
              <label className="block text-[11px] text-[#8A9EBC] mb-1">Hiring Deadline</label>
              <input
                type="datetime-local"
                disabled={!isSuperAdmin}
                value={settingsForm.hiringDeadline ? settingsForm.hiringDeadline.slice(0, 16) : ''}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    hiringDeadline: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#1B2C4E] font-medium">
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settingsForm.showAnnouncement}
                onChange={(e) => setSettingsForm({ ...settingsForm, showAnnouncement: e.target.checked })}
              />
              Fallback Global Banner Active
            </label>
            <input
              disabled={!isSuperAdmin}
              value={settingsForm.announcementHeadline}
              onChange={(e) => setSettingsForm({ ...settingsForm, announcementHeadline: e.target.value })}
              placeholder="Fallback Announcement Headline"
              className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
            />
            <input
              disabled={!isSuperAdmin}
              value={settingsForm.contactEmail}
              onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
              placeholder="Contact Email"
              className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]"
            />
            {isSuperAdmin && (
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition">
                Save Global Settings
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
