import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { EventRecord, PremiumQueueRecord, RegistrationRecord } from '../../shared/types';
import {
  computeRegistrantAnalytics,
  scoreRegistrationAnomalies,
  type CohortBucket,
  type VelocityPoint,
} from '../../lib/analyticsEngine';

interface Props {
  events: EventRecord[];
  registrations: RegistrationRecord[];
  premiumQueue: PremiumQueueRecord[];
  premiumPrice: number;
}

type TierFilter = 'all' | 'free' | 'paid';
type VelocityChartMode = 'cumulative' | 'hourly' | 'daily';
type RiskFilter = 'all' | 'high' | 'medium';

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const SvgDonutChart: React.FC<{
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  size?: number;
}> = ({ segments, centerValue, centerLabel, size = 148 }) => {
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  let cumulative = 0;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#D8E3F2]/70 dark:text-[#1E293B]"
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((seg) => {
              const frac = seg.value / total;
              const dash = frac * circumference;
              const offset = -cumulative * circumference;
              cumulative += frac;
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                  className="transition-all duration-500"
                >
                  <title>{`${seg.label}: ${seg.value} (${Math.round(frac * 100)}%)`}</title>
                </circle>
              );
            })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] leading-tight">
          {centerValue}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wide text-[#8A9EBC]">
          {centerLabel}
        </span>
      </div>
    </div>
  );
};

const CumulativeLineChart: React.FC<{
  series: VelocityPoint[];
  capacity: number;
}> = ({ series, capacity }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (series.length === 0) {
    return <p className="text-xs text-[#8A9EBC] py-12 text-center">No timestamped registrations yet.</p>;
  }

  const width = 620;
  const height = 210;
  const pad = { top: 18, right: 20, bottom: 30, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxY = Math.max(
    1,
    capacity,
    ...series.map((p) => Math.max(p.cumulative, p.predicted))
  );
  const xFor = (i: number) =>
    series.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (series.length - 1)) * plotW;
  const yFor = (val: number) => pad.top + plotH - (val / maxY) * plotH;

  const actualPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.cumulative).toFixed(1)}`)
    .join(' ');
  const areaPath = `${actualPath} L ${xFor(series.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
  const olsPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(Math.min(maxY, p.predicted)).toFixed(1)}`)
    .join(' ');

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="space-y-2">
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[380px] h-52">
          <defs>
            <linearGradient id="cumAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2B5797" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2B5797" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {gridTicks.map((t) => {
            const val = Math.round(maxY * t);
            const y = yFor(val);
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray={t === 0 ? undefined : '3 4'}
                  className="text-[#D8E3F2] dark:text-[#243554]"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#8A9EBC] text-[10px] font-medium"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Capacity Reference Line */}
          {capacity > 0 && capacity <= maxY && (
            <g>
              <line
                x1={pad.left}
                y1={yFor(capacity)}
                x2={width - pad.right}
                y2={yFor(capacity)}
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity="0.7"
              />
              <text
                x={width - pad.right - 2}
                y={yFor(capacity) - 5}
                textAnchor="end"
                className="fill-red-500 text-[9px] font-bold"
              >
                Cap: {capacity}
              </text>
            </g>
          )}

          {/* Area & Actual Curve */}
          <path d={areaPath} fill="url(#cumAreaGrad)" />
          <path d={actualPath} fill="none" stroke="#2B5797" strokeWidth="2.5" strokeLinejoin="round" />

          {/* OLS Trendline */}
          {series.length >= 2 && (
            <path
              d={olsPath}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeDasharray="6 4"
            />
          )}

          {/* Data Points & Hover Targets */}
          {series.map((p, i) => {
            const cx = xFor(i);
            const cy = yFor(p.cumulative);
            const isHovered = hoverIdx === i;
            return (
              <g
                key={p.hourLabel}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5 : 2.8}
                  fill={isHovered ? '#f59e0b' : '#2B5797'}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
                <rect
                  x={cx - Math.max(8, plotW / Math.max(series.length * 2, 1))}
                  y={pad.top}
                  width={Math.max(16, plotW / Math.max(series.length, 1))}
                  height={plotH}
                  fill="transparent"
                />
              </g>
            );
          })}

          {/* X-axis Labels */}
          {[0, Math.floor((series.length - 1) / 2), series.length - 1]
            .filter((idx, pos, arr) => arr.indexOf(idx) === pos && idx >= 0)
            .map((idx) => (
              <text
                key={idx}
                x={xFor(idx)}
                y={height - 8}
                textAnchor={idx === 0 ? 'start' : idx === series.length - 1 ? 'end' : 'middle'}
                className="fill-[#8A9EBC] text-[10px]"
              >
                {series[idx].hourLabel}
              </text>
            ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8A9EBC]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#2B5797] inline-block" /> Cumulative Seats
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" /> OLS Forecast
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t border-dashed border-red-500 inline-block" /> Capacity
          </span>
        </div>
        {activePoint ? (
          <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
            {activePoint.hourLabel}: +{activePoint.count} ({activePoint.freeCount}F / {activePoint.paidCount}P) • Total {activePoint.cumulative} • OLS {activePoint.predicted}
          </span>
        ) : (
          <span>Hover over points for exact hourly counts</span>
        )}
      </div>
    </div>
  );
};

const StackedCohortPanel: React.FC<{
  title: string;
  data: CohortBucket[];
  totalActive: number;
  limit?: number;
}> = ({ title, data, totalActive, limit = 8 }) => {
  const rows = data.slice(0, limit);
  const maxTotal = Math.max(1, ...rows.map((r) => r.total));

  return (
    <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{title}</h3>
        <div className="flex items-center gap-2 text-[10px] text-[#8A9EBC]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Conf
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Pend
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-400" /> Hold
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-[#8A9EBC] py-4">No active registration data yet.</p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row) => {
            const sharePct = totalActive > 0 ? Math.round((row.total / totalActive) * 100) : 0;
            const barWidthPct = Math.max(4, Math.round((row.total / maxTotal) * 100));
            const confW = row.total > 0 ? (row.confirmed / row.total) * 100 : 0;
            const pendW = row.total > 0 ? (row.pending / row.total) * 100 : 0;
            const holdW = row.total > 0 ? (row.onHold / row.total) * 100 : 0;
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9] truncate" title={row.label}>
                    {row.label}
                  </span>
                  <span className="text-[11px] text-[#8A9EBC] shrink-0">
                    {row.total} ({sharePct}%) • {row.free}F/{row.paid}P • {row.checkedIn} in
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#D8E3F2]/70 dark:bg-[#1E293B] overflow-hidden">
                  <div
                    className="h-full flex rounded-full overflow-hidden transition-all duration-500"
                    style={{ width: `${barWidthPct}%` }}
                  >
                    {confW > 0 && (
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${confW}%` }}
                        title={`Confirmed: ${row.confirmed}`}
                      />
                    )}
                    {pendW > 0 && (
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${pendW}%` }}
                        title={`Pending: ${row.pending}`}
                      />
                    )}
                    {holdW > 0 && (
                      <div
                        className="h-full bg-orange-400"
                        style={{ width: `${holdW}%` }}
                        title={`On Hold: ${row.onHold}`}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AnalyticsAdminTab: React.FC<Props> = ({
  events,
  registrations,
  premiumQueue,
  premiumPrice,
}) => {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [chartMode, setChartMode] = useState<VelocityChartMode>('cumulative');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [riskSearch, setRiskSearch] = useState('');

  const scopedRegistrations = useMemo(() => {
    if (tierFilter === 'all') return registrations;
    return registrations.filter((r) => r.passType === tierFilter);
  }, [registrations, tierFilter]);

  const anomalies = useMemo(
    () => scoreRegistrationAnomalies(scopedRegistrations),
    [scopedRegistrations]
  );
  const summary = useMemo(
    () =>
      computeRegistrantAnalytics(
        scopedRegistrations,
        events,
        premiumQueue,
        anomalies,
        premiumPrice || 249
      ),
    [scopedRegistrations, events, premiumQueue, anomalies, premiumPrice]
  );

  const flaggedRegs = useMemo(() => {
    const q = riskSearch.trim().toLowerCase();
    return scopedRegistrations
      .map((r) => ({ reg: r, risk: anomalies.get(r.id)! }))
      .filter((item) => {
        if (!item.risk || item.risk.level === 'low') return false;
        if (riskFilter !== 'all' && item.risk.level !== riskFilter) return false;
        if (!q) return true;
        return (
          item.reg.fullName.toLowerCase().includes(q) ||
          item.reg.email.toLowerCase().includes(q) ||
          item.reg.registrationCode.toLowerCase().includes(q) ||
          (item.reg.transactionRef || '').toLowerCase().includes(q) ||
          item.risk.reasons.some((reason) => reason.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.risk.score - a.risk.score);
  }, [scopedRegistrations, anomalies, riskFilter, riskSearch]);

  const maxHourly = Math.max(1, ...summary.velocitySeries.map((v) => v.count));
  const maxDaily = Math.max(1, ...summary.dailySeries.map((d) => d.count));
  const maxHourOfDay = Math.max(1, ...summary.hourOfDayDistribution.map((h) => h.count));
  const maxSignal = Math.max(1, ...summary.anomalySignals.map((s) => s.count));
  const maxRiskHist = Math.max(1, ...summary.riskHistogram.map((b) => b.count));

  const capacityPct =
    summary.forecast.capacity > 0
      ? Math.min(100, Math.round((summary.activeSeats / summary.forecast.capacity) * 100))
      : 0;
  const confirmedPct =
    summary.activeSeats > 0 ? Math.round((summary.confirmedCount / summary.activeSeats) * 100) : 0;

  const exportFlaggedCsv = () => {
    const headers = ['Code', 'Name', 'Email', 'Pass', 'Status', 'UTR', 'RiskLevel', 'RiskScore', 'Signals'];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = flaggedRegs.map(({ reg, risk }) =>
      [
        reg.registrationCode,
        reg.fullName,
        reg.email,
        reg.passType,
        reg.registrationStatus,
        reg.transactionRef,
        risk.level,
        risk.score,
        risk.reasons.join(' | '),
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `awssbg-anomaly-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const funnelStages = [
    { label: 'Total Submissions', count: summary.totalSubmissions, color: '#2B5797' },
    { label: 'Active Seats', count: summary.activeSeats, color: '#3B82F6' },
    { label: 'Verified / Confirmed', count: summary.confirmedCount, color: '#10B981' },
    { label: 'Checked In', count: summary.checkedInCount, color: '#6366F1' },
  ];
  const funnelBase = Math.max(1, funnelStages[0].count);

  return (
    <div className="space-y-6">
      {/* Header + Global Tier Slice Controls */}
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
              Live cohort analytics, OLS velocity sellout forecasting, revenue pipeline, and anomaly scoring.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#D8E3F2]/60 dark:bg-[#162238] p-1 border border-[#D8E3F2] dark:border-[#243554]">
            {([
              ['all', 'All Passes'],
              ['free', 'Free Pass'],
              ['paid', 'Premium Pass'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTierFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  tierFilter === key
                    ? 'bg-[#2B5797] text-white shadow-sm'
                    : 'text-[#1B2C4E] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#1E293B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportFlaggedCsv}
            disabled={flaggedRegs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] hover:border-[#2B5797] disabled:opacity-50 transition"
          >
            <Download className="w-3.5 h-3.5" /> Export Risks CSV
          </button>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Users className="w-3 h-3" /> Active Seats
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9]">
            {summary.activeSeats}/{summary.forecast.capacity}
          </p>
          <div className="h-1.5 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-[#2B5797] dark:bg-[#60A5FA]" style={{ width: `${capacityPct}%` }} />
          </div>
          <p className="text-[10px] text-[#8A9EBC]">
            {summary.freeCount} Free • {summary.paidCount} Premium ({capacityPct}%)
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Confirmed
          </p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-400">
            {summary.confirmedCount} ({confirmedPct}%)
          </p>
          <div className="h-1.5 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: `${confirmedPct}%` }} />
          </div>
          <p className="text-[10px] text-[#8A9EBC]">
            {summary.pendingCount} pending • {summary.onHoldCount} hold
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Activity className="w-3 h-3 text-[#2B5797]" /> Check-In Rate
          </p>
          <p className="text-xl font-black text-[#2B5797] dark:text-[#60A5FA]">
            {summary.checkInRatePct}%
          </p>
          <div className="h-1.5 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-indigo-500" style={{ width: `${summary.checkInRatePct}%` }} />
          </div>
          <p className="text-[10px] text-[#8A9EBC]">{summary.checkedInCount} checked in</p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-amber-500" /> Velocity (OLS)
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9]">
            {summary.forecast.velocityPerHour}/hr
          </p>
          <p className="text-[10px] text-[#8A9EBC]">
            R² = {summary.forecast.rSquared} • {summary.avgSeatsPerActiveDay}/day avg
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <Clock className="w-3 h-3 text-indigo-500" /> Est. Sellout
          </p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9]">
            {summary.forecast.remaining === 0
              ? 'Full'
              : summary.forecast.estimatedHoursToSellout !== null
                ? `${summary.forecast.estimatedHoursToSellout}h`
                : 'N/A'}
          </p>
          <p className="text-[10px] text-[#8A9EBC]">
            {summary.forecast.remaining} left • Peak {summary.peakHourLabel}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC] flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-500" /> Risk Alerts
          </p>
          <p className="text-xl font-black text-red-600 dark:text-red-400">
            {summary.highRiskCount} High
          </p>
          <p className="text-[10px] text-[#8A9EBC]">
            {summary.mediumRiskCount} med • ₹{summary.revenue.confirmedRevenueInr.toLocaleString('en-IN')} rev
          </p>
        </div>
      </div>

      {/* Visual Row 1: Donut Gauges & Pass Tier Status Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Seat Capacity Mix
          </h3>
          <div className="flex items-center gap-5">
            <SvgDonutChart
              centerValue={`${capacityPct}%`}
              centerLabel="Filled"
              size={132}
              segments={[
                { label: 'Free Pass', value: summary.freeCount, color: '#60A5FA' },
                { label: 'Premium Pass', value: summary.paidCount, color: '#2B5797' },
                { label: 'Remaining Seats', value: summary.forecast.remaining, color: '#CBD5E1' },
              ]}
            />
            <div className="space-y-2 text-xs flex-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]" /> Free Pass
                </span>
                <strong>{summary.freeCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2B5797]" /> Premium
                </span>
                <strong>{summary.paidCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" /> Remaining
                </span>
                <strong>{summary.forecast.remaining}</strong>
              </div>
              <div className="pt-1 border-t border-[#D8E3F2] dark:border-[#243554] flex justify-between text-[11px] text-[#8A9EBC]">
                <span>Queue Waiting</span>
                <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">{summary.queueWaitingCount}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Verification Status Breakdown
          </h3>
          <div className="flex items-center gap-5">
            <SvgDonutChart
              centerValue={String(summary.totalSubmissions)}
              centerLabel="Total"
              size={132}
              segments={[
                { label: 'Confirmed', value: summary.confirmedCount, color: '#10B981' },
                { label: 'Pending Verification', value: summary.pendingCount, color: '#F59E0B' },
                { label: 'On Hold', value: summary.onHoldCount, color: '#F97316' },
                { label: 'Revoked', value: summary.revokedCount, color: '#EF4444' },
              ]}
            />
            <div className="space-y-2 text-xs flex-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Confirmed
                </span>
                <strong className="text-emerald-700 dark:text-emerald-400">{summary.confirmedCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pending
                </span>
                <strong className="text-amber-700 dark:text-amber-400">{summary.pendingCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> On Hold
                </span>
                <strong className="text-orange-700 dark:text-orange-400">{summary.onHoldCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#232F3E]/80 dark:text-[#CBD5E1]">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Revoked
                </span>
                <strong className="text-red-600 dark:text-red-400">{summary.revokedCount}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Pass Tier Verification Split
          </h3>
          <div className="space-y-4">
            {([
              { key: 'free', title: 'Free Pass (₹0)', data: summary.tierBreakdown.free },
              {
                key: 'paid',
                title: `Premium Pass (₹${summary.revenue.unitPriceInr})`,
                data: summary.tierBreakdown.paid,
              },
            ] as const).map((tier) => {
              const t = tier.data;
              const confW = t.total > 0 ? (t.confirmed / t.total) * 100 : 0;
              const pendW = t.total > 0 ? (t.pending / t.total) * 100 : 0;
              const holdW = t.total > 0 ? (t.onHold / t.total) * 100 : 0;
              return (
                <div key={tier.key} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{tier.title}</span>
                    <span className="text-[#8A9EBC]">{t.total} active</span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#D8E3F2]/70 dark:bg-[#1E293B] overflow-hidden flex">
                    {confW > 0 && (
                      <div className="h-full bg-emerald-500" style={{ width: `${confW}%` }} title={`Confirmed: ${t.confirmed}`} />
                    )}
                    {pendW > 0 && (
                      <div className="h-full bg-amber-400" style={{ width: `${pendW}%` }} title={`Pending: ${t.pending}`} />
                    )}
                    {holdW > 0 && (
                      <div className="h-full bg-orange-400" style={{ width: `${holdW}%` }} title={`On Hold: ${t.onHold}`} />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[10px] text-[#8A9EBC]">
                    <span><strong className="text-emerald-600 dark:text-emerald-400">{t.confirmed}</strong> verified</span>
                    <span><strong className="text-amber-600 dark:text-amber-400">{t.pending}</strong> pending</span>
                    <span><strong className="text-orange-600 dark:text-orange-400">{t.onHold}</strong> hold</span>
                    <span><strong className="text-indigo-600 dark:text-indigo-400">{t.checkedIn}</strong> in</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Visual Row 2: Interactive Growth / Velocity / Daily Chart + Revenue Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                Registration Momentum &amp; Forecast
              </h3>
              <p className="text-[11px] text-[#8A9EBC]">
                OLS Slope: {summary.forecast.velocityPerHour} seats/hr • R² = {summary.forecast.rSquared}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#D8E3F2]/60 dark:bg-[#162238] p-0.5 text-[11px] font-bold">
              {([
                ['cumulative', 'Cumulative + OLS'],
                ['hourly', 'Hourly Stacked'],
                ['daily', 'Daily Trend'],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartMode(mode)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    chartMode === mode
                      ? 'bg-white dark:bg-[#0B1220] text-[#2B5797] dark:text-[#60A5FA] shadow-sm'
                      : 'text-[#8A9EBC] hover:text-[#1B2C4E] dark:hover:text-[#E6EEF9]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {chartMode === 'cumulative' && (
            <CumulativeLineChart
              series={summary.velocitySeries}
              capacity={summary.forecast.capacity}
            />
          )}

          {chartMode === 'hourly' && (
            summary.velocitySeries.length === 0 ? (
              <p className="text-xs text-[#8A9EBC] py-12 text-center">No timestamped registrations yet.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex items-end gap-1.5 h-48 pt-6">
                  {summary.velocitySeries.map((pt) => {
                    const heightPct = Math.max(6, Math.round((pt.count / maxHourly) * 100));
                    const paidFrac = pt.count > 0 ? (pt.paidCount / pt.count) * 100 : 0;
                    const freeFrac = pt.count > 0 ? (pt.freeCount / pt.count) * 100 : 0;
                    return (
                      <div
                        key={pt.hourLabel}
                        className="flex-1 flex flex-col items-center justify-end h-full group relative"
                        title={`${pt.hourLabel}: +${pt.count} (${pt.freeCount} Free, ${pt.paidCount} Premium • Total ${pt.cumulative})`}
                      >
                        <span className="text-[9px] text-[#8A9EBC] mb-1 opacity-0 group-hover:opacity-100 transition">
                          {pt.count}
                        </span>
                        <div
                          className="w-full rounded-t overflow-hidden flex flex-col justify-end transition-all"
                          style={{ height: `${heightPct}%` }}
                        >
                          {paidFrac > 0 && (
                            <div className="w-full bg-[#2B5797]" style={{ height: `${paidFrac}%` }} />
                          )}
                          {freeFrac > 0 && (
                            <div className="w-full bg-[#60A5FA]" style={{ height: `${freeFrac}%` }} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#8A9EBC]">
                  <span>{summary.velocitySeries[0].hourLabel}</span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#60A5FA]" /> Free
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#2B5797]" /> Premium
                    </span>
                  </div>
                  <span>{summary.velocitySeries[summary.velocitySeries.length - 1].hourLabel}</span>
                </div>
              </div>
            )
          )}

          {chartMode === 'daily' && (
            summary.dailySeries.length === 0 ? (
              <p className="text-xs text-[#8A9EBC] py-12 text-center">No daily registration history yet.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex items-end gap-2 h-48 pt-6 overflow-x-auto">
                  {summary.dailySeries.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.count / maxDaily) * 100));
                    const paidFrac = day.count > 0 ? (day.paidCount / day.count) * 100 : 0;
                    const freeFrac = day.count > 0 ? (day.freeCount / day.count) * 100 : 0;
                    return (
                      <div
                        key={day.dateLabel}
                        className="flex-1 min-w-[28px] flex flex-col items-center justify-end h-full group"
                        title={`${day.dateLabel}: ${day.count} (${day.freeCount} Free, ${day.paidCount} Premium • Cum: ${day.cumulative})`}
                      >
                        <span className="text-[10px] font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">
                          {day.count}
                        </span>
                        <div
                          className="w-full max-w-[44px] rounded-t overflow-hidden flex flex-col justify-end"
                          style={{ height: `${heightPct}%` }}
                        >
                          {paidFrac > 0 && (
                            <div className="w-full bg-[#2B5797]" style={{ height: `${paidFrac}%` }} />
                          )}
                          {freeFrac > 0 && (
                            <div className="w-full bg-[#60A5FA]" style={{ height: `${freeFrac}%` }} />
                          )}
                        </div>
                        <span className="text-[9px] text-[#8A9EBC] mt-1.5 whitespace-nowrap">
                          {day.dateLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>

        {/* Revenue & Financial Pipeline */}
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-emerald-500" /> Revenue &amp; Pipeline Snapshot
            </h3>
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                Confirmed Revenue (₹{summary.revenue.unitPriceInr}/pass)
              </p>
              <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                ₹{summary.revenue.confirmedRevenueInr.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                {summary.paidConfirmedCount} verified paid passes
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">Pending / On-Hold Value</span>
                <strong className="text-amber-700 dark:text-amber-400">
                  ₹{summary.revenue.pendingRevenueInr.toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">Projected Total (Active Paid)</span>
                <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">
                  ₹{summary.revenue.projectedRevenueInr.toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#8A9EBC]">Realization Progress</span>
                  <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">
                    {summary.revenue.realizationPct}%
                  </strong>
                </div>
                <div className="h-2 rounded-full bg-[#D8E3F2] dark:bg-[#1E293B] overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${summary.revenue.realizationPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#8A9EBC]">Queue Waiting</span>
              <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">
                {summary.queueWaitingCount} ({summary.revenue.queueAlreadyPaidCount} pre-paid)
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A9EBC]">Queue Pipeline Value</span>
              <strong className="text-[#2B5797] dark:text-[#60A5FA]">
                ₹{summary.revenue.queuePotentialInr.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Row 3: Conversion Funnel & 24-Hour Activity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Registration Conversion Funnel
          </h3>
          <div className="space-y-3">
            {funnelStages.map((stage, idx) => {
              const pctOfTop = Math.round((stage.count / funnelBase) * 100);
              const prevCount = idx > 0 ? funnelStages[idx - 1].count : stage.count;
              const stepPct = prevCount > 0 ? Math.round((stage.count / prevCount) * 100) : 0;
              return (
                <div key={stage.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                      {stage.label}
                    </span>
                    <span className="text-[#8A9EBC]">
                      <strong className="text-[#1B2C4E] dark:text-[#E6EEF9]">{stage.count}</strong>{' '}
                      ({pctOfTop}%{idx > 0 ? ` • ${stepPct}% step` : ''})
                    </span>
                  </div>
                  <div className="h-5 rounded-lg bg-[#D8E3F2]/50 dark:bg-[#1E293B] overflow-hidden flex items-center">
                    <div
                      className="h-full rounded-lg transition-all duration-500"
                      style={{
                        width: `${Math.max(stage.count > 0 ? 3 : 0, pctOfTop)}%`,
                        backgroundColor: stage.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
              24-Hour Registration Activity Heatmap
            </h3>
            <span className="text-[11px] font-semibold text-[#2B5797] dark:text-[#60A5FA]">
              Peak: {summary.peakHourLabel}
            </span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
            {summary.hourOfDayDistribution.map((b) => {
              const intensity = b.count / maxHourOfDay;
              const bgClass =
                b.count === 0
                  ? 'bg-[#D8E3F2]/40 dark:bg-[#1E293B] text-[#8A9EBC]'
                  : intensity >= 0.75
                    ? 'bg-[#1B2C4E] dark:bg-[#60A5FA] text-white dark:text-[#0B1220]'
                    : intensity >= 0.45
                      ? 'bg-[#2B5797] text-white'
                      : intensity >= 0.2
                        ? 'bg-[#60A5FA]/70 text-[#1B2C4E] dark:text-white'
                        : 'bg-[#60A5FA]/25 text-[#1B2C4E] dark:text-[#CBD5E1]';
              return (
                <div
                  key={b.hour}
                  title={`${b.label}: ${b.count} registrations (${b.freeCount} Free, ${b.paidCount} Premium)`}
                  className={`rounded-lg p-2 text-center transition hover:scale-105 ${bgClass}`}
                >
                  <p className="text-[9px] font-semibold opacity-80">{String(b.hour).padStart(2, '0')}h</p>
                  <p className="text-xs font-black">{b.count}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Visual Row 4: Stacked Cohort Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <StackedCohortPanel
          title="Top Branches"
          data={summary.byBranch}
          totalActive={summary.activeSeats}
          limit={8}
        />
        <StackedCohortPanel
          title="Year / Semester Distribution"
          data={summary.byYear}
          totalActive={summary.activeSeats}
          limit={8}
        />
        <StackedCohortPanel
          title="Department / School Breakdown"
          data={summary.byDepartment}
          totalActive={summary.activeSeats}
          limit={8}
        />
        <StackedCohortPanel
          title="Residence Type Breakdown"
          data={summary.byResidence}
          totalActive={summary.activeSeats}
          limit={6}
        />
      </div>

      {/* Visual Row 5: Risk Histogram, Anomaly Signal Breakdown & Data Quality */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Risk Score Distribution
          </h3>
          <div className="space-y-3">
            {summary.riskHistogram.map((bucket) => {
              const barPct = Math.max(bucket.count > 0 ? 4 : 0, Math.round((bucket.count / maxRiskHist) * 100));
              const color =
                bucket.level === 'high'
                  ? 'bg-red-500'
                  : bucket.level === 'medium'
                    ? 'bg-amber-400'
                    : 'bg-emerald-500';
              return (
                <div key={bucket.level} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                      {bucket.label} <span className="text-[#8A9EBC] font-normal">({bucket.range})</span>
                    </span>
                    <strong>{bucket.count}</strong>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#D8E3F2]/70 dark:bg-[#1E293B] overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${barPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            Triggered Anomaly Signals
          </h3>
          {summary.anomalySignals.length === 0 ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 py-4">
              Zero anomaly signals triggered across active records.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.anomalySignals.slice(0, 6).map((sig) => (
                <div key={sig.signal} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">{sig.signal}</span>
                    <strong className="text-amber-700 dark:text-amber-400">{sig.count}</strong>
                  </div>
                  <div className="h-2 rounded-full bg-[#D8E3F2]/70 dark:bg-[#1E293B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${Math.max(5, Math.round((sig.count / maxSignal) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" /> Data Quality &amp; Integrity
          </h3>
          <div className="flex items-center gap-4">
            <SvgDonutChart
              centerValue={`${summary.dataQuality.completenessPct}%`}
              centerLabel="Score"
              size={96}
              segments={[
                { label: 'Complete', value: summary.dataQuality.completenessPct, color: '#10B981' },
                {
                  label: 'Missing',
                  value: Math.max(0, 100 - summary.dataQuality.completenessPct),
                  color: '#CBD5E1',
                },
              ]}
            />
            <div className="space-y-1.5 text-[11px] flex-1">
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">VITB Emails</span>
                <strong>{summary.dataQuality.validVitbEmails}/{summary.activeSeats}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">Valid 10-digit Phones</span>
                <strong>{summary.dataQuality.validPhones}/{summary.activeSeats}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">Paid Proof Uploaded</span>
                <strong>{summary.dataQuality.paidWithProof}/{summary.dataQuality.paidTotal}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A9EBC]">Paid UTR Present</span>
                <strong>{summary.dataQuality.paidWithUtr}/{summary.dataQuality.paidTotal}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anomaly Detection Table */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Anomaly &amp; Payment Risk Queue ({flaggedRegs.length} flagged)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              placeholder="Filter code, name, UTR, signal..."
              value={riskSearch}
              onChange={(e) => setRiskSearch(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] w-52"
            />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as RiskFilter)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
            >
              <option value="all">All Flagged</option>
              <option value="high">High Risk Only</option>
              <option value="medium">Medium Risk Only</option>
            </select>
          </div>
        </div>
        {flaggedRegs.length === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 py-2">
            No medium or high risk anomalies matching current filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-[#8A9EBC] border-b border-[#D8E3F2] dark:border-[#243554]">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Pass / UTR</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Risk</th>
                  <th className="py-2">Signals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E3F2]/60 dark:divide-[#243554]/60">
                {flaggedRegs.slice(0, 30).map(({ reg, risk }) => (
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
                    <td className="py-2 pr-3 text-[10px] uppercase font-bold text-[#8A9EBC]">
                      {reg.registrationStatus.replace('_', ' ')}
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
