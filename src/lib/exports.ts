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
  const statusLabel =
    reg.registrationStatus === 'confirmed'
      ? 'VERIFIED TICKET'
      : reg.registrationStatus === 'pending_verification'
        ? 'PENDING VERIFICATION'
        : reg.registrationStatus === 'on_hold'
          ? 'ON HOLD'
          : reg.registrationStatus.toUpperCase();

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(27, 44, 78);
  doc.rect(0, 0, 595, 118, 'F');

  doc.setTextColor(216, 227, 242);
  doc.setFontSize(10);
  doc.text(settings.organizationName.toUpperCase(), 40, 34);

  doc.setTextColor(248, 250, 253);
  doc.setFontSize(22);
  doc.text(isVerified ? 'OFFICIAL VERIFIED EVENT TICKET' : 'EVENT REGISTRATION STATUS SLIP', 40, 64);

  doc.setFontSize(11);
  if (isVerified) {
    doc.setTextColor(110, 231, 183);
  } else {
    doc.setTextColor(253, 224, 71);
  }
  doc.text(`PASS CODE: ${reg.registrationCode}  |  STATUS: ${statusLabel}`, 40, 92);

  autoTable(doc, {
    startY: 138,
    head: [['Ticket Field', 'Details']],
    body: [
      ['Event', reg.eventTitle],
      ['Pass Tier', `${reg.passLabel} (${reg.amountInr === 0 ? 'FREE' : `INR ${reg.amountInr}`})`],
      ['Registration Code', reg.registrationCode],
      ['Verification Status', statusLabel],
      ['Payment Status', `${reg.paymentStatus.toUpperCase()} (INR ${reg.amountInr})`],
      ['Mode', `${reg.registrationMode.toUpperCase()} (Size: ${reg.teamSize})`],
      ...(reg.teamName ? [['Team Name', reg.teamName]] : []),
      ['Participant Name', `${reg.fullName} (${reg.regNumber})`],
      ['Email / Phone', `${reg.email} | ${reg.phone}`],
      ['Academic Profile', `${reg.branch} — ${reg.yearSemester} (${reg.department})`],
      ['Residence Type', reg.residenceType],
      ...(reg.transactionRef ? [['Transaction / UTR Ref', reg.transactionRef]] : []),
      ...(reg.confirmedAt ? [['Verified At', new Date(reg.confirmedAt).toLocaleString()]] : []),
      ...(reg.adminNotes ? [['Admin Note', reg.adminNotes]] : []),
      ['Issued Timestamp', new Date(reg.createdAt).toLocaleString()],
    ],
    theme: 'grid',
    headStyles: { fillColor: [43, 87, 151] },
  });

  if (reg.teammates.length > 0) {
    const finalY = (doc as any).lastAutoTable?.finalY || 440;
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Teammate Name', 'Reg No', 'Email', 'Branch / Year', 'Residence']],
      body: reg.teammates.map((m) => [
        m.fullName,
        m.regNumber,
        m.email,
        `${m.branch} (${m.yearSemester})`,
        m.residenceType,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [27, 44, 78] },
    });
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isVerified
      ? 'Present this Verified Ticket & Registration Code at the VIT Bhopal check-in desk.'
      : 'This ticket is not verified yet. Please check your live status via Pass Lookup before attending.',
    40,
    790
  );
  doc.save(`${reg.registrationCode}-${isVerified ? 'verified-ticket' : 'status'}.pdf`);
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
