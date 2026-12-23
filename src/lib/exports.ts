import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type {
  ApplicationRecord,
  EventRecord,
  FinanceTransaction,
  RegistrationRecord,
  ShopOrderRecord,
  SponsorInquiry,
  SystemSettings,
} from '../shared/types';

function getPdfStatusTheme(status: RegistrationRecord['registrationStatus']) {
  if (status === 'confirmed') {
    return {
      label: 'VERIFIED TICKET',
      rgb: [5, 150, 105] as [number, number, number],
      softRgb: [236, 253, 245] as [number, number, number],
      darkSoftRgb: [6, 36, 28] as [number, number, number],
      isRevoked: false,
    };
  }
  if (status === 'on_hold' || status === 'pending_verification') {
    return {
      label: 'ON HOLD — PENDING VERIFICATION',
      rgb: [217, 119, 6] as [number, number, number],
      softRgb: [255, 251, 235] as [number, number, number],
      darkSoftRgb: [38, 25, 7] as [number, number, number],
      isRevoked: false,
    };
  }
  if (status === 'revoked' || status === 'cancelled') {
    return {
      label: status.toUpperCase(),
      rgb: [220, 38, 38] as [number, number, number],
      softRgb: [254, 242, 242] as [number, number, number],
      darkSoftRgb: [44, 10, 17] as [number, number, number],
      isRevoked: true,
    };
  }
  return {
    label: status.toUpperCase().replace(/_/g, ' '),
    rgb: [43, 87, 151] as [number, number, number],
    softRgb: [248, 250, 253] as [number, number, number],
    darkSoftRgb: [17, 27, 46] as [number, number, number],
    isRevoked: false,
  };
}

function hashTicketCode(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawPdfQrMatrix(doc: jsPDF, code: string, x: number, y: number, size: number) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.roundedRect(x - 6, y - 6, size + 12, size + 12, 6, 6, 'FD');

  const cells = 11;
  const cellSize = size / cells;
  let seed = hashTicketCode(code);
  doc.setFillColor(27, 44, 78);
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isCorner = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const filled = isCorner
        ? !(r === 1 && c === 1) && !(r === 1 && c === cells - 2) && !(r === cells - 2 && c === 1)
        : (seed & 1) === 1;
      if (filled) {
        doc.rect(x + c * cellSize, y + r * cellSize, cellSize - 0.6, cellSize - 0.6, 'F');
      }
    }
  }
}

function drawHeroBhopalHorizon(doc: jsPDF, x: number, baseY: number, width: number, isPremium: boolean) {
  // Subtle Upper Lake & Bhopal skyline silhouette matching the Homepage Hero
  doc.setDrawColor(isPremium ? 96 : 138, isPremium ? 165 : 158, isPremium ? 250 : 188);
  doc.setLineWidth(0.9);
  // Horizon baseline
  doc.line(x, baseY, x + width, baseY);
  // Lake shimmer lines
  doc.setLineWidth(0.5);
  doc.line(x + 28, baseY + 5, x + width * 0.42, baseY + 5);
  doc.line(x + width * 0.55, baseY + 5, x + width - 24, baseY + 5);
  doc.line(x + width * 0.22, baseY + 10, x + width * 0.78, baseY + 10);

  // Minimalist Bhopal dome & minarets silhouette on the right side of the horizon
  const mx = x + width - 115;
  doc.setFillColor(isPremium ? 30 : 216, isPremium ? 41 : 227, isPremium ? 59 : 242);
  doc.rect(mx + 12, baseY - 14, 46, 14, 'F');
  doc.circle(mx + 35, baseY - 14, 11, 'F'); // central dome
  doc.rect(mx + 4, baseY - 24, 5, 24, 'F'); // left minaret
  doc.rect(mx + 61, baseY - 24, 5, 24, 'F'); // right minaret
  doc.triangle(mx + 4, baseY - 24, mx + 9, baseY - 24, mx + 6.5, baseY - 30, 'F');
  doc.triangle(mx + 61, baseY - 24, mx + 66, baseY - 24, mx + 63.5, baseY - 30, 'F');
}

export function downloadRegistrationPassPdf(reg: RegistrationRecord, settings: SystemSettings): void {
  const isVerified = reg.registrationStatus === 'confirmed';
  const isPremium = reg.passType === 'paid';
  const statusTheme = getPdfStatusTheme(reg.registrationStatus);
  const premiumPrice = settings.premiumPassPrice || 249;
  const passTierLabel = isPremium ? `PREMIUM ALL-ACCESS PASS (INR ${premiumPrice})` : 'FREE STANDARD PASS (INR 0)';

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = 595;
  const cardX = 24;
  const cardY = 24;
  const cardW = pageW - 48; // 547
  const cardH = 794;

  // Outer page background tint matching Hero Ice (#F8FAFD) or Premium Obsidian (#0B1220)
  if (isPremium) {
    doc.setFillColor(11, 18, 32);
    doc.rect(0, 0, pageW, 842, 'F');
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(...statusTheme.rgb);
    doc.setLineWidth(1.8);
    doc.roundedRect(cardX, cardY, cardW, cardH, 14, 14, 'FD');
  } else {
    doc.setFillColor(248, 250, 253);
    doc.rect(0, 0, pageW, 842, 'F');
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...statusTheme.rgb);
    doc.setLineWidth(1.5);
    doc.roundedRect(cardX, cardY, cardW, cardH, 14, 14, 'FD');
  }

  // Hero Header Banner
  const headerH = 166;
  if (isPremium) {
    doc.setFillColor(17, 27, 46);
    doc.roundedRect(cardX, cardY, cardW, headerH, 14, 14, 'F');
    doc.rect(cardX, cardY + headerH - 14, cardW, 14, 'F');
    // Hero-inspired top-left glacial swoosh in deep navy/blue
    doc.setFillColor(22, 36, 61);
    doc.triangle(cardX, cardY, cardX + 210, cardY, cardX, cardY + 120, 'F');
    doc.setFillColor(43, 87, 151);
    doc.triangle(cardX, cardY, cardX + 135, cardY, cardX, cardY + 78, 'F');
  } else {
    doc.setFillColor(240, 245, 252);
    doc.roundedRect(cardX, cardY, cardW, headerH, 14, 14, 'F');
    doc.rect(cardX, cardY + headerH - 14, cardW, 14, 'F');
    // Hero-inspired top-left glacial swoosh (#D8E3F2 & #8A9EBC)
    doc.setFillColor(216, 227, 242);
    doc.triangle(cardX, cardY, cardX + 220, cardY, cardX, cardY + 125, 'F');
    doc.setFillColor(186, 204, 228);
    doc.triangle(cardX, cardY, cardX + 140, cardY, cardX, cardY + 80, 'F');
  }

  // Top status accent bar
  doc.setFillColor(...statusTheme.rgb);
  doc.rect(cardX, cardY, cardW, 6, 'F');

  // Co-branding strip matching Hero Section
  doc.setFontSize(8.5);
  doc.setTextColor(isPremium ? 147 : 43, isPremium ? 197 : 87, isPremium ? 253 : 151);
  doc.text('VIT BHOPAL UNIVERSITY   |   STUDENT COMMUNITY DAY BHOPAL   |   AWS SBG VIT BHOPAL', cardX + 24, cardY + 28);

  // Organization & Date
  doc.setFontSize(9.5);
  doc.setTextColor(isPremium ? 253 : 27, isPremium ? 224 : 44, isPremium ? 71 : 78);
  doc.text(`${settings.organizationName.toUpperCase()}  •  24 DEC 2026`, cardX + 24, cardY + 52);

  // Main Pass Headline
  doc.setFontSize(22);
  doc.setTextColor(isPremium ? 255 : 27, isPremium ? 255 : 44, isPremium ? 255 : 78);
  doc.text(
    isPremium ? (isVerified ? 'PREMIUM EVENT TICKET' : 'PREMIUM PASS CREDENTIAL') : (isVerified ? 'STANDARD EVENT PASS' : 'STANDARD PASS CREDENTIAL'),
    cardX + 24,
    cardY + 82
  );

  // Tier & Status Pill
  doc.setFillColor(...(isPremium ? statusTheme.darkSoftRgb : statusTheme.softRgb));
  doc.setDrawColor(...statusTheme.rgb);
  doc.setLineWidth(1);
  doc.roundedRect(cardX + 24, cardY + 96, cardW - 48, 26, 6, 6, 'FD');
  doc.setFontSize(9.5);
  doc.setTextColor(...statusTheme.rgb);
  doc.text(`${passTierLabel}   •   ${statusTheme.label}`, cardX + 34, cardY + 113);

  // Hero Bhopal Lake & Skyline Silhouette at bottom of header
  drawHeroBhopalHorizon(doc, cardX + 24, cardY + headerH - 18, cardW - 48, isPremium);

  // Credential Table
  autoTable(doc, {
    startY: cardY + headerH + 20,
    margin: { left: cardX + 24, right: cardX + 24 },
    head: [[isPremium ? 'Premium Pass Credential' : 'Standard Pass Credential', 'Details']],
    body: [
      ['Event', reg.eventTitle],
      ['Date & Venue', '24 Dec 2026  |  Auditorium AB-1, VIT Bhopal University'],
      ['Attendee Name', reg.fullName],
      ['Reg Number', reg.regNumber],
      ['Pass Code', reg.registrationCode],
      ['Entry Check-In', reg.checkedIn ? 'Checked In' : 'Pending Entry'],
      ['Verification Status', statusTheme.label],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: isPremium ? [180, 83, 9] : [27, 44, 78],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    bodyStyles: {
      fillColor: isPremium ? [19, 31, 56] : [255, 255, 255],
      textColor: isPremium ? [248, 250, 253] : [27, 44, 78],
      lineColor: isPremium ? [51, 65, 85] : [216, 227, 242],
    },
    alternateRowStyles: {
      fillColor: isPremium ? [15, 23, 42] : [248, 250, 253],
    },
    styles: { fontSize: 10.5, cellPadding: 9 },
  });

  let nextY = ((doc as any).lastAutoTable?.finalY || 430) + 18;

  // Perks / Access Banner
  if (isPremium) doc.setFillColor(30, 41, 59);
  else doc.setFillColor(240, 245, 252);
  doc.roundedRect(cardX + 24, nextY, cardW - 48, 40, 8, 8, 'F');
  doc.setFontSize(9.5);
  doc.setTextColor(isPremium ? 253 : 43, isPremium ? 224 : 87, isPremium ? 71 : 151);
  doc.text(
    isPremium
      ? 'PREMIUM PERKS: Priority Seating  •  Official AWS Swag Kit  •  Workshop Access  •  Networking Lounge'
      : 'STANDARD ACCESS: General Keynote & Sessions  •  Community Networking  •  Digital Certificate',
    cardX + 36,
    nextY + 24
  );
  nextY += 56;

  if (reg.teammates.length > 0) {
    autoTable(doc, {
      startY: nextY,
      margin: { left: cardX + 24, right: cardX + 24 },
      head: [['Teammate Name', 'Reg Number']],
      body: reg.teammates.map((m) => [m.fullName, m.regNumber]),
      theme: 'striped',
      headStyles: { fillColor: isPremium ? [120, 53, 15] : [43, 87, 151], textColor: [255, 255, 255] },
      bodyStyles: {
        fillColor: isPremium ? [19, 31, 56] : [255, 255, 255],
        textColor: isPremium ? [248, 250, 253] : [27, 44, 78],
      },
      styles: { fontSize: 9.5, cellPadding: 7 },
    });
    nextY = ((doc as any).lastAutoTable?.finalY || nextY + 80) + 18;
  }

  // Perforated Tear-Off Stub at bottom with QR Verification Matrix
  const stubY = Math.max(nextY + 8, 638);
  doc.setDrawColor(isPremium ? 100 : 138, isPremium ? 116 : 158, isPremium ? 139 : 188);
  doc.setLineDashPattern([6, 4], 0);
  doc.line(cardX + 16, stubY, cardX + cardW - 16, stubY);
  doc.setLineDashPattern([], 0);

  drawPdfQrMatrix(doc, reg.registrationCode, cardX + 32, stubY + 22, 86);

  doc.setFontSize(9.5);
  doc.setTextColor(isPremium ? 148 : 100, isPremium ? 163 : 116, isPremium ? 184 : 139);
  doc.text('CHECK-IN VERIFICATION STUB', cardX + 142, stubY + 34);

  doc.setFontSize(16);
  doc.setTextColor(...statusTheme.rgb);
  doc.text(reg.registrationCode, cardX + 142, stubY + 58);

  doc.setFontSize(9.5);
  doc.setTextColor(isPremium ? 203 : 71, isPremium ? 213 : 85, isPremium ? 225 : 105);
  doc.text(
    isVerified
      ? 'Present this Verified Ticket & Pass Code at the Auditorium AB-1 check-in desk.'
      : statusTheme.isRevoked
        ? 'This ticket is no longer active. Please contact the organizing team for assistance.'
        : 'Manual verification in progress. Check live status anytime on /community-day.',
    cardX + 142,
    stubY + 82,
    { maxWidth: cardW - 170 }
  );

  if (statusTheme.isRevoked) {
    doc.setFontSize(54);
    doc.setTextColor(220, 38, 38);
    doc.saveGraphicsState();
    doc.setGState(new (doc as any).GState({ opacity: 0.14 }));
    doc.text(statusTheme.label, pageW / 2, 460, { align: 'center', angle: 28 });
    doc.restoreGraphicsState();
  }

  doc.save(`${reg.registrationCode}-${isPremium ? 'premium' : 'free'}-ticket.pdf`);
}

export function downloadFinanceStatementPdf(
  summary: { totalIncome: number; totalExpense: number; netBalance: number },
  sheets: Array<{ sheetName: string; totalIncome: number; totalExpense: number; netBalance: number }>,
  transactions: FinanceTransaction[],
  settings: SystemSettings
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(10, 10, 10);
  doc.rect(0, 0, 595, 95, 'F');
  doc.setTextColor(167, 139, 250);
  doc.setFontSize(10);
  doc.text(settings.organizationName.toUpperCase(), 40, 34);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('FORMAL FINANCIAL STATEMENT', 40, 60);
  doc.setFontSize(9);
  doc.setTextColor(190, 190, 190);
  doc.text(`Generated: ${new Date().toLocaleString()} | Currency: ${settings.paymentCurrency}`, 40, 80);

  autoTable(doc, {
    startY: 115,
    head: [['Treasury Summary', 'Amount (INR)']],
    body: [
      ['Total Gross Income', `INR ${summary.totalIncome.toLocaleString('en-IN')}`],
      ['Total Gross Expenses', `INR ${summary.totalExpense.toLocaleString('en-IN')}`],
      ['Net Treasury Surplus / Deficit', `INR ${summary.netBalance.toLocaleString('en-IN')}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [124, 58, 237] },
  });

  const y1 = (doc as any).lastAutoTable?.finalY || 220;
  autoTable(doc, {
    startY: y1 + 18,
    head: [['Workbook / Sheet', 'Income (INR)', 'Expense (INR)', 'Net (INR)']],
    body: sheets.map((s) => [
      s.sheetName,
      s.totalIncome.toLocaleString('en-IN'),
      s.totalExpense.toLocaleString('en-IN'),
      s.netBalance.toLocaleString('en-IN'),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [31, 31, 31] },
  });

  const y2 = (doc as any).lastAutoTable?.finalY || 360;
  autoTable(doc, {
    startY: y2 + 18,
    head: [['Date', 'Sheet', 'Type', 'Category', 'Mode', 'Description', 'Amount (INR)']],
    body: transactions.map((t) => [
      t.transactionDate,
      t.sheetName,
      t.type.toUpperCase(),
      t.category,
      t.paymentMode,
      t.description,
      t.amount.toLocaleString('en-IN'),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [124, 58, 237] },
  });

  const sigY = Math.min(760, ((doc as any).lastAutoTable?.finalY || 620) + 55);
  doc.setFontSize(9);
  doc.setTextColor(40, 40, 40);
  doc.text('_______________________', 40, sigY);
  doc.text('Club President', 40, sigY + 14);
  doc.text('_______________________', 230, sigY);
  doc.text('Faculty Coordinator', 230, sigY + 14);
  doc.text('_______________________', 420, sigY);
  doc.text('Dean / Institutional Admin', 420, sigY + 14);

  doc.save(`AWSSBG-Financial-Statement-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadOversightDossierPdf(params: {
  oversight: {
    events: { total: number; published: number; draft: number; archived: number };
    registrations: {
      total: number;
      confirmed: number;
      waitlisted: number;
      teamCount: number;
      individualCount: number;
      hostellers: number;
      dayScholars: number;
      checkedInCount: number;
    };
    recruitment: {
      total: number;
      applied: number;
      shortlisted: number;
      interview: number;
      selected: number;
      rejected: number;
    };
    finance: { totalIncome: number; totalExpense: number; netBalance: number; transactionCount: number };
    sponsors: { total: number; confirmed: number; negotiating: number };
    activeRoleHolders: number;
  };
  events: EventRecord[];
  sponsors: SponsorInquiry[];
  settings: SystemSettings;
}): void {
  const { oversight, events, sponsors, settings } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(10, 10, 10);
  doc.rect(0, 0, 595, 95, 'F');
  doc.setTextColor(167, 139, 250);
  doc.setFontSize(10);
  doc.text(settings.organizationName.toUpperCase(), 40, 34);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('MASTER INSTITUTIONAL OVERSIGHT DOSSIER', 40, 60);
  doc.setFontSize(9);
  doc.setTextColor(190, 190, 190);
  doc.text(`Prepared for Faculty Coordinator Oversight | ${new Date().toLocaleString()}`, 40, 80);

  autoTable(doc, {
    startY: 115,
    head: [['Module', 'Key Operational Metrics']],
    body: [
      [
        'Events',
        `Total: ${oversight.events.total} | Published: ${oversight.events.published} | Draft: ${oversight.events.draft} | Archived: ${oversight.events.archived}`,
      ],
      [
        'Registrations & Logistics',
        `Total: ${oversight.registrations.total} | Confirmed: ${oversight.registrations.confirmed} | Waitlisted: ${oversight.registrations.waitlisted} | Teams: ${oversight.registrations.teamCount} | Individual: ${oversight.registrations.individualCount} | Checked-In: ${oversight.registrations.checkedInCount}`,
      ],
      [
        'Student Accommodation Split',
        `Hostellers: ${oversight.registrations.hostellers} | Day Scholars: ${oversight.registrations.dayScholars}`,
      ],
      [
        'Recruitment Pipeline',
        `Total: ${oversight.recruitment.total} | Applied: ${oversight.recruitment.applied} | Shortlisted: ${oversight.recruitment.shortlisted} | Interview: ${oversight.recruitment.interview} | Selected: ${oversight.recruitment.selected}`,
      ],
      [
        'Treasury & Finance',
        `Income: INR ${oversight.finance.totalIncome.toLocaleString('en-IN')} | Expense: INR ${oversight.finance.totalExpense.toLocaleString('en-IN')} | Net: INR ${oversight.finance.netBalance.toLocaleString('en-IN')}`,
      ],
      [
        'Sponsorships & Governance',
        `Sponsor Inquiries: ${oversight.sponsors.total} (Confirmed: ${oversight.sponsors.confirmed}) | Active Panel Roles: ${oversight.activeRoleHolders}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [124, 58, 237] },
  });

  const y1 = (doc as any).lastAutoTable?.finalY || 320;
  autoTable(doc, {
    startY: y1 + 18,
    head: [['Event Title', 'Status', 'Date', 'Venue', 'Seats (Reg/Cap)', 'Fee (INR)']],
    body: events.map((e) => [
      e.title,
      e.status.toUpperCase(),
      new Date(e.startDate).toLocaleDateString(),
      e.venue,
      `${e.currentRegistrations}/${e.maxCapacity || 'Unlimited'}`,
      String(e.registrationFee),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [31, 31, 31] },
  });

  if (sponsors.length > 0) {
    const y2 = (doc as any).lastAutoTable?.finalY || 500;
    autoTable(doc, {
      startY: y2 + 18,
      head: [['Sponsor Organization', 'Tier', 'Status', 'Pledged (INR)']],
      body: sponsors.map((s) => [
        s.organizationName,
        s.tier,
        s.status.toUpperCase(),
        s.pledgedAmount ? String(s.pledgedAmount) : '-',
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [31, 31, 31] },
    });
  }

  doc.save(`AWSSBG-Oversight-Dossier-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function sanitizeSpreadsheetCell(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function sanitizeRows<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = sanitizeSpreadsheetCell(v);
    }
    return out as T;
  });
}

export function exportFinanceWorkbook(
  summary: { totalIncome: number; totalExpense: number; netBalance: number },
  sheets: Array<{ sheetName: string; totalIncome: number; totalExpense: number; netBalance: number; count: number }>,
  transactions: FinanceTransaction[]
): void {
  const wb = XLSX.utils.book_new();
  const masterRows = [
    { Metric: 'Total Income (INR)', Value: summary.totalIncome },
    { Metric: 'Total Expense (INR)', Value: summary.totalExpense },
    { Metric: 'Net Balance (INR)', Value: summary.netBalance },
    {},
    ...sheets.map((s) => ({
      Sheet: s.sheetName,
      Entries: s.count,
      Income_INR: s.totalIncome,
      Expense_INR: s.totalExpense,
      Net_INR: s.netBalance,
    })),
  ];
  const incomeRows = transactions
    .filter((t) => t.type === 'income')
    .map((t) => ({
      Date: t.transactionDate,
      Sheet: t.sheetName,
      Category: t.category,
      Mode: t.paymentMode,
      Reference: t.transactionRef,
      Description: t.description,
      Amount_INR: t.amount,
      Added_By: t.addedByEmail,
    }));
  const expenseRows = transactions
    .filter((t) => t.type === 'expense')
    .map((t) => ({
      Date: t.transactionDate,
      Sheet: t.sheetName,
      Category: t.category,
      Mode: t.paymentMode,
      Reference: t.transactionRef,
      Description: t.description,
      Amount_INR: t.amount,
      Added_By: t.addedByEmail,
    }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(masterRows)), 'Master Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(incomeRows)), 'Income Ledger');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(expenseRows)), 'Expense Ledger');
  XLSX.writeFile(wb, `AWSSBG-Finance-Ledger-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportRegistrationsSheet(registrations: RegistrationRecord[]): void {
  const wb = XLSX.utils.book_new();
  const rows = registrations.map((r) => ({
    Code: r.registrationCode,
    Event: r.eventTitle,
    Pass_Tier: r.passLabel,
    Pass_Type: r.passType,
    Mode: r.registrationMode,
    Team_Name: r.teamName || '',
    Team_Size: r.teamSize,
    Full_Name: r.fullName,
    Reg_Number: r.regNumber,
    Email: r.email,
    Phone: r.phone,
    Branch: r.branch,
    Year_Sem: r.yearSemester,
    Department: r.department,
    Residence: r.residenceType,
    Status: r.registrationStatus,
    Payment: r.paymentStatus,
    Amount_INR: r.amountInr,
    Transaction_Ref: r.transactionRef || '',
    Payment_Proof_URL: r.paymentProofUrl || '',
    Admin_Notes: r.adminNotes || '',
    Checked_In: r.checkedIn ? 'YES' : 'NO',
    Created_At: r.createdAt,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(rows)), 'Registrations');
  XLSX.writeFile(wb, `AWSSBG-Registrations-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportApplicationsSheet(applications: ApplicationRecord[]): void {
  const wb = XLSX.utils.book_new();
  const rows = applications.map((a) => ({
    Code: a.applicationCode,
    Full_Name: a.fullName,
    Reg_Number: a.regNumber,
    Email: a.email,
    Phone: a.phone,
    Branch: a.branch,
    Year: a.yearSemester,
    Primary_Team: a.primaryTeam,
    Secondary_Team: a.secondaryTeam || '',
    Status: a.status,
    Score: a.evaluationScore ?? '',
    Reviewer_Notes: a.reviewerNotes,
    Interview_Notes: a.interviewNotes,
    GitHub: a.githubUrl,
    LinkedIn: a.linkedinUrl,
    Portfolio: a.portfolioUrl,
    Applied_At: a.createdAt,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(rows)), 'Recruitment');
  XLSX.writeFile(wb, `AWSSBG-Recruitment-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportShopOrdersSheet(orders: ShopOrderRecord[]): void {
  const wb = XLSX.utils.book_new();
  const rows = orders.map((o) => ({
    Order_Code: o.orderCode,
    Full_Name: o.fullName,
    Email: o.email,
    Reg_Number: o.regNumber,
    Items: o.itemName,
    Quantity: o.quantity,
    Total_INR: o.totalInr,
    UTR_Transaction_Ref: o.transactionRef || '',
    Payment_Proof_URL: o.paymentProofUrl || '',
    Status: o.status,
    Notes: o.notes,
    Created_At: o.createdAt,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRows(rows)), 'Shop Orders');
  XLSX.writeFile(wb, `AWSSBG-Shop-Orders-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
