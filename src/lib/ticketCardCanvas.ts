import type { LanyardFinish, LanyardMetal } from '../components/Lanyard';
import type { RegistrationStatus } from '../shared/types';

export interface TicketPalette {
  bgStops: [string, string, string];
  cardColor: string;
  inkPrimary: string;
  inkSecondary: string;
  accent: string;
  accentSoft: string;
  pillBg: string;
  pillText: string;
  statusBg: string;
  statusBorder: string;
  statusText: string;
  statusLabel: string;
  strapBg: string;
  strapText: string;
  strapStripe: string;
  finish: LanyardFinish;
  metal: LanyardMetal;
  isRevoked: boolean;
}

export function getTicketPalette(isPremium: boolean, status: RegistrationStatus): TicketPalette {
  const isVerified = status === 'confirmed';
  const isHold = status === 'on_hold' || status === 'pending_verification';
  const isRevoked = status === 'revoked' || status === 'cancelled';

  if (isPremium) {
    if (isVerified) {
      return {
        bgStops: ['#051B16', '#0B2E25', '#0F172A'],
        cardColor: '#0A251E',
        inkPrimary: '#F8FAFD',
        inkSecondary: '#A7F3D0',
        accent: '#FBBF24',
        accentSoft: 'rgba(251, 191, 36, 0.16)',
        pillBg: 'rgba(251, 191, 36, 0.18)',
        pillText: '#FDE68A',
        statusBg: 'rgba(16, 185, 129, 0.22)',
        statusBorder: '#34D399',
        statusText: '#6EE7B7',
        statusLabel: 'VERIFIED TICKET',
        strapBg: '#071713',
        strapText: '#FDE68A',
        strapStripe: '#10B981',
        finish: 'holographic',
        metal: 'gold',
        isRevoked: false,
      };
    }
    if (isHold) {
      return {
        bgStops: ['#1F1506', '#332109', '#111827'],
        cardColor: '#261907',
        inkPrimary: '#FFFBEB',
        inkSecondary: '#FDE68A',
        accent: '#F59E0B',
        accentSoft: 'rgba(245, 158, 11, 0.18)',
        pillBg: 'rgba(251, 191, 36, 0.18)',
        pillText: '#FDE68A',
        statusBg: 'rgba(245, 158, 11, 0.22)',
        statusBorder: '#FBBF24',
        statusText: '#FDE68A',
        statusLabel: 'ON HOLD — PENDING',
        strapBg: '#1C1306',
        strapText: '#FDE68A',
        strapStripe: '#F59E0B',
        finish: 'metallic',
        metal: 'gold',
        isRevoked: false,
      };
    }
    if (isRevoked) {
      return {
        bgStops: ['#26070D', '#3D0D17', '#111827'],
        cardColor: '#2C0A11',
        inkPrimary: '#FEF2F2',
        inkSecondary: '#FCA5A5',
        accent: '#F87171',
        accentSoft: 'rgba(248, 113, 113, 0.16)',
        pillBg: 'rgba(248, 113, 113, 0.18)',
        pillText: '#FECACA',
        statusBg: 'rgba(239, 68, 68, 0.24)',
        statusBorder: '#F87171',
        statusText: '#FCA5A5',
        statusLabel: status === 'cancelled' ? 'CANCELLED' : 'REVOKED',
        strapBg: '#20070B',
        strapText: '#FECACA',
        strapStripe: '#EF4444',
        finish: 'metallic',
        metal: 'graphite',
        isRevoked: true,
      };
    }
    return {
      bgStops: ['#0B1220', '#131F38', '#1E293B'],
      cardColor: '#111B2E',
      inkPrimary: '#F8FAFD',
      inkSecondary: '#CBD5E1',
      accent: '#FBBF24',
      accentSoft: 'rgba(251, 191, 36, 0.16)',
      pillBg: 'rgba(251, 191, 36, 0.18)',
      pillText: '#FDE68A',
      statusBg: 'rgba(148, 163, 184, 0.2)',
      statusBorder: '#94A3B8',
      statusText: '#E2E8F0',
      statusLabel: status.toUpperCase().replace(/_/g, ' '),
      strapBg: '#0B1220',
      strapText: '#FDE68A',
      strapStripe: '#FBBF24',
      finish: 'holographic',
      metal: 'gold',
      isRevoked: false,
    };
  }

  // Free Standard Pass
  if (isVerified) {
    return {
      bgStops: ['#ECFDF5', '#D1FAE5', '#DBEAFE'],
      cardColor: '#D1FAE5',
      inkPrimary: '#0F172A',
      inkSecondary: '#065F46',
      accent: '#059669',
      accentSoft: 'rgba(5, 150, 105, 0.12)',
      pillBg: '#1B2C4E',
      pillText: '#F8FAFD',
      statusBg: 'rgba(16, 185, 129, 0.18)',
      statusBorder: '#059669',
      statusText: '#065F46',
      statusLabel: 'VERIFIED TICKET',
      strapBg: '#1B2C4E',
      strapText: '#ECFDF5',
      strapStripe: '#10B981',
      finish: 'glossy',
      metal: 'silver',
      isRevoked: false,
    };
  }
  if (isHold) {
    return {
      bgStops: ['#FFFBEB', '#FEF3C7', '#FDE68A'],
      cardColor: '#FEF3C7',
      inkPrimary: '#1E293B',
      inkSecondary: '#92400E',
      accent: '#D97706',
      accentSoft: 'rgba(217, 119, 6, 0.14)',
      pillBg: '#1B2C4E',
      pillText: '#FEF3C7',
      statusBg: 'rgba(245, 158, 11, 0.2)',
      statusBorder: '#D97706',
      statusText: '#92400E',
      statusLabel: 'ON HOLD — PENDING',
      strapBg: '#1E293B',
      strapText: '#FEF3C7',
      strapStripe: '#F59E0B',
      finish: 'glossy',
      metal: 'silver',
      isRevoked: false,
    };
  }
  if (isRevoked) {
    return {
      bgStops: ['#FEF2F2', '#FEE2E2', '#FECACA'],
      cardColor: '#FEE2E2',
      inkPrimary: '#450A0A',
      inkSecondary: '#991B1B',
      accent: '#DC2626',
      accentSoft: 'rgba(220, 38, 38, 0.14)',
      pillBg: '#7F1D1D',
      pillText: '#FEF2F2',
      statusBg: 'rgba(220, 38, 38, 0.18)',
      statusBorder: '#DC2626',
      statusText: '#991B1B',
      statusLabel: status === 'cancelled' ? 'CANCELLED' : 'REVOKED',
      strapBg: '#450A0A',
      strapText: '#FEE2E2',
      strapStripe: '#EF4444',
      finish: 'matte',
      metal: 'graphite',
      isRevoked: true,
    };
  }

  return {
    bgStops: ['#F8FAFD', '#E2E8F0', '#D8E3F2'],
    cardColor: '#E2E8F0',
    inkPrimary: '#1B2C4E',
    inkSecondary: '#475569',
    accent: '#2B5797',
    accentSoft: 'rgba(43, 87, 151, 0.12)',
    pillBg: '#1B2C4E',
    pillText: '#F8FAFD',
    statusBg: 'rgba(100, 116, 139, 0.15)',
    statusBorder: '#64748B',
    statusText: '#334155',
    statusLabel: status.toUpperCase().replace(/_/g, ' '),
    strapBg: '#1B2C4E',
    strapText: '#F8FAFD',
    strapStripe: '#60A5FA',
    finish: 'glossy',
    metal: 'silver',
    isRevoked: false,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const last = lines[maxLines - 1];
    if (last.length > 3) lines[maxLines - 1] = `${last.slice(0, -1)}…`;
  }
  return lines;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: TicketPalette,
  isPremium: boolean
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, palette.bgStops[0]);
  grad.addColorStop(0.5, palette.bgStops[1]);
  grad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative glow orb
  const orb = ctx.createRadialGradient(w * 0.85, h * 0.18, 20, w * 0.85, h * 0.18, w * 0.65);
  orb.addColorStop(0, palette.accentSoft);
  orb.addColorStop(1, 'transparent');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, w, h);

  // Subtle grid pattern
  ctx.strokeStyle = isPremium ? 'rgba(255,255,255,0.04)' : 'rgba(27,44,78,0.04)';
  ctx.lineWidth = 1;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 64; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Top accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, w, 18);

  // Inner border frame
  ctx.strokeStyle = palette.statusBorder;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  roundRectPath(ctx, 28, 36, w - 56, h - 64, 34);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawRevokedStamp(ctx: CanvasRenderingContext2D, w: number, h: number, label: string) {
  ctx.save();
  ctx.translate(w / 2, h * 0.54);
  ctx.rotate(-Math.PI / 7);
  ctx.globalAlpha = 0.16;
  ctx.font = '900 132px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EF4444';
  ctx.fillText(label, 0, 0);
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#EF4444';
  ctx.strokeRect(-340, -90, 680, 180);
  ctx.restore();
}

export interface TicketArtworkInput {
  isPremium: boolean;
  status: RegistrationStatus;
  eventTitle: string;
  attendeeName: string;
  regNumber: string;
  registrationCode: string;
  checkedIn: boolean;
  note: string;
  premiumPrice?: number;
}

export interface TicketLanyardAssets {
  frontImage: string;
  backImage: string;
  strapImage: string;
  palette: TicketPalette;
}

export function buildTicketLanyardAssets(input: TicketArtworkInput): TicketLanyardAssets {
  const palette = getTicketPalette(input.isPremium, input.status);
  if (typeof document === 'undefined') {
    return {
      frontImage: '',
      backImage: '',
      strapImage: '',
      palette,
    };
  }
  const W = 1024;
  const H = 1440;

  // 1. Front Face
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = W;
  frontCanvas.height = H;
  const fctx = frontCanvas.getContext('2d');

  if (fctx) {
    drawBackground(fctx, W, H, palette, input.isPremium);

    // Header below lanyard slot clearance
    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.letterSpacing = '4px';
    fctx.fillText('AWS CLOUD CLUB  •  VIT BHOPAL', 72, 220);

    // Tier pill
    const tierLabel = input.isPremium ? '★  PREMIUM ALL-ACCESS PASS' : 'FREE STANDARD PASS';
    fctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const tierWidth = fctx.measureText(tierLabel).width + 56;
    roundRectPath(fctx, 72, 250, tierWidth, 54, 27);
    fctx.fillStyle = palette.pillBg;
    fctx.fill();
    fctx.fillStyle = palette.pillText;
    fctx.fillText(tierLabel, 100, 285);

    // Event Title
    fctx.fillStyle = palette.inkPrimary;
    fctx.font = '800 60px "Plus Jakarta Sans", system-ui, sans-serif';
    const titleLines = wrapLines(fctx, input.eventTitle, W - 144, 2);
    let y = 395;
    for (const line of titleLines) {
      fctx.fillText(line, 72, y);
      y += 72;
    }

    // Event Date & Venue
    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText('24 Dec 2026  •  Auditorium AB-1, VIT Bhopal', 72, y + 18);

    // Status Banner
    const statusY = y + 72;
    roundRectPath(fctx, 72, statusY, W - 144, 78, 18);
    fctx.fillStyle = palette.statusBg;
    fctx.fill();
    fctx.strokeStyle = palette.statusBorder;
    fctx.lineWidth = 2.5;
    fctx.stroke();

    fctx.fillStyle = palette.statusText;
    fctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText(`STATUS: ${palette.statusLabel}`, 104, statusY + 49);

    // Perforated dashed divider
    const divY = statusY + 132;
    fctx.save();
    fctx.setLineDash([12, 10]);
    fctx.strokeStyle = palette.statusBorder;
    fctx.globalAlpha = 0.45;
    fctx.lineWidth = 3;
    fctx.beginPath();
    fctx.moveTo(72, divY);
    fctx.lineTo(W - 72, divY);
    fctx.stroke();
    fctx.restore();

    // Attendee block
    const infoY = divY + 68;
    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText('ATTENDEE', 72, infoY);
    fctx.fillStyle = palette.inkPrimary;
    fctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
    const nameLine = wrapLines(fctx, input.attendeeName, W - 144, 1)[0] || input.attendeeName;
    fctx.fillText(nameLine, 72, infoY + 54);

    // Reg No & Check-In
    const row2Y = infoY + 140;
    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText('REG NUMBER', 72, row2Y);
    fctx.fillText('ENTRY CHECK-IN', 540, row2Y);

    fctx.fillStyle = palette.inkPrimary;
    fctx.font = '700 34px ui-monospace, SFMono-Regular, Menlo, monospace';
    fctx.fillText(input.regNumber, 72, row2Y + 46);
    fctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText(input.checkedIn ? '✓ CHECKED IN' : 'PENDING ENTRY', 540, row2Y + 46);

    // Pass Code highlight box
    const codeBoxY = row2Y + 104;
    roundRectPath(fctx, 72, codeBoxY, W - 144, 134, 22);
    fctx.fillStyle = input.isPremium ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)';
    fctx.fill();
    fctx.strokeStyle = palette.statusBorder;
    fctx.globalAlpha = 0.5;
    fctx.lineWidth = 2;
    fctx.stroke();
    fctx.globalAlpha = 1;

    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText('PASS CODE', 104, codeBoxY + 42);
    fctx.fillStyle = palette.accent;
    fctx.font = '800 42px ui-monospace, SFMono-Regular, Menlo, monospace';
    fctx.fillText(input.registrationCode, 104, codeBoxY + 98);

    // Footer
    fctx.fillStyle = palette.inkSecondary;
    fctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    fctx.fillText('Click card to flip  •  Drag to swing', 72, H - 64);

    if (palette.isRevoked) {
      drawRevokedStamp(fctx, W, H, palette.statusLabel);
    }
  }

  // 2. Back Face
  const backCanvas = document.createElement('canvas');
  backCanvas.width = W;
  backCanvas.height = H;
  const bctx = backCanvas.getContext('2d');

  if (bctx) {
    drawBackground(bctx, W, H, palette, input.isPremium);

    bctx.fillStyle = palette.inkSecondary;
    bctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    bctx.fillText('OFFICIAL EVENT CREDENTIAL', 72, 220);

    bctx.fillStyle = palette.inkPrimary;
    bctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
    bctx.fillText(input.isPremium ? 'Premium Pass Perks' : 'Standard Pass Access', 72, 286);

    // Perks list
    const premiumPriceDisplay = input.premiumPrice || 249;
    const perks = input.isPremium
      ? ['• Priority Auditorium Seating', '• Official AWS Club Swag Kit', '• Hands-on Workshop Access', `• Premium Tier (INR ${premiumPriceDisplay})`]
      : ['• General Keynote & Session Access', '• Community Networking Lounge', '• Digital Participation Certificate', '• Standard Free Tier (INR 0)'];

    bctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    bctx.fillStyle = palette.inkPrimary;
    let py = 365;
    for (const perk of perks) {
      bctx.fillText(perk, 72, py);
      py += 54;
    }

    // Deterministic verification matrix (QR-style visual)
    const boxSize = 360;
    const bx = (W - boxSize) / 2;
    const by = 630;
    roundRectPath(bctx, bx - 24, by - 24, boxSize + 48, boxSize + 48, 28);
    bctx.fillStyle = '#FFFFFF';
    bctx.fill();

    const cells = 11;
    const cellSize = boxSize / cells;
    let seed = hashString(input.registrationCode);
    bctx.fillStyle = '#0F172A';
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const filled = isCorner ? !(r === 1 && c === 1) && !(r === 1 && c === cells - 2) && !(r === cells - 2 && c === 1) : (seed & 1) === 1;
        if (filled) {
          bctx.fillRect(bx + c * cellSize + 2, by + r * cellSize + 2, cellSize - 4, cellSize - 4);
        }
      }
    }

    bctx.fillStyle = palette.accent;
    bctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    bctx.textAlign = 'center';
    bctx.fillText(input.registrationCode, W / 2, by + boxSize + 92);

    bctx.fillStyle = palette.inkSecondary;
    bctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const noteLines = wrapLines(bctx, input.note, W - 160, 3);
    let ny = by + boxSize + 156;
    for (const line of noteLines) {
      bctx.fillText(line, W / 2, ny);
      ny += 36;
    }

    bctx.fillText('AWS Cloud Club • VIT Bhopal University', W / 2, H - 64);
    bctx.textAlign = 'left';

    if (palette.isRevoked) {
      drawRevokedStamp(bctx, W, H, palette.statusLabel);
    }
  }

  // 3. Strap Image (wide texture repeating along the lanyard band)
  const strapCanvas = document.createElement('canvas');
  strapCanvas.width = 768;
  strapCanvas.height = 192;
  const sctx = strapCanvas.getContext('2d');
  if (sctx) {
    sctx.fillStyle = palette.strapBg;
    sctx.fillRect(0, 0, strapCanvas.width, strapCanvas.height);

    // Top & bottom woven edge stripes
    sctx.fillStyle = palette.strapStripe;
    sctx.fillRect(0, 14, strapCanvas.width, 10);
    sctx.fillRect(0, strapCanvas.height - 24, strapCanvas.width, 10);

    // Repeating club text
    sctx.fillStyle = palette.strapText;
    sctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    sctx.textBaseline = 'middle';
    const text = input.isPremium
      ? 'AWS CLOUD CLUB VITB  ★  PREMIUM PASS  ★  '
      : 'AWS CLOUD CLUB VITB  •  COMMUNITY DAY  •  ';
    sctx.fillText(text, 24, strapCanvas.height / 2);
  }

  return {
    frontImage: frontCanvas.toDataURL('image/png'),
    backImage: backCanvas.toDataURL('image/png'),
    strapImage: strapCanvas.toDataURL('image/png'),
    palette,
  };
}
