import type { EventRecord, PremiumQueueRecord, RegistrationRecord } from '../shared/types';

export type AnomalyLevel = 'low' | 'medium' | 'high';

export interface AnomalyAssessment {
  registrationId: string;
  score: number;
  level: AnomalyLevel;
  reasons: string[];
}

export interface CohortBucket {
  label: string;
  total: number;
  confirmed: number;
  pending: number;
  onHold: number;
  free: number;
  paid: number;
  checkedIn: number;
}

export interface VelocityPoint {
  hourLabel: string;
  count: number;
  freeCount: number;
  paidCount: number;
  cumulative: number;
  predicted: number;
}

export interface DailyPoint {
  dateLabel: string;
  count: number;
  freeCount: number;
  paidCount: number;
  cumulative: number;
}

export interface HourOfDayBucket {
  hour: number;
  label: string;
  count: number;
  freeCount: number;
  paidCount: number;
}

export interface RiskHistogramBucket {
  level: AnomalyLevel;
  label: string;
  range: string;
  count: number;
}

export interface AnomalySignalCount {
  signal: string;
  count: number;
}

export interface TierStatusCounts {
  total: number;
  confirmed: number;
  pending: number;
  onHold: number;
  checkedIn: number;
}

export interface RevenueMetrics {
  unitPriceInr: number;
  confirmedRevenueInr: number;
  pendingRevenueInr: number;
  projectedRevenueInr: number;
  realizationPct: number;
  queueAlreadyPaidCount: number;
  queuePotentialInr: number;
}

export interface DataQualityMetrics {
  validVitbEmails: number;
  validPhones: number;
  paidWithProof: number;
  paidWithUtr: number;
  paidTotal: number;
  completenessPct: number;
}

export interface SelloutForecast {
  currentOccupied: number;
  capacity: number;
  remaining: number;
  velocityPerHour: number;
  rSquared: number;
  estimatedHoursToSellout: number | null;
  predictedSelloutIso: string | null;
}

export interface RegistrantAnalyticsSummary {
  totalSubmissions: number;
  activeSeats: number;
  confirmedCount: number;
  pendingCount: number;
  onHoldCount: number;
  revokedCount: number;
  checkedInCount: number;
  checkInRatePct: number;
  freeCount: number;
  paidCount: number;
  paidConfirmedCount: number;
  queueWaitingCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  tierBreakdown: {
    free: TierStatusCounts;
    paid: TierStatusCounts;
  };
  revenue: RevenueMetrics;
  dataQuality: DataQualityMetrics;
  byBranch: CohortBucket[];
  byDepartment: CohortBucket[];
  byYear: CohortBucket[];
  byResidence: CohortBucket[];
  velocitySeries: VelocityPoint[];
  dailySeries: DailyPoint[];
  hourOfDayDistribution: HourOfDayBucket[];
  peakHourLabel: string;
  avgSeatsPerActiveDay: number;
  riskHistogram: RiskHistogramBucket[];
  anomalySignals: AnomalySignalCount[];
  forecast: SelloutForecast;
}

const ACTIVE_STATUSES = new Set(['confirmed', 'pending_verification', 'on_hold', 'waitlisted']);
const REG_TOKEN_IN_EMAIL_RE = /\.([0-9]{2}[a-z]{2,4}[0-9]{4,6})@/i;

function normalizePhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeUtr(utr: string): string {
  return (utr || '').trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Scores each registration (0-100) using deterministic fraud/anomaly heuristics:
 * duplicate UTRs, email/regNumber roll mismatch, suspicious UTR patterns,
 * shared phone numbers, and burst submissions.
 */
export function scoreRegistrationAnomalies(
  registrations: RegistrationRecord[]
): Map<string, AnomalyAssessment> {
  const utrCounts = new Map<string, number>();
  const phoneCounts = new Map<string, number>();

  for (const r of registrations) {
    if (!ACTIVE_STATUSES.has(r.registrationStatus)) continue;
    const utr = normalizeUtr(r.transactionRef || '');
    if (r.passType === 'paid' && utr) {
      utrCounts.set(utr, (utrCounts.get(utr) || 0) + 1);
    }
    const phone = normalizePhone(r.phone);
    if (phone.length === 10) {
      phoneCounts.set(phone, (phoneCounts.get(phone) || 0) + 1);
    }
  }

  // Group timestamps by phone to detect burst submissions within 5 minutes
  const phoneTimes = new Map<string, number[]>();
  for (const r of registrations) {
    const phone = normalizePhone(r.phone);
    const ts = Date.parse(r.createdAt);
    if (phone.length === 10 && Number.isFinite(ts)) {
      const list = phoneTimes.get(phone) || [];
      list.push(ts);
      phoneTimes.set(phone, list);
    }
  }

  const results = new Map<string, AnomalyAssessment>();

  for (const r of registrations) {
    let score = 0;
    const reasons: string[] = [];

    const utr = normalizeUtr(r.transactionRef || '');
    if (r.passType === 'paid') {
      if (!utr) {
        score += 35;
        reasons.push('Missing UTR/transaction reference on paid pass');
      } else {
        if ((utrCounts.get(utr) || 0) > 1) {
          score += 55;
          reasons.push(`Duplicate UTR (${utr}) across multiple active registrations`);
        }
        if (utr.length < 8 || /^(.)\1+$/.test(utr)) {
          score += 30;
          reasons.push('Suspicious or malformed UTR pattern');
        }
      }
    }

    const emailMatch = (r.email || '').match(REG_TOKEN_IN_EMAIL_RE);
    const cleanReg = (r.regNumber || '').trim().toUpperCase();
    if (emailMatch && cleanReg && emailMatch[1].toUpperCase() !== cleanReg) {
      score += 30;
      reasons.push(`Email roll (${emailMatch[1].toUpperCase()}) differs from Reg No (${cleanReg})`);
    }

    const phone = normalizePhone(r.phone);
    if (phone.length === 10 && (phoneCounts.get(phone) || 0) > 1) {
      score += 20;
      reasons.push('Phone number shared across multiple active registrations');
    }

    if (phone.length === 10) {
      const times = phoneTimes.get(phone) || [];
      const ts = Date.parse(r.createdAt);
      if (Number.isFinite(ts)) {
        const nearby = times.filter((t) => Math.abs(t - ts) <= 5 * 60_000).length;
        if (nearby >= 3) {
          score += 20;
          reasons.push('Burst submissions within 5-minute window');
        }
      }
    }

    const clamped = Math.min(100, score);
    const level: AnomalyLevel = clamped >= 50 ? 'high' : clamped >= 25 ? 'medium' : 'low';
    results.set(r.id, { registrationId: r.id, score: clamped, level, reasons });
  }

  return results;
}

function buildCohortBuckets(
  registrations: RegistrationRecord[],
  keyFn: (r: RegistrationRecord) => string
): CohortBucket[] {
  const map = new Map<string, CohortBucket>();
  for (const r of registrations) {
    if (!ACTIVE_STATUSES.has(r.registrationStatus)) continue;
    const label = keyFn(r).trim() || 'Unspecified';
    const existing = map.get(label) || {
      label,
      total: 0,
      confirmed: 0,
      pending: 0,
      onHold: 0,
      free: 0,
      paid: 0,
      checkedIn: 0,
    };
    existing.total += 1;
    if (r.registrationStatus === 'confirmed') existing.confirmed += 1;
    else if (r.registrationStatus === 'pending_verification') existing.pending += 1;
    else if (r.registrationStatus === 'on_hold') existing.onHold += 1;
    if (r.passType === 'paid') existing.paid += 1;
    else existing.free += 1;
    if (r.checkedIn) existing.checkedIn += 1;
    map.set(label, existing);
  }
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

function buildDailyAndHourlySeries(activeRegs: RegistrationRecord[]): {
  dailySeries: DailyPoint[];
  hourOfDayDistribution: HourOfDayBucket[];
  peakHourLabel: string;
  avgSeatsPerActiveDay: number;
} {
  const hourBuckets: HourOfDayBucket[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    count: 0,
    freeCount: 0,
    paidCount: 0,
  }));

  const dailyMap = new Map<number, { count: number; freeCount: number; paidCount: number }>();

  for (const r of activeRegs) {
    const ts = Date.parse(r.createdAt);
    if (!Number.isFinite(ts)) continue;
    const d = new Date(ts);
    const hr = d.getHours();
    hourBuckets[hr].count += 1;
    if (r.passType === 'paid') hourBuckets[hr].paidCount += 1;
    else hourBuckets[hr].freeCount += 1;

    const dayKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const existing = dailyMap.get(dayKey) || { count: 0, freeCount: 0, paidCount: 0 };
    existing.count += 1;
    if (r.passType === 'paid') existing.paidCount += 1;
    else existing.freeCount += 1;
    dailyMap.set(dayKey, existing);
  }

  const dayKeys = Array.from(dailyMap.keys()).sort((a, b) => a - b);
  let cumulative = 0;
  const dailySeries: DailyPoint[] = dayKeys.map((k) => {
    const entry = dailyMap.get(k)!;
    cumulative += entry.count;
    const d = new Date(k);
    const dateLabel = `${String(d.getDate()).padStart(2, '0')} ${d.toLocaleString('en-US', {
      month: 'short',
    })}`;
    return {
      dateLabel,
      count: entry.count,
      freeCount: entry.freeCount,
      paidCount: entry.paidCount,
      cumulative,
    };
  });

  let peak = hourBuckets[0];
  for (const b of hourBuckets) {
    if (b.count > peak.count) peak = b;
  }
  const peakHourLabel = peak.count > 0 ? `${peak.label} (${peak.count})` : 'N/A';
  const avgSeatsPerActiveDay =
    dailySeries.length > 0 ? Number((activeRegs.length / dailySeries.length).toFixed(1)) : 0;

  return { dailySeries, hourOfDayDistribution: hourBuckets, peakHourLabel, avgSeatsPerActiveDay };
}

/**
 * Computes ordinary least squares (OLS) linear regression on cumulative hourly
 * registrations to forecast remaining time until event sellout.
 */
function computeVelocityAndForecast(
  activeRegs: RegistrationRecord[],
  capacity: number
): { velocitySeries: VelocityPoint[]; forecast: SelloutForecast } {
  const sorted = [...activeRegs]
    .map((r) => ({ r, ts: Date.parse(r.createdAt) }))
    .filter((item) => Number.isFinite(item.ts))
    .sort((a, b) => a.ts - b.ts);

  const currentOccupied = activeRegs.length;
  const remaining = Math.max(0, capacity - currentOccupied);

  if (sorted.length === 0) {
    return {
      velocitySeries: [],
      forecast: {
        currentOccupied,
        capacity,
        remaining,
        velocityPerHour: 0,
        rSquared: 0,
        estimatedHoursToSellout: null,
        predictedSelloutIso: null,
      },
    };
  }

  const bucketMs = 60 * 60 * 1000;
  const bucketMap = new Map<number, { total: number; free: number; paid: number }>();
  for (const item of sorted) {
    const bucket = Math.floor(item.ts / bucketMs) * bucketMs;
    const prev = bucketMap.get(bucket) || { total: 0, free: 0, paid: 0 };
    prev.total += 1;
    if (item.r.passType === 'paid') prev.paid += 1;
    else prev.free += 1;
    bucketMap.set(bucket, prev);
  }

  const bucketKeys = Array.from(bucketMap.keys()).sort((a, b) => a - b);
  const recentKeys = bucketKeys.slice(-24);
  let cumulative = 0;
  const velocitySeries: VelocityPoint[] = [];

  // Offset cumulative by any earlier buckets outside the 24-bucket display window
  for (const k of bucketKeys) {
    if (k < recentKeys[0]) cumulative += bucketMap.get(k)?.total || 0;
  }

  for (const k of recentKeys) {
    const entry = bucketMap.get(k) || { total: 0, free: 0, paid: 0 };
    cumulative += entry.total;
    const d = new Date(k);
    const hourLabel = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:00`;
    velocitySeries.push({
      hourLabel,
      count: entry.total,
      freeCount: entry.free,
      paidCount: entry.paid,
      cumulative,
      predicted: cumulative,
    });
  }

  // OLS regression over recent hourly cumulative series
  const n = velocitySeries.length;
  let slope = 0;
  let intercept = n > 0 ? velocitySeries[0].cumulative : 0;
  let rSquared = 0;

  if (n >= 2) {
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += velocitySeries[i].cumulative;
      sumXY += i * velocitySeries[i].cumulative;
      sumXX += i * i;
    }
    const denom = n * sumXX - sumX * sumX;
    if (denom > 0) {
      slope = Math.max(0, (n * sumXY - sumX * sumY) / denom);
      const meanY = sumY / n;
      intercept = meanY - slope * (sumX / n);
      let ssRes = 0;
      let ssTot = 0;
      for (let i = 0; i < n; i++) {
        const pred = intercept + slope * i;
        velocitySeries[i].predicted = Number(Math.max(0, pred).toFixed(1));
        ssRes += (velocitySeries[i].cumulative - pred) ** 2;
        ssTot += (velocitySeries[i].cumulative - meanY) ** 2;
      }
      rSquared = ssTot > 0 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 1;
    }
  } else if (n === 1) {
    slope = velocitySeries[0].count;
  }

  const estimatedHoursToSellout =
    remaining === 0 ? 0 : slope > 0.05 ? Number((remaining / slope).toFixed(1)) : null;
  const predictedSelloutIso =
    estimatedHoursToSellout !== null
      ? new Date(Date.now() + estimatedHoursToSellout * bucketMs).toISOString()
      : null;

  return {
    velocitySeries,
    forecast: {
      currentOccupied,
      capacity,
      remaining,
      velocityPerHour: Number(slope.toFixed(2)),
      rSquared: Number(rSquared.toFixed(3)),
      estimatedHoursToSellout,
      predictedSelloutIso,
    },
  };
}

function classifyAnomalySignal(reason: string): string {
  const lower = reason.toLowerCase();
  if (lower.includes('duplicate utr')) return 'Duplicate UTR';
  if (lower.includes('missing utr')) return 'Missing UTR';
  if (lower.includes('suspicious') || lower.includes('malformed')) return 'Malformed UTR';
  if (lower.includes('email roll')) return 'Email/Roll Mismatch';
  if (lower.includes('phone number shared')) return 'Shared Phone';
  if (lower.includes('burst')) return 'Submission Burst';
  return 'Other Signal';
}

export function computeRegistrantAnalytics(
  registrations: RegistrationRecord[],
  events: EventRecord[],
  premiumQueue: PremiumQueueRecord[] = [],
  anomalies?: Map<string, AnomalyAssessment>,
  premiumPrice = 249
): RegistrantAnalyticsSummary {
  const anomalyMap = anomalies || scoreRegistrationAnomalies(registrations);
  const activeRegs = registrations.filter((r) => ACTIVE_STATUSES.has(r.registrationStatus));
  const confirmedCount = registrations.filter((r) => r.registrationStatus === 'confirmed').length;
  const pendingCount = registrations.filter((r) => r.registrationStatus === 'pending_verification').length;
  const onHoldCount = registrations.filter((r) => r.registrationStatus === 'on_hold').length;
  const revokedCount = registrations.filter(
    (r) => r.registrationStatus === 'revoked'
  ).length;
  const checkedInCount = registrations.filter((r) => r.checkedIn).length;
  const checkInRatePct =
    confirmedCount > 0 ? Math.round((checkedInCount / confirmedCount) * 100) : 0;

  const freeActive = activeRegs.filter((r) => r.passType === 'free');
  const paidActive = activeRegs.filter((r) => r.passType === 'paid');
  const freeCount = freeActive.length;
  const paidCount = paidActive.length;
  const paidConfirmedCount = paidActive.filter((r) => r.registrationStatus === 'confirmed').length;

  const makeTierCounts = (list: RegistrationRecord[]): TierStatusCounts => ({
    total: list.length,
    confirmed: list.filter((r) => r.registrationStatus === 'confirmed').length,
    pending: list.filter((r) => r.registrationStatus === 'pending_verification').length,
    onHold: list.filter((r) => r.registrationStatus === 'on_hold').length,
    checkedIn: list.filter((r) => r.checkedIn).length,
  });

  const unitPriceInr = premiumPrice > 0 ? premiumPrice : 249;
  const confirmedRevenueInr = paidConfirmedCount * unitPriceInr;
  const pendingPaidCount = paidActive.filter(
    (r) => r.registrationStatus === 'pending_verification' || r.registrationStatus === 'on_hold'
  ).length;
  const pendingRevenueInr = pendingPaidCount * unitPriceInr;
  const projectedRevenueInr = confirmedRevenueInr + pendingRevenueInr;
  const realizationPct =
    projectedRevenueInr > 0 ? Math.round((confirmedRevenueInr / projectedRevenueInr) * 100) : 0;
  const queueWaiting = premiumQueue.filter((q) => q.status === 'waiting');
  const queueAlreadyPaidCount = queueWaiting.filter((q) => q.alreadyPaid).length;

  const validVitbEmails = activeRegs.filter((r) =>
    (r.email || '').toLowerCase().endsWith('@vitbhopal.ac.in')
  ).length;
  const validPhones = activeRegs.filter((r) => normalizePhone(r.phone).length === 10).length;
  const paidWithProof = paidActive.filter((r) => Boolean((r.paymentProofUrl || '').trim())).length;
  const paidWithUtr = paidActive.filter((r) => Boolean(normalizeUtr(r.transactionRef || ''))).length;
  const totalChecks = activeRegs.length * 2 + paidActive.length * 2;
  const passedChecks = validVitbEmails + validPhones + paidWithProof + paidWithUtr;
  const completenessPct = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;

  const primaryEvent = events[0];
  const capacity = primaryEvent?.maxCapacity || 350;
  const { velocitySeries, forecast } = computeVelocityAndForecast(activeRegs, capacity);
  const { dailySeries, hourOfDayDistribution, peakHourLabel, avgSeatsPerActiveDay } =
    buildDailyAndHourlySeries(activeRegs);

  let highRiskCount = 0;
  let mediumRiskCount = 0;
  let lowRiskCount = 0;
  const signalMap = new Map<string, number>();

  for (const a of anomalyMap.values()) {
    if (a.level === 'high') highRiskCount += 1;
    else if (a.level === 'medium') mediumRiskCount += 1;
    else lowRiskCount += 1;
    for (const reason of a.reasons) {
      const label = classifyAnomalySignal(reason);
      signalMap.set(label, (signalMap.get(label) || 0) + 1);
    }
  }

  const riskHistogram: RiskHistogramBucket[] = [
    { level: 'low', label: 'Low Risk', range: '0–24', count: lowRiskCount },
    { level: 'medium', label: 'Medium Risk', range: '25–49', count: mediumRiskCount },
    { level: 'high', label: 'High Risk', range: '50–100', count: highRiskCount },
  ];

  const anomalySignals: AnomalySignalCount[] = Array.from(signalMap.entries())
    .map(([signal, count]) => ({ signal, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalSubmissions: registrations.length,
    activeSeats: activeRegs.length,
    confirmedCount,
    pendingCount,
    onHoldCount,
    revokedCount,
    checkedInCount,
    checkInRatePct,
    freeCount,
    paidCount,
    paidConfirmedCount,
    queueWaitingCount: queueWaiting.length,
    highRiskCount,
    mediumRiskCount,
    lowRiskCount,
    tierBreakdown: {
      free: makeTierCounts(freeActive),
      paid: makeTierCounts(paidActive),
    },
    revenue: {
      unitPriceInr,
      confirmedRevenueInr,
      pendingRevenueInr,
      projectedRevenueInr,
      realizationPct,
      queueAlreadyPaidCount,
      queuePotentialInr: queueWaiting.length * unitPriceInr,
    },
    dataQuality: {
      validVitbEmails,
      validPhones,
      paidWithProof,
      paidWithUtr,
      paidTotal: paidActive.length,
      completenessPct,
    },
    byBranch: buildCohortBuckets(registrations, (r) => (r.branch || 'Unspecified').toUpperCase()),
    byDepartment: buildCohortBuckets(registrations, (r) =>
      (r.department || 'Unspecified').toUpperCase()
    ),
    byYear: buildCohortBuckets(registrations, (r) => r.yearSemester || 'Unspecified'),
    byResidence: buildCohortBuckets(registrations, (r) => r.residenceType || 'Unspecified'),
    velocitySeries,
    dailySeries,
    hourOfDayDistribution,
    peakHourLabel,
    avgSeatsPerActiveDay,
    riskHistogram,
    anomalySignals,
    forecast,
  };
}
