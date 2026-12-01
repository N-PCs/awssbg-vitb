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
      <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-2xl text-white uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Megaphone className="w-5 h-5 text-[#8b5cf6]" /> Announcements Manager ({announcements.length})
          </h2>
          <span className="text-xs text-[#888]">Active announcements appear in the public floating banner</span>
        </div>

        {isSuperAdmin && (
          <form onSubmit={handleCreateAnnouncement} className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#a78bfa] flex items-center gap-1.5">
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
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                placeholder="Badge (e.g. LIVE, NEW)"
                value={newAnn.badge}
                onChange={(e) => setNewAnn({ ...newAnn, badge: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                type="number"
                placeholder="Priority (higher = first)"
                value={newAnn.priority}
                onChange={(e) => setNewAnn({ ...newAnn, priority: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                placeholder="Short sub-description (optional)"
                value={newAnn.body}
                onChange={(e) => setNewAnn({ ...newAnn, body: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                placeholder="CTA Button Label"
                value={newAnn.ctaLabel}
                onChange={(e) => setNewAnn({ ...newAnn, ctaLabel: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              />
              <select
                value={newAnn.ctaTarget}
                onChange={(e) => setNewAnn({ ...newAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>Target: {t}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-[11px] text-[#888] flex items-center gap-2">
                Optional Expiry:
                <input
                  type="datetime-local"
                  value={newAnn.expiresAt}
                  onChange={(e) => setNewAnn({ ...newAnn, expiresAt: e.target.value })}
                  className="px-2 py-1 rounded bg-[#111] border border-[#2a2a2a] text-xs text-white"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase"
              >
                <Plus className="w-3.5 h-3.5" /> Add Announcement
              </button>
            </div>
          </form>
        )}

        {editingAnn && isSuperAdmin && (
          <form onSubmit={handleSaveAnnouncementEdit} className="bg-[#171226] border border-[#8b5cf6] rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase text-[#a78bfa]">Edit Announcement</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                required
                value={editingAnn.title}
                onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                value={editingAnn.badge}
                onChange={(e) => setEditingAnn({ ...editingAnn, badge: e.target.value })}
                className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                value={editingAnn.body}
                onChange={(e) => setEditingAnn({ ...editingAnn, body: e.target.value })}
                placeholder="Body"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <select
                value={editingAnn.ctaTarget}
                onChange={(e) => setEditingAnn({ ...editingAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setEditingAnn(null)} className="px-3 py-1.5 rounded-lg bg-[#222] text-xs text-[#ccc]">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#8b5cf6] text-xs font-bold text-white">
                Save Changes
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="p-3.5 rounded-xl bg-[#0a0a0a] border border-[#1f1f1f] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${a.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#222] text-[#888]'}`}>
                    {a.isActive ? 'Active' : 'Hidden'}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[#a78bfa] font-bold">{a.badge}</span>
                  <span className="text-[10px] text-[#666]">Priority {a.priority} → {a.ctaTarget}</span>
                </div>
                <p className="text-sm font-bold text-white mt-1">{a.title}</p>
                {a.body && <p className="text-xs text-[#888]">{a.body}</p>}
              </div>

              {isSuperAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await apiClient.updateAnnouncement(a.id, { isActive: !a.isActive });
                      onStatus(a.isActive ? 'Announcement hidden.' : 'Announcement activated.');
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs text-[#ccc]"
                  >
                    {a.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {a.isActive ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => setEditingAnn(a)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs text-[#a78bfa]"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={async () => {
                      await apiClient.deleteAnnouncement(a.id);
                      onStatus('Announcement deleted.');
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-xs text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
          {announcements.length === 0 && (
            <p className="text-xs text-[#777]">No announcements yet. Add one above!</p>
          )}
        </div>
      </div>

      {/* Roles & System Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
          <h2 className="text-2xl text-white uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Users className="w-5 h-5 text-[#8b5cf6]" /> RBAC Role Roster
          </h2>

          {isSuperAdmin && (
            <form onSubmit={handleAssignRole} className="space-y-3 border-b border-[#1f1f1f] pb-4">
              <input
                required
                type="email"
                placeholder="Target User Email (must have signed in once)"
                value={roleForm.targetEmail}
                onChange={(e) => setRoleForm({ ...roleForm, targetEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={roleForm.role}
                  onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value as AppRole })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                >
                  {ALLOWED_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  disabled={roleForm.role !== 'team_lead'}
                  value={roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None'}
                  onChange={(e) => setRoleForm({ ...roleForm, leadDomain: e.target.value as LeadDomain })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white disabled:opacity-50"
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
                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <button type="submit" className="w-full py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase">
                Assign / Update Role
              </button>
            </form>
          )}

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {roles.map((r) => {
              const isSelf = r.email.toLowerCase() === actor.email.toLowerCase();
              return (
                <div key={r.id} className="p-3 rounded-xl bg-[#0a0a0a] border border-[#1f1f1f] flex justify-between items-center gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{r.email}</p>
                    <p className="text-[#888]">{r.title} • Domain: {r.leadDomain}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-none">
                    <span className="px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[#a78bfa] font-bold uppercase text-[10px]">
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
                        className="px-2 py-0.5 rounded bg-red-500/15 hover:bg-red-500/25 text-red-300 text-[10px] font-bold"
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

        <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
          <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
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
                className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
              <input
                disabled={!isSuperAdmin}
                value={settingsForm.organizationShort}
                onChange={(e) => setSettingsForm({ ...settingsForm, organizationShort: e.target.value })}
                placeholder="Short Code (AWSSBG)"
                className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-white">
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settingsForm.isHiringOpen}
                onChange={(e) => setSettingsForm({ ...settingsForm, isHiringOpen: e.target.checked })}
              />
              Recruitment Hiring Open
            </label>
            <div>
              <label className="block text-[11px] text-[#888] mb-1">Hiring Deadline</label>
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
                className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-white">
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
              className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
            />
            <input
              disabled={!isSuperAdmin}
              value={settingsForm.contactEmail}
              onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
              placeholder="Contact Email"
              className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
            />
            {isSuperAdmin && (
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase">
                Save Global Settings
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
