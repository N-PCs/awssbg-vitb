import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type {
  ApplicationRecord,
  EventRecord,
  FinanceTransaction,
  RegistrationRecord,
  SponsorInquiry,
  SystemSettings,
} from '../shared/types';

export function downloadRegistrationPassPdf(reg: RegistrationRecord, settings: SystemSettings): void {
  const isVerified = reg.registrationStatus === 'confirmed';
  const isPremium = reg.passType === 'paid';
  const statusLabel =
    reg.registrationStatus === 'confirmed'
      ? 'VERIFIED TICKET'
      : reg.registrationStatus === 'on_hold' || reg.registrationStatus === 'pending_verification'
        ? 'ON HOLD — PENDING MANUAL VERIFICATION'
        : reg.registrationStatus.toUpperCase();

  const passTierLabel = isPremium ? 'Premium All-Access Pass (INR 200)' : 'Free Pass (INR 0)';
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  if (isPremium) {
    // Rich Obsidian & Gold Premium Pass PDF
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(2);
    doc.rect(20, 20, 555, 802);

    doc.setFillColor(11, 18, 32);
    doc.rect(20, 20, 555, 134, 'F');
    doc.setFillColor(245, 158, 11);
    doc.rect(20, 20, 555, 6, 'F');

    doc.setTextColor(253, 224, 71);
    doc.setFontSize(10);
    doc.text(`${settings.organizationName.toUpperCase()}  •  24 DEC 2026`, 42, 52);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(23);
    doc.text(isVerified ? 'PREMIUM EVENT TICKET' : 'PREMIUM PASS RECEIPT', 42, 84);

    doc.setFontSize(11);
    doc.setTextColor(253, 224, 71);
    doc.text(`${passTierLabel.toUpperCase()}   |   ${statusLabel}`, 42, 112);

    doc.setFontSize(10);
    doc.setTextColor(203, 213, 225);
    doc.text('Perks: General Entry • Community Swag Kit • Priority Seating • Workshop Access', 42, 136);

    autoTable(doc, {
      startY: 174,
      margin: { left: 42, right: 42 },
      head: [['Premium Pass Credential', 'Details']],
      body: [
        ['Event', reg.eventTitle],
        ['Date & Venue', '28 Dec 2026 | Auditorium AB-1, VIT Bhopal University'],
        ['Attendee Name', reg.fullName],
        ['Reg Number', reg.regNumber],
        ['Pass Code', reg.registrationCode],
        ['Verification Status', statusLabel],
      ],
      theme: 'grid',
      headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [255, 251, 235] },
      styles: { fontSize: 11, cellPadding: 10 },
    });
  } else {
    // Ordinary, simple standard Free Pass PDF
    doc.setFillColor(226, 232, 240);
    doc.rect(0, 0, 595, 96, 'F');

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.text(`${settings.organizationName.toUpperCase()}  |  28 DEC 2026`, 40, 32);

    doc.setFontSize(18);
    doc.text(isVerified ? 'STANDARD EVENT PASS' : 'STANDARD PASS STATUS', 40, 58);

    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`${passTierLabel}  |  ${statusLabel}  |  ${reg.registrationCode}`, 40, 80);

    autoTable(doc, {
      startY: 120,
      head: [['Field', 'Value']],
      body: [
        ['Event', reg.eventTitle],
        ['Date', '28 Dec 2026'],
        ['Name', reg.fullName],
        ['Reg Number', reg.regNumber],
        ['Pass Code', reg.registrationCode],
        ['Status', statusLabel],
      ],
      theme: 'grid',
      headStyles: { fillColor: [71, 85, 105] },
      styles: { fontSize: 10, cellPadding: 8 },
    });
  }

  if (reg.teammates.length > 0) {
    const finalY = (doc as any).lastAutoTable?.finalY || 360;
    autoTable(doc, {
      startY: finalY + 20,
      margin: isPremium ? { left: 42, right: 42 } : undefined,
      head: [['Teammate Name', 'Reg Number']],
      body: reg.teammates.map((m) => [m.fullName, m.regNumber]),
      theme: 'striped',
      headStyles: { fillColor: isPremium ? [120, 53, 15] : [71, 85, 105] },
    });
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isVerified
      ? 'Present this Verified Ticket & Pass Code at the check-in desk.'
      : 'On Hold — manual verification in progress. Check live status on /community-day.',
    40,
    790
  );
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

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(masterRows), 'Master Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incomeRows), 'Income Ledger');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expenseRows), 'Expense Ledger');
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
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Registrations');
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
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Recruitment');
  XLSX.writeFile(wb, `AWSSBG-Recruitment-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
