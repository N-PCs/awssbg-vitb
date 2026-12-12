import React, { useEffect, useState } from 'react';
import { Edit3, Eye, EyeOff, Megaphone, Plus, QrCode, RefreshCw, Sparkles, Trash2, Upload, Users } from 'lucide-react';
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
const inputCls =
  'px-3 py-2 rounded-lg bg-white dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] dark:focus:border-[#60A5FA] focus:outline-none';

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
  const [uploadingQr, setUploadingQr] = useState(false);

  const [roleForm, setRoleForm] = useState({
    targetEmail: '',
    role: 'team_lead' as AppRole,
    leadDomain: 'Technical' as LeadDomain,
    title: '',
  });

  const [settingsForm, setSettingsForm] = useState(settings);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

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

  const handleQrUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingQr(true);
    try {
      const up = await apiClient.uploadToCloudinary(file, 'aws-scd-qr');
      setSettingsForm((prev) => ({ ...prev, paymentQrUrl: up.url }));
      onStatus('QR image uploaded to Cloudinary — click Save Global Settings to publish.');
    } catch (err: any) {
      onError(err?.message || 'Failed uploading QR image.');
    } finally {
      setUploadingQr(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Announcements Manager */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Megaphone className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" /> Announcements Manager ({announcements.length})
          </h2>
          <span className="text-xs text-[#8A9EBC] font-medium">Active announcements appear in the public floating banner</span>
        </div>

        {isSuperAdmin && (
          <form onSubmit={handleCreateAnnouncement} className="bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA] flex items-center gap-1.5">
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
                className={`sm:col-span-2 ${inputCls}`}
              />
              <input
                placeholder="Badge (e.g. LIVE, NEW)"
                value={newAnn.badge}
                onChange={(e) => setNewAnn({ ...newAnn, badge: e.target.value })}
                className={inputCls}
              />
              <input
                type="number"
                placeholder="Priority (higher = first)"
                value={newAnn.priority}
                onChange={(e) => setNewAnn({ ...newAnn, priority: Number(e.target.value) })}
                className={inputCls}
              />
              <input
                placeholder="Short sub-description (optional)"
                value={newAnn.body}
                onChange={(e) => setNewAnn({ ...newAnn, body: e.target.value })}
                className={`sm:col-span-2 ${inputCls}`}
              />
              <input
                placeholder="CTA Button Label"
                value={newAnn.ctaLabel}
                onChange={(e) => setNewAnn({ ...newAnn, ctaLabel: e.target.value })}
                className={inputCls}
              />
              <select
                value={newAnn.ctaTarget}
                onChange={(e) => setNewAnn({ ...newAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className={inputCls}
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>Target: {t}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-[11px] text-[#232F3E]/75 dark:text-[#CBD5E1]/75 flex items-center gap-2">
                Optional Expiry:
                <input
                  type="datetime-local"
                  value={newAnn.expiresAt}
                  onChange={(e) => setNewAnn({ ...newAnn, expiresAt: e.target.value })}
                  className={inputCls}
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
          <form onSubmit={handleSaveAnnouncementEdit} className="bg-[#D8E3F2]/75 dark:bg-[#162238] border border-[#2B5797] rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase text-[#1B2C4E] dark:text-[#E6EEF9]">Edit Announcement</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                required
                value={editingAnn.title}
                onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                className={`sm:col-span-2 ${inputCls}`}
              />
              <input
                value={editingAnn.badge}
                onChange={(e) => setEditingAnn({ ...editingAnn, badge: e.target.value })}
                className={inputCls}
              />
              <input
                value={editingAnn.body}
                onChange={(e) => setEditingAnn({ ...editingAnn, body: e.target.value })}
                placeholder="Body"
                className={`sm:col-span-2 ${inputCls}`}
              />
              <input
                value={editingAnn.ctaLabel}
                onChange={(e) => setEditingAnn({ ...editingAnn, ctaLabel: e.target.value })}
                placeholder="CTA Button Label"
                className={inputCls}
              />
              <select
                value={editingAnn.ctaTarget}
                onChange={(e) => setEditingAnn({ ...editingAnn, ctaTarget: e.target.value as AnnouncementTarget })}
                className={inputCls}
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>Target: {t}</option>
                ))}
              </select>
              <input
                type="number"
                value={editingAnn.priority}
                onChange={(e) => setEditingAnn({ ...editingAnn, priority: Number(e.target.value) })}
                placeholder="Priority"
                className={inputCls}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setEditingAnn(null)} className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] dark:text-[#E6EEF9]">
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
            <div key={a.id} className="p-3.5 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${a.isActive ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-[#D8E3F2] dark:bg-[#1E293B] text-[#8A9EBC]'}`}>
                    {a.isActive ? 'Active' : 'Hidden'}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#2B5797]/15 text-[#2B5797] dark:text-[#60A5FA] font-bold">{a.badge}</span>
                  <span className="text-[10px] text-[#8A9EBC]">Priority {a.priority} → {a.ctaTarget}</span>
                </div>
                <p className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">{a.title}</p>
                {a.body && <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75">{a.body}</p>}
              </div>

              {isSuperAdmin && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiClient.updateAnnouncement(a.id, { isActive: !a.isActive });
                        onStatus(a.isActive ? 'Announcement hidden.' : 'Announcement activated.');
                        await onRefresh();
                      } catch (err: any) {
                        onError(err?.message || 'Failed toggling announcement.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#162238] border border-[#D8E3F2] dark:border-[#334A6E] hover:border-[#2B5797] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
                  >
                    {a.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {a.isActive ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingAnn(a)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1E293B] hover:bg-[#D8E3F2] text-xs text-[#2B5797] dark:text-[#60A5FA] font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiClient.deleteAnnouncement(a.id);
                        onStatus('Announcement deleted.');
                        await onRefresh();
                      } catch (err: any) {
                        onError(err?.message || 'Failed deleting announcement.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs text-red-700 dark:text-red-300"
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
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            <Users className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" /> RBAC Role Roster
          </h2>

          {isSuperAdmin && (
            <form onSubmit={handleAssignRole} className="space-y-3 border-b border-[#D8E3F2] dark:border-[#243554] pb-4">
              <input
                required
                type="email"
                placeholder="Target User Email (must have signed in once)"
                value={roleForm.targetEmail}
                onChange={(e) => setRoleForm({ ...roleForm, targetEmail: e.target.value })}
                className={`w-full ${inputCls}`}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={roleForm.role}
                  onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value as AppRole })}
                  className={inputCls}
                >
                  {ALLOWED_ROLES.filter((r) => r !== 'member').map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  disabled={roleForm.role !== 'team_lead'}
                  value={roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None'}
                  onChange={(e) => setRoleForm({ ...roleForm, leadDomain: e.target.value as LeadDomain })}
                  className={`${inputCls} disabled:opacity-50`}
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
                className={`w-full ${inputCls}`}
              />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition">
                  Assign / Update Role
                </button>
                {roleForm.targetEmail && (
                  <button
                    type="button"
                    onClick={() =>
                      setRoleForm({ targetEmail: '', role: 'team_lead', leadDomain: 'Technical', title: '' })
                    }
                    className="px-3 py-2.5 rounded-xl bg-[#D8E3F2]/75 dark:bg-[#1E293B] hover:bg-[#D8E3F2] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] uppercase transition"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {roles
              .filter((r) => r.role !== 'member')
              .map((r) => {
                const isSelf = r.email.toLowerCase() === actor.email.toLowerCase();
                return (
                  <div key={r.id} className="p-3 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] flex justify-between items-center gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-[#1B2C4E] dark:text-[#E6EEF9] truncate">{r.email}</p>
                      <p className="text-[#8A9EBC]">{r.title} • Domain: {r.leadDomain}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-none">
                      <span className="px-2 py-0.5 rounded bg-[#D8E3F2] dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] font-bold uppercase text-[10px]">
                        {r.role}
                      </span>
                      {isSuperAdmin && !isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRoleForm({
                                targetEmail: r.email,
                                role: r.role,
                                leadDomain: r.leadDomain,
                                title: r.title || '',
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-[#D8E3F2]/75 dark:bg-[#1E293B] hover:bg-[#D8E3F2] text-[#2B5797] dark:text-[#60A5FA] text-[10px] font-bold"
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await apiClient.assignRole({
                                  targetEmail: r.email,
                                  role: 'member',
                                  leadDomain: 'None',
                                  title: 'Member',
                                });
                                onStatus(`Revoked admin role for ${r.email}.`);
                                await onRefresh();
                              } catch (err: any) {
                                onError(err?.message || 'Failed revoking role.');
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-[10px] font-bold"
                          >
                            Revoke
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            {roles.filter((r) => r.role !== 'member').length === 0 && (
              <p className="text-xs text-[#8A9EBC]">No admin or lead roles assigned yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Global System &amp; Payment QR Settings
            </h2>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.localStorage.clear();
                    window.sessionStorage.clear();
                  }
                  onStatus('All caches cleared! Refreshing page...');
                  setTimeout(() => window.location.reload(), 1000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-xs font-bold text-amber-800 dark:text-amber-300 border border-amber-500/30 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Clear All Caches
              </button>
            )}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isSuperAdmin) return;
              try {
                const updated = await apiClient.updateSettings(settingsForm);
                onSettingsUpdated(updated);
                onStatus('Global system & payment QR settings updated. Refreshing...');
                // Force page reload to clear all caches
                setTimeout(() => window.location.reload(), 1500);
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
                className={inputCls}
              />
              <input
                disabled={!isSuperAdmin}
                value={settingsForm.organizationShort}
                onChange={(e) => setSettingsForm({ ...settingsForm, organizationShort: e.target.value })}
                placeholder="Short Code (AWSSBG)"
                className={inputCls}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-medium">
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
                className={`w-full ${inputCls}`}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-medium">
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
              className={`w-full ${inputCls}`}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                disabled={!isSuperAdmin}
                value={settingsForm.announcementCtaLabel}
                onChange={(e) => setSettingsForm({ ...settingsForm, announcementCtaLabel: e.target.value })}
                placeholder="Fallback CTA Label"
                className={inputCls}
              />
              <select
                disabled={!isSuperAdmin}
                value={settingsForm.announcementCtaTarget}
                onChange={(e) => setSettingsForm({ ...settingsForm, announcementCtaTarget: e.target.value })}
                className={inputCls}
              >
                {TARGETS.map((t) => (
                  <option key={t} value={t}>Fallback Target: {t}</option>
                ))}
              </select>
            </div>
            <input
              disabled={!isSuperAdmin}
              value={settingsForm.contactEmail}
              onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
              placeholder="Contact Email"
              className={`w-full ${inputCls}`}
            />

            {/* Payment QR Configuration */}
            <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-3 space-y-2">
              <p className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" /> Event Payment QR Code (Optional until ready)
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  disabled={!isSuperAdmin}
                  value={settingsForm.paymentQrUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, paymentQrUrl: e.target.value })}
                  placeholder="QR Image URL (or upload below)"
                  className={`flex-1 min-w-[180px] ${inputCls}`}
                />
                {isSuperAdmin && (
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingQr ? 'Uploading...' : 'Upload QR'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleQrUpload(e.target.files?.[0] || null)}
                    />
                  </label>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  disabled={!isSuperAdmin}
                  value={settingsForm.paymentUpiId || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, paymentUpiId: e.target.value })}
                  placeholder="UPI ID (optional)"
                  className={inputCls}
                />
                <input
                  disabled={!isSuperAdmin}
                  value={settingsForm.paymentUpiName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, paymentUpiName: e.target.value })}
                  placeholder="Payee Name"
                  className={inputCls}
                />
              </div>
            </div>

            {isSuperAdmin && (
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition">
                Save Global Settings
              </button>
            )}
          </form>
        </div>

        {/* Separate Premium Pass Pricing Control */}
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" />
            <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Premium Pass Dynamic Pricing & Controls
            </h2>
          </div>
          <p className="text-xs text-[#8A9EBC]">
            Control premium pass price and registration availability. Changes take effect immediately.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isSuperAdmin) return;
              try {
                const updated = await apiClient.updateSettings({ 
                  premiumPassPrice: settingsForm.premiumPassPrice,
                  isPremiumPassOpen: settingsForm.isPremiumPassOpen,
                  isPremiumQueueOpen: settingsForm.isPremiumQueueOpen
                });
                onSettingsUpdated(updated);
                onStatus(`Premium pass settings updated successfully! Refreshing...`);
                // Force page reload to clear all caches
                setTimeout(() => window.location.reload(), 1500);
              } catch (err: any) {
                onError(err?.message || 'Premium pricing update failed.');
              }
            }}
            className="space-y-3"
          >
            <div className="bg-[#D8E3F2]/50 dark:bg-[#162238] border border-[#2B5797]/30 rounded-lg p-4 space-y-3">
              <label className="block text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                Premium Pass Price (₹ INR)
              </label>
              <input
                disabled={!isSuperAdmin}
                type="number"
                min={1}
                max={10000}
                step={1}
                value={settingsForm.premiumPassPrice || 249}
                onChange={(e) => setSettingsForm({ ...settingsForm, premiumPassPrice: Number(e.target.value) })}
                placeholder="Premium Pass Price in INR"
                className={`w-full text-lg ${inputCls}`}
              />
              
              <div className="border-t border-[#8A9EBC]/20 pt-3 space-y-2">
                <label className="flex items-center gap-3 text-sm text-[#1B2C4E] dark:text-[#E6EEF9] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isSuperAdmin}
                    checked={settingsForm.isPremiumPassOpen ?? true}
                    onChange={(e) => setSettingsForm({ ...settingsForm, isPremiumPassOpen: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span>Premium Pass Registrations Open</span>
                </label>
                <p className="text-xs text-[#8A9EBC] ml-7">
                  {settingsForm.isPremiumPassOpen 
                    ? '✅ Users can register for premium passes' 
                    : '🚫 Premium registrations blocked - users will see "CLOSED" message'}
                </p>

                <label className="flex items-center gap-3 text-sm text-[#1B2C4E] dark:text-[#E6EEF9] font-medium cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    disabled={!isSuperAdmin}
                    checked={settingsForm.isPremiumQueueOpen ?? false}
                    onChange={(e) => setSettingsForm({ ...settingsForm, isPremiumQueueOpen: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span>Launch Premium Pass Queue</span>
                </label>
                <p className="text-xs text-[#8A9EBC] ml-7">
                  {settingsForm.isPremiumQueueOpen
                    ? '🟡 Premium Queue LIVE — users can join the queue & see how many are ready to pay'
                    : '⏸️ Premium Queue closed'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-[#8A9EBC]">
                  Current price: <strong className="text-[#2B5797] dark:text-[#60A5FA]">₹{settingsForm.premiumPassPrice || 249}</strong>
                </p>
                {isSuperAdmin && (
                  <button 
                    type="submit" 
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition"
                  >
                    Update Premium Settings
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Free Pass Controls */}
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
            Free Pass Controls
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isSuperAdmin) return;
              try {
                const updated = await apiClient.updateSettings({ 
                  isFreePassOpen: settingsForm.isFreePassOpen
                });
                onSettingsUpdated(updated);
                onStatus(`Free pass settings updated successfully! Refreshing...`);
                // Force page reload to clear all caches
                setTimeout(() => window.location.reload(), 1500);
              } catch (err: any) {
                onError(err?.message || 'Free pass update failed.');
              }
            }}
            className="space-y-3"
          >
            <div className="bg-[#D8E3F2]/50 dark:bg-[#162238] border border-[#334A6E]/30 rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-3 text-sm text-[#1B2C4E] dark:text-[#E6EEF9] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isSuperAdmin}
                  checked={settingsForm.isFreePassOpen ?? true}
                  onChange={(e) => setSettingsForm({ ...settingsForm, isFreePassOpen: e.target.checked })}
                  className="w-4 h-4"
                />
                <span>Free Pass Registrations Open</span>
              </label>
              <p className="text-xs text-[#8A9EBC] ml-7">
                {settingsForm.isFreePassOpen 
                  ? '✅ Users can register for free passes' 
                  : '🚫 Free registrations blocked - users will see "CLOSED" message'}
              </p>
              {isSuperAdmin && (
                <button 
                  type="submit" 
                  className="w-full py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition"
                >
                  Update Free Pass Settings
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
