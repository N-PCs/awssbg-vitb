import React, { useMemo } from 'react';
import { Activity, AlertTriangle, BarChart3, CheckCircle2, Clock, TrendingUp, Users } from 'lucide-react';
import type { EventRecord, PremiumQueueRecord, RegistrationRecord } from '../../shared/types';
import { computeRegistrantAnalytics, scoreRegistrationAnomalies } from '../../lib/analyticsEngine';

interface Props {
  events: EventRecord[];
  registrations: RegistrationRecord[];
  premiumQueue: PremiumQueueRecord[];
  premiumPrice: number;
}

export const AnalyticsAdminTab: React.FC<Props> = ({
  events,
  registrations,
  premiumQueue,
  premiumPrice,
}) => {
  const anomalies = useMemo(() => scoreRegistrationAnomalies(registrations), [registrations]);
  const summary = useMemo(
    () => computeRegistrantAnalytics(registrations, events, premiumQueue, anomalies),
    [registrations, events, premiumQueue, anomalies]
  );

  const flaggedRegs = useMemo(
    () =>
      registrations
        .map((r) => ({ reg: r, risk: anomalies.get(r.id)! }))
        .filter((item) => item.risk && item.risk.level !== 'low')
        .sort((a, b) => b.risk.score - a.risk.score)
        .slice(0, 20),
    [registrations, anomalies]
  );

  const maxHourly = Math.max(1, ...summary.velocitySeries.map((v) => v.count));
  const confirmedPct =
    summary.activeSeats > 0 ? Math.round((summary.confirmedCount / summary.activeSeats) * 100) : 0;
  const estRevenue = summary.paidConfirmedCount * (premiumPrice || 249);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" />
          <div>
            <h2
              className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Registrant Data Science &amp; Anomaly Insights
            </h2>
            <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75">
              Live cohort analytics, OLS velocity sellout forecasting, and payment/identity anomaly scoring.
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Users className="w-3 h-3" /> Active Seats
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
            {summary.activeSeats}/{summary.forecast.capacity}
          </p>
          <p className="text-[11px] text-[#8A9EBC]">
            {summary.freeCount} Free • {summary.paidCount} Premium
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Confirmed
          </p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {summary.confirmedCount} ({confirmedPct}%)
          </p>
          <p className="text-[11px] text-[#8A9EBC]">
            {summary.pendingCount} pending • {summary.onHoldCount} hold
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Activity className="w-3 h-3 text-[#2B5797]" /> Check-In Rate
          </p>
          <p className="text-xl font-black text-[#2B5797] dark:text-[#60A5FA] mt-1">
            {summary.checkInRatePct}%
          </p>
          <p className="text-[11px] text-[#8A9EBC]">
            {summary.checkedInCount} checked in
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-amber-500" /> Velocity (OLS)
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
            {summary.forecast.velocityPerHour}/hr
          </p>
          <p className="text-[11px] text-[#8A9EBC]">R² = {summary.forecast.rSquared}</p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Clock className="w-3 h-3 text-indigo-500" /> Est. Sellout
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
            {summary.forecast.remaining === 0
              ? 'Full'
              : summary.forecast.estimatedHoursToSellout !== null
                ? `${summary.forecast.estimatedHoursToSellout}h`
                : 'N/A'}
          </p>
          <p className="text-[11px] text-[#8A9EBC]">
            {summary.forecast.remaining} left • {summary.queueWaitingCount} queued
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-500" /> Risk Alerts
          </p>
          <p className="text-xl font-black text-red-600 dark:text-red-400 mt-1">
            {summary.highRiskCount} High
          </p>
          <p className="text-[11px] text-[#8A9EBC]">
            {summary.mediumRiskCount} medium • ₹{estRevenue.toLocaleString('en-IN')} rev
          </p>
        </div>
      </div>

      {/* Velocity Series + Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
              Hourly Registration Velocity (Last 24 Active Hours)
            </h3>
            <span className="text-xs text-[#8A9EBC]">
              Slope: {summary.forecast.velocityPerHour} seats/hr
            </span>
          </div>
          {summary.velocitySeries.length === 0 ? (
            <p className="text-xs text-[#8A9EBC] py-8 text-center">No timestamped registrations yet.</p>
          ) : (
            <div className="flex items-end gap-1.5 h-36 pt-4">
              {summary.velocitySeries.map((pt) => {
                const heightPct = Math.max(8, Math.round((pt.count / maxHourly) * 100));
                return (
                  <div
                    key={pt.hourLabel}
                    className="flex-1 flex flex-col items-center justify-end h-full group relative"
                    title={`${pt.hourLabel}: +${pt.count} (Total: ${pt.cumulative})`}
                  >
                    <span className="text-[9px] text-[#8A9EBC] mb-1 opacity-0 group-hover:opacity-100 transition">
                      {pt.count}
                    </span>
                    <div
                      className="w-full rounded-t bg-[#2B5797] dark:bg-[#60A5FA] hover:bg-amber-500 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Residence & Funnel Summary */}
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Residence &amp; Funnel Breakdown
          </h3>
          <div className="space-y-2.5">
            {summary.byResidence.map((item) => {
              const pct =
                summary.activeSeats > 0 ? Math.round((item.total / summary.activeSeats) * 100) : 0;
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                      {item.label}
                    </span>
                    <span className="text-[#8A9EBC]">
                      {item.total} ({pct}%) • {item.confirmed} conf
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
                    <div
                      className="h-full bg-[#2B5797] dark:bg-[#60A5FA]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-3 text-xs text-[#8A9EBC] space-y-1">
            <div className="flex justify-between">
              <span>Total Submissions</span>
              <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">{summary.totalSubmissions}</strong>
            </div>
            <div className="flex justify-between">
              <span>Cancelled / Revoked</span>
              <strong className="text-red-600 dark:text-red-400">{summary.revokedCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Branch & Year Cohorts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          { title: 'Top Branches', data: summary.byBranch.slice(0, 8) },
          { title: 'Year / Semester Distribution', data: summary.byYear.slice(0, 8) },
        ].map((panel) => (
          <div
            key={panel.title}
            className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm"
          >
            <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{panel.title}</h3>
            <div className="space-y-2">
              {panel.data.length === 0 ? (
                <p className="text-xs text-[#8A9EBC]">No active registration data yet.</p>
              ) : (
                panel.data.map((row) => {
                  const pct =
                    summary.activeSeats > 0 ? Math.round((row.total / summary.activeSeats) * 100) : 0;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                          {row.label}
                        </span>
                        <span className="text-[#8A9EBC]">
                          {row.total} ({pct}%) • {row.confirmed} conf • {row.checkedIn} in
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 dark:bg-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Anomaly Detection Table */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Anomaly &amp; Payment Risk Queue ({flaggedRegs.length} flagged)
          </h3>
          <span className="text-xs text-[#8A9EBC]">
            Scores duplicate UTRs, roll mismatches, shared phones &amp; submission bursts
          </span>
        </div>
        {flaggedRegs.length === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 py-2">
            No medium or high risk anomalies detected across current registrations.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-[#8A9EBC] border-b border-[#D8E3F2] dark:border-[#243554]">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Pass / UTR</th>
                  <th className="py-2 pr-3">Risk</th>
                  <th className="py-2">Signals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E3F2]/60 dark:divide-[#243554]/60">
                {flaggedRegs.map(({ reg, risk }) => (
                  <tr key={reg.id}>
                    <td className="py-2 pr-3 font-mono font-bold text-[#2B5797] dark:text-[#60A5FA]">
                      {reg.registrationCode}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                        {reg.fullName}
                      </span>
                      <span className="block text-[10px] text-[#8A9EBC]">{reg.email}</span>
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px]">
                      {reg.passType.toUpperCase()} {reg.transactionRef ? `• ${reg.transactionRef}` : ''}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                          risk.level === 'high'
                            ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {risk.level} ({risk.score})
                      </span>
                    </td>
                    <td className="py-2 text-[#232F3E]/85 dark:text-[#CBD5E1]/85">
                      {risk.reasons.join(' • ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
