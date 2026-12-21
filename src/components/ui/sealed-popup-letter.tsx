"use client";

import * as React from "react";

/**
 * SealedPopupLetter — AWS SBG Christmas Event-Day Edition
 *
 * 100% self-contained CSS 3D hinged envelope with ZERO external image
 * dependencies (no broken links ever!). Includes:
 *   - Brushed deep-navy metallic envelope with gold foil trim
 *   - Embossed crimson/gold Christmas wax seal stamped "AWS"
 *   - Opening flap, sliding folded card, 3D pop-up snow hills, pine trees,
 *     glowing Bhopal domes, gift boxes, twinkling golden stars
 *   - Gentle animated falling Christmas snow inside the 3D scene
 *   - Interactive drag tilt parallax & "Look closer" camera zoom
 */

export type SealedPopupLetterProps = {
  height?: number | string;
  name?: string;
  issue?: string;
  eyebrow?: string;
  headline?: string;
  body?: string;
  /** Automatically breaks the seal and plays the opening sequence after mount. */
  autoOpen?: boolean;
  /** Removes outer border/radius when rendered full-bleed inside a fullscreen popup. */
  fullscreen?: boolean;
  children?: React.ReactNode;
  onOpenChange?: (opened: boolean) => void;
  className?: string;
};

export const END = 3.8;
export const FOLD_OPEN = 54;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const inOut = (x: number) => {
  x = clamp01(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const out3 = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const spring = (x: number) => {
  x = clamp01(x);
  const c = 1.25;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

export function pose(t: number) {
  return {
    crack: out3(t / 0.3),
    flap: inOut((t - 0.15) / 0.58),
    slide: inOut((t - 0.82) / 0.95),
    exit: inOut((t - 1.7) / 0.72),
    tip: inOut((t - 2.15) / 0.58),
    open: inOut((t - 2.55) / 0.58),
    pop: [0, 1, 2].map((i) =>
      Math.min(spring((t - 2.7 - i * 0.08) / 0.55), inOut((t - 2.55) / 0.58))
    ),
    stars: out3((t - 3.05) / 0.5),
    copy: out3((t - 3.1) / 0.48),
    chrome: out3((t - 3.25) / 0.45),
  };
}

export function fold(open: number) {
  return 180 - (180 - FOLD_OPEN) * open;
}

export function lidTurn(phi: number) {
  return FOLD_OPEN - phi;
}

export function layerTilt(phi: number, k: number) {
  return -(1 - k) * (180 - phi);
}

export function cardWidth(cw: number, ch: number) {
  return Math.max(230, Math.min(ch * 0.62, cw * 0.82, 500));
}

function tornEdge(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  n: number,
  amp: number,
  seed: number
) {
  const pts: string[] = [];
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const j = (rnd() - 0.5) * 2 * amp;
    pts.push((x0 + dx * f + nx * j).toFixed(1) + "px " + (y0 + dy * f + ny * j).toFixed(1) + "px");
  }
  return pts;
}

// Deterministic snowflake positions for smooth SSR-safe snow
const SNOWFLAKES = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 98) + 1,
  size: 2 + (i % 4) * 1.4,
  dur: 6 + (i % 5) * 2.1,
  delay: -((i * 1.37) % 10),
  drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 7),
  opacity: 0.35 + (i % 5) * 0.13,
}));

const STARS: [number, number, number, number][] = [
  [0.12, 0.14, 14, 0.0],
  [0.24, 0.28, 10, 0.9],
  [0.37, 0.11, 12, 0.4],
  [0.52, 0.19, 15, 1.5],
  [0.64, 0.09, 11, 0.7],
  [0.74, 0.26, 13, 2.0],
  [0.84, 0.13, 12, 1.2],
  [0.18, 0.4, 9, 1.7],
  [0.89, 0.36, 9, 0.3],
];

const CSS =
  ".spl-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;color:#F8FAFD;font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif;user-select:none;-webkit-user-select:none;border-radius:24px;border:1px solid rgba(96,165,250,0.28);box-shadow:0 24px 64px -20px rgba(0,0,0,0.8)}" +
  ".spl-root *{box-sizing:border-box}" +
  ".spl-wall{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 25%,#1E3A6D 0%,#0E1B33 52%,#050A14 100%)}" +
  ".spl-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}" +
  ".spl-flake{position:absolute;top:-12px;border-radius:999px;background:#fff;box-shadow:0 0 6px rgba(255,255,255,0.6);animation:spl-fall var(--dur) linear var(--delay) infinite}" +
  "@keyframes spl-fall{0%{transform:translate3d(0,-10px,0);opacity:0}10%{opacity:var(--op)}85%{opacity:var(--op)}100%{transform:translate3d(var(--drift),620px,0);opacity:0}}" +
  ".spl-stage{position:absolute;inset:0;touch-action:pan-y;cursor:grab;z-index:3}" +
  ".spl-stage[data-drag='1']{cursor:grabbing}" +
  ".spl-world,.spl-g{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}" +
  ".spl-world{left:50%;top:50%;pointer-events:none}" +
  ".spl-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}" +
  ".spl-g[data-live='1'] button,.spl-g[data-live='1'] a,.spl-world .spl-seal-btn{pointer-events:auto}" +
  ".spl-shadow{position:absolute;background:rgba(0,0,0,.62);filter:blur(var(--spl-blur));border-radius:10px}" +
  ".spl-seal-btn{position:absolute;border:0;padding:0;margin:0;background:transparent;border-radius:50%;cursor:pointer;outline:none}" +
  ".spl-seal-btn::after{content:'';position:absolute;inset:-14%;border-radius:50%;border:1.5px solid rgba(251,191,36,.85);opacity:0;animation:spl-ping 2.2s cubic-bezier(.2,.7,.3,1) 0.7s infinite}" +
  "@keyframes spl-ping{0%{opacity:.9;transform:scale(.84)}70%{opacity:0;transform:scale(1.25)}100%{opacity:0;transform:scale(1.25)}}" +
  ".spl-star{position:absolute;animation:spl-twinkle 2.8s ease-in-out infinite;pointer-events:none}" +
  "@keyframes spl-twinkle{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.18);filter:brightness(1.4)}}" +
  ".spl-close{position:absolute;display:grid;place-items:center;border:1px solid rgba(255,255,255,0.22);background:rgba(7,13,25,0.65);color:#F8FAFD;cursor:pointer;border-radius:50%;padding:0}" +
  ".spl-close:hover{background:#2B5797}" +
  ".spl-chrome{position:absolute;inset:0;z-index:4;display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto 1fr auto;align-items:center;column-gap:12px;padding:clamp(14px,2.5cqw,24px);pointer-events:none;font-family:ui-monospace,'SFMono-Regular',Menlo,monospace;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:rgba(216,227,242,.88)}" +
  ".spl-label{grid-row:3;grid-column:1/-1;justify-self:start;white-space:nowrap;transition:opacity .45s ease}" +
  ".spl-hint{grid-row:1;grid-column:2;justify-self:center;text-align:center;transition:opacity .45s ease}" +
  ".spl-pill{grid-row:1;grid-column:1;justify-self:start;pointer-events:auto;white-space:nowrap;font:inherit;letter-spacing:inherit;text-transform:inherit;color:#F8FAFD;background:rgba(7,13,25,.55);border:1px solid rgba(147,197,253,.45);border-radius:999px;padding:7px 14px;cursor:pointer;transition:background .25s ease,opacity .45s ease}" +
  ".spl-pill:hover{background:rgba(43,87,151,.65)}" +
  "@container (max-width:520px){.spl-hint{grid-row:2;grid-column:1/-1;align-self:start;margin-top:6px}}" +
  "@media (prefers-reduced-motion:reduce){.spl-flake,.spl-seal-btn::after,.spl-star{animation:none}}";

const WaxSealSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <radialGradient id="awsWaxGrad" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#ef4444" />
        <stop offset="55%" stopColor="#b91c1c" />
        <stop offset="100%" stopColor="#6b0f1a" />
      </radialGradient>
      <linearGradient id="awsGoldRing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="50%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#fef3c7" />
      </linearGradient>
    </defs>
    <path
      d="M60 4 C74 5, 82 11, 95 19 C106 27, 115 41, 115 58 C116 74, 108 91, 95 101 C83 111, 69 116, 55 114 C39 113, 24 106, 14 93 C5 80, 4 63, 7 47 C11 31, 21 16, 36 9 C44 5, 52 4, 60 4 Z"
      fill="url(#awsWaxGrad)"
      stroke="url(#awsGoldRing)"
      strokeWidth="3"
    />
    <circle cx="60" cy="60" r="41" fill="none" stroke="url(#awsGoldRing)" strokeWidth="2" strokeDasharray="3 3" opacity="0.9" />
    <circle cx="60" cy="60" r="35" fill="rgba(107,15,26,0.45)" stroke="url(#awsGoldRing)" strokeWidth="1.5" />
    <text
      x="60"
      y="58"
      textAnchor="middle"
      fill="#fef3c7"
      fontSize="24"
      fontWeight="900"
      fontFamily="'Bebas Neue', sans-serif"
      letterSpacing="2"
    >
      AWS
    </text>
    <text
      x="60"
      y="76"
      textAnchor="middle"
      fill="#fde68a"
      fontSize="9.5"
      fontWeight="700"
      fontFamily="ui-monospace, monospace"
      letterSpacing="2.2"
    >
      OPEN
    </text>
  </svg>
);

const StarSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z"
      fill="#fde68a"
    />
  </svg>
);

export default function SealedPopupLetter({
  height = "560px",
  name = "AWS SBG Shop",
  issue = "Event Day · 24 Dec 2026",
  eyebrow = "Christmas Drop",
  headline = "Shop Our Merch",
  body = "Scan the QR, upload your screenshot & enter your UTR.",
  autoOpen = false,
  fullscreen = false,
  children,
  onOpenChange,
  className,
}: SealedPopupLetterProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const worldRef = React.useRef<HTMLDivElement | null>(null);
  const envRef = React.useRef<HTMLDivElement | null>(null);
  const flapRef = React.useRef<HTMLDivElement | null>(null);
  const sealLoRef = React.useRef<HTMLDivElement | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const shadowRef = React.useRef<HTMLDivElement | null>(null);
  const shadowCardRef = React.useRef<HTMLDivElement | null>(null);
  const shadowLidRef = React.useRef<HTMLDivElement | null>(null);
  const lidRef = React.useRef<HTMLDivElement | null>(null);
  const copyRef = React.useRef<HTMLDivElement | null>(null);
  const chromeRef = React.useRef<HTMLDivElement | null>(null);
  const layerRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const [size, setSize] = React.useState({ cw: 0, ch: 0 });
  const [opened, setOpened] = React.useState(false);
  const [closer, setCloser] = React.useState(false);

  const live = React.useRef({
    t: 0,
    dir: 0,
    yaw: 0,
    pitch: 0,
    yawT: 0,
    pitchT: 0,
    hx: 0,
    hy: 0,
    view: 0,
    viewT: 0,
    drag: null as null | { id: number; x: number; y: number },
    reduced: false,
    visible: true,
    size: { cw: 0, ch: 0 },
    clock: 0,
  });

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const s = { cw: Math.round(r.width), ch: Math.round(r.height) };
      live.current.size = s;
      setSize((p) => (p.cw === s.cw && p.ch === s.ch ? p : s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMq = () => {
      live.current.reduced = Boolean(mq?.matches);
    };
    onMq();
    mq?.addEventListener("change", onMq);
    const io = new IntersectionObserver((es) => {
      live.current.visible = es[0]?.isIntersecting ?? true;
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      mq?.removeEventListener("change", onMq);
    };
  }, []);

  const W = cardWidth(size.cw || 480, size.ch || 560);
  const h = W * 0.62;
  const EW = W * 1.08;
  const EH = W * 0.72;

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let raf = 0;
    let last = performance.now();
    const L = live.current;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!L.visible) return;
      L.clock += dt;
      if (L.dir !== 0) {
        if (L.reduced) L.t = L.dir > 0 ? END : 0;
        else L.t += dt * (L.dir > 0 ? 1.2 : -1.4);
        if (L.t >= END) {
          L.t = END;
          L.dir = 0;
        } else if (L.t <= 0) {
          L.t = 0;
          L.dir = 0;
        }
      }
      const k = (rate: number) => 1 - Math.exp(-rate * dt);
      if (!L.drag && !L.reduced) {
        L.yaw += (L.yawT + L.hx * 4 - L.yaw) * k(5);
        L.pitch += (L.pitchT - L.hy * 3 - L.pitch) * k(5);
      } else {
        L.yaw += (L.yawT - L.yaw) * k(L.reduced ? 60 : 10);
        L.pitch += (L.pitchT - L.pitch) * k(L.reduced ? 60 : 10);
      }
      L.view += (L.viewT - L.view) * k(L.reduced ? 60 : 3.2);
      draw();
    };
    const draw = () => {
      const { cw, ch } = L.size;
      if (!cw || !ch) return;
      const W = cardWidth(cw, ch);
      const h = W * 0.62;
      const EH = W * 0.72;
      const p = pose(L.t);
      const phi = fold(p.open);
      const rad = (FOLD_OPEN * Math.PI) / 180;
      const sway = L.reduced ? 0 : 1;
      const idle = Math.sin(L.clock * 1.1) * sway;
      const oy = -Math.min(18, ch * 0.028);

      const P = W * 4.2;
      const mag = Math.max(1, Math.min(1.16, (cw - 32) / (W * 1.15), (ch * 0.86) / (W * 1.1)));
      const zoomZ = P * (1 - 1 / mag);
      const v = L.view;
      const yaw = L.yaw - v * (cw < W * 1.5 ? 0 : 8);
      const pitch = L.pitch - 4 + v * 8 + idle * 0.7 * (1 - p.exit);
      if (worldRef.current) {
        worldRef.current.style.transform =
          "translate3d(0," +
          (oy + v * h * 0.08).toFixed(2) +
          "px," +
          (v * zoomZ).toFixed(2) +
          "px) rotateX(" +
          pitch.toFixed(3) +
          "deg) rotateY(" +
          yaw.toFixed(3) +
          "deg)";
      }

      const envY0 = h * 0.1 + idle * 3 * (1 - p.flap);
      const envY = envY0 + p.slide * W * 0.28 + p.exit * (ch * 0.52 + W * 0.9);
      const envFade = 1 - clamp01((p.exit - 0.42) / 0.5);
      if (envRef.current) {
        envRef.current.style.transform = "translate3d(0," + envY.toFixed(2) + "px,0)";
        envRef.current.style.setProperty("--spl-env-o", envFade.toFixed(3));
      }
      if (flapRef.current) {
        flapRef.current.style.transform =
          "translate3d(0," +
          (-EH / 2).toFixed(2) +
          "px," +
          (11 - 33 * p.flap).toFixed(2) +
          "px) rotateX(" +
          (178 * p.flap).toFixed(2) +
          "deg)";
      }
      if (sealLoRef.current) {
        sealLoRef.current.style.transform =
          "translate3d(0," +
          (p.crack * W * 0.014).toFixed(2) +
          "px,12.5px) rotate(" +
          (p.crack * 6).toFixed(2) +
          "deg)";
      }

      const cardPre = envY0 + p.slide * W * 0.28 - EH / 2 + W * 0.04 - p.slide * h * 0.95;
      const mid = -h * 0.5;
      const settled = h * 0.5 - h * Math.cos(rad) * 0.5 + h * 0.03;
      const cardY =
        cardPre + (mid - cardPre) * p.exit + (settled - mid) * (0.55 * p.tip + 0.45 * p.open);
      const cardZ = 2 + p.exit * W * 0.05;
      const tilt = -FOLD_OPEN * (1 - p.tip);
      const cardT =
        "translate3d(0," +
        cardY.toFixed(2) +
        "px," +
        cardZ.toFixed(2) +
        "px) rotateX(" +
        tilt.toFixed(3) +
        "deg)";
      if (cardRef.current) cardRef.current.style.transform = cardT;
      const lidT = "rotateX(" + lidTurn(phi).toFixed(3) + "deg) translateZ(-1.5px)";
      if (lidRef.current) lidRef.current.style.transform = lidT;

      const layersCfg = [
        { s: 0.06, lift: 0.04 },
        { s: 0.14, lift: 0.0 },
        { s: 0.23, lift: 0.0 },
      ];
      layersCfg.forEach((ly, i) => {
        const el = layerRefs.current[i];
        if (!el) return;
        const kk = p.pop[i];
        const s = ly.s * h;
        const py = s * Math.cos(rad);
        const pz = 0.8 + i * 0.4 + s * Math.sin(rad);
        el.style.transform =
          "translate3d(0," +
          py.toFixed(2) +
          "px," +
          pz.toFixed(2) +
          "px) rotateX(" +
          layerTilt(FOLD_OPEN, kk).toFixed(3) +
          "deg) translateY(" +
          (-ly.lift * h).toFixed(2) +
          "px)";
        el.style.opacity = clamp01(kk / 0.08).toFixed(3);
      });

      if (shadowRef.current) {
        shadowRef.current.style.transform =
          "translate3d(" +
          (W * 0.05).toFixed(2) +
          "px," +
          (W * 0.09).toFixed(2) +
          "px," +
          (-W * 0.18).toFixed(2) +
          "px) scale3d(1,1,0.02)";
        shadowRef.current.style.opacity = (0.85 * (1 - v * 0.7) * Math.max(p.exit, 0.55 * p.slide)).toFixed(3);
      }
      if (shadowCardRef.current) shadowCardRef.current.style.transform = cardT;
      if (shadowLidRef.current) shadowLidRef.current.style.transform = lidT;

      if (copyRef.current) {
        copyRef.current.style.opacity = p.copy.toFixed(3);
        copyRef.current.style.transform = "translateY(" + ((1 - p.copy) * 8).toFixed(2) + "px)";
      }
      if (chromeRef.current) chromeRef.current.style.setProperty("--spl-chrome", p.chrome.toFixed(3));
      if (rootRef.current) {
        rootRef.current.style.setProperty("--spl-stars", p.stars.toFixed(3));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const play = React.useCallback(
    (dir: 1 | -1) => {
      live.current.dir = dir;
      const next = dir > 0;
      setOpened(next);
      onOpenChange?.(next);
      if (dir < 0) {
        setCloser(false);
        live.current.viewT = 0;
        live.current.yawT = 0;
        live.current.pitchT = 0;
      }
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!autoOpen) return undefined;
    const timer = window.setTimeout(() => {
      play(1);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoOpen, play]);

  const interactive = (t: EventTarget | null) =>
    !!(t as HTMLElement | null)?.closest?.("input,button,a,textarea,select,label");

  const onPointerDown = (e: React.PointerEvent) => {
    if (interactive(e.target) || e.button !== 0) return;
    live.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    stageRef.current?.setAttribute("data-drag", "1");
    stageRef.current?.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const L = live.current;
    const r = rootRef.current?.getBoundingClientRect();
    if (r && e.pointerType === "mouse") {
      L.hx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      L.hy = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    if (!L.drag || L.drag.id !== e.pointerId) return;
    const dx = e.clientX - L.drag.x;
    const dy = e.clientY - L.drag.y;
    L.drag.x = e.clientX;
    L.drag.y = e.clientY;
    L.yawT = Math.max(-28, Math.min(28, L.yawT + dx * 0.25));
    L.pitchT = Math.max(-16, Math.min(16, L.pitchT - dy * 0.18));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const L = live.current;
    if (L.drag && L.drag.id === e.pointerId) {
      L.drag = null;
      stageRef.current?.removeAttribute("data-drag");
    }
  };

  const flapPoly = (inset: number) => {
    const tipY = EH * 0.6 - inset;
    const pts = ["0px 0px", EW.toFixed(1) + "px 0px"];
    pts.push(...tornEdge(EW - inset, inset * 0.3, EW / 2, tipY, 20, W * 0.004, 7));
    pts.push((EW / 2).toFixed(1) + "px " + tipY.toFixed(1) + "px");
    pts.push(...tornEdge(EW / 2, tipY, inset, inset * 0.3, 20, W * 0.004, 19));
    return "polygon(" + pts.join(",") + ")";
  };
  const pocketPoly =
    "polygon(0px 0px," +
    (EW / 2).toFixed(1) +
    "px " +
    (EH * 0.5).toFixed(1) +
    "px," +
    EW.toFixed(1) +
    "px 0px," +
    EW.toFixed(1) +
    "px " +
    EH.toFixed(1) +
    "px,0px " +
    EH.toFixed(1) +
    "px)";
  const sealD = W * 0.24;
  const sealY = -EH / 2 + EH * 0.56;
  const crack = (top: boolean) => {
    const pts = tornEdge(0, sealD * 0.46, sealD, sealD * 0.54, 9, sealD * 0.05, 31);
    const line = [
      "0px " + (sealD * 0.46).toFixed(1) + "px",
      ...pts,
      sealD.toFixed(1) + "px " + (sealD * 0.54).toFixed(1) + "px",
    ];
    return top
      ? "polygon(0px 0px," + sealD.toFixed(1) + "px 0px," + line.slice().reverse().join(",") + ")"
      : "polygon(" + line.join(",") + "," + sealD.toFixed(1) + "px " + sealD.toFixed(1) + "px,0px " + sealD.toFixed(1) + "px)";
  };

  const leafEnv = { opacity: "var(--spl-env-o)" } as unknown as React.CSSProperties;

  return (
    <div
      ref={rootRef}
      className={"spl-root" + (className ? " " + className : "")}
      style={{
        height,
        width: "100%",
        ...(fullscreen ? { borderRadius: 0, border: "none", boxShadow: "none" } : {}),
        ["--spl-blur" as string]: Math.round(W * 0.04) + "px",
      }}
    >
      <style>{CSS}</style>
      <div className="spl-wall" aria-hidden="true" />

      {/* Falling Christmas Snow */}
      <div className="spl-snow" aria-hidden="true">
        {SNOWFLAKES.map((f) => (
          <span
            key={f.id}
            className="spl-flake"
            style={{
              left: `${f.left}%`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              ["--dur" as string]: `${f.dur}s`,
              ["--delay" as string]: `${f.delay}s`,
              ["--drift" as string]: `${f.drift}px`,
              ["--op" as string]: f.opacity,
            }}
          />
        ))}
      </div>

      <div
        ref={stageRef}
        className="spl-stage"
        style={{ perspective: Math.round(W * 4.2) + "px", perspectiveOrigin: "50% 42%" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          live.current.hx = 0;
          live.current.hy = 0;
        }}
      >
        <div ref={worldRef} className="spl-world">
          {/* Cast Shadow */}
          <div ref={shadowRef} className="spl-g" aria-hidden="true">
            <div ref={shadowCardRef} className="spl-g">
              <div ref={shadowLidRef} className="spl-g">
                <div className="spl-shadow" style={{ left: -W / 2, top: -h, width: W, height: h }} />
              </div>
              <div className="spl-g" style={{ transform: "rotateX(" + FOLD_OPEN + "deg)" }}>
                <div className="spl-shadow" style={{ left: -W / 2, top: 0, width: W, height: h }} />
              </div>
            </div>
          </div>

          {/* 3D Navy & Gold Foil Envelope */}
          <div ref={envRef} className="spl-g">
            <div
              className="spl-shadow"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2 + W * 0.04,
                top: -EH / 2 + W * 0.06,
                width: EW,
                height: EH,
                transform: "translateZ(" + (-W * 0.25).toFixed(1) + "px)",
              }}
            />
            {/* Inside liner */}
            <div
              className="spl-face"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2,
                top: -EH / 2,
                width: EW,
                height: EH,
                transform: "translateZ(-26px)",
                borderRadius: 10,
                background:
                  "repeating-linear-gradient(45deg, rgba(251,191,36,0.08) 0 10px, rgba(96,165,250,0.05) 10px 20px), linear-gradient(160deg,#1E3A6D,#0A1324)",
                border: "1px solid rgba(251,191,36,0.35)",
              }}
            />
            {/* Pocket */}
            <div
              className="spl-face"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2,
                top: -EH / 2,
                width: EW,
                height: EH,
                transform: "translateZ(10px)",
                clipPath: pocketPoly,
                borderRadius: 10,
                background:
                  "radial-gradient(90% 70% at 35% 20%, rgba(96,165,250,0.22), transparent 65%), linear-gradient(170deg,#162B50 0%,#0B1528 65%,#070D19 100%)",
                border: "1px solid rgba(251,191,36,0.35)",
              }}
            />
            {/* Flap with gold trim & top half of wax seal */}
            <div ref={flapRef} className="spl-g">
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ ...leafEnv, left: -EW / 2, top: 0, width: EW, height: EH * 0.62 }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    clipPath: flapPoly(0),
                    background: "linear-gradient(135deg,#fde68a,#d97706 45%,#fef3c7 75%,#b45309)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    clipPath: flapPoly(W * 0.009),
                    background: "linear-gradient(180deg,#1B3460 0%,#0E1D38 100%)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: EW / 2 - sealD / 2,
                    top: EH * 0.56 - sealD / 2,
                    width: sealD,
                    height: sealD,
                    clipPath: crack(true),
                  }}
                >
                  <WaxSealSvg size={sealD} />
                </div>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{
                  ...leafEnv,
                  left: -EW / 2,
                  top: 0,
                  width: EW,
                  height: EH * 0.62,
                  transform: "rotateY(180deg)",
                  clipPath: flapPoly(0),
                  background: "repeating-linear-gradient(45deg, rgba(251,191,36,0.12) 0 8px, transparent 8px 16px), linear-gradient(180deg,#0A1324,#1E3A6D)",
                }}
              />
            </div>
            {/* Bottom half of wax seal */}
            <div ref={sealLoRef} className="spl-g" style={{ left: -sealD / 2, top: sealY - sealD / 2 }}>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ ...leafEnv, left: 0, top: 0, width: sealD, height: sealD, clipPath: crack(false) }}
              >
                <WaxSealSvg size={sealD} />
              </div>
            </div>
            <button
              type="button"
              className="spl-seal-btn"
              aria-label="Break the seal and open"
              disabled={opened}
              tabIndex={opened ? -1 : 0}
              onClick={() => play(1)}
              style={{
                left: -sealD * 0.58,
                top: sealY - sealD * 0.58,
                width: sealD * 1.16,
                height: sealD * 1.16,
                transform: "translateZ(14px)",
                pointerEvents: opened ? "none" : "auto",
              }}
            />
          </div>

          {/* Folded Christmas Card */}
          <div ref={cardRef} className="spl-g" data-live={opened ? "1" : "0"}>
            <div ref={lidRef} className="spl-g">
              {/* Inside top sky backdrop */}
              <div
                className="spl-face"
                style={{
                  left: -W / 2,
                  top: -h,
                  width: W,
                  height: h,
                  borderRadius: "10px 10px 0 0",
                  background:
                    "radial-gradient(75% 65% at 50% 88%, rgba(96,165,250,0.34), transparent 70%), linear-gradient(180deg,#081224 0%,#13294B 68%,#1E3A6D 100%)",
                  border: "1px solid rgba(251,191,36,0.3)",
                }}
              >
                {STARS.map(([x, y, sz, delay], i) => (
                  <div
                    key={i}
                    className="spl-star"
                    style={{
                      left: `${x * 100}%`,
                      top: `${y * 100}%`,
                      animationDelay: `${delay}s`,
                      opacity: "var(--spl-stars)" as unknown as number,
                    }}
                  >
                    <StarSvg size={sz} />
                  </div>
                ))}
                <div
                  className="pointer-events-none absolute inset-x-[10%] top-[18%] text-center"
                  style={{ opacity: "var(--spl-stars)" as unknown as number }}
                >
                  <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#93C5FD] font-bold">
                    {eyebrow}
                  </p>
                  <h3
                    className="mt-1 text-white uppercase tracking-wider leading-none"
                    style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: Math.max(26, Math.round(W * 0.088)) }}
                  >
                    {headline}
                  </h3>
                  <p className="mt-1 text-[11px] text-[#D8E3F2]/85 max-w-[260px] mx-auto leading-snug">
                    {body}
                  </p>
                </div>
                {!fullscreen && (
                  <button
                    type="button"
                    className="spl-close"
                    aria-label="Close letter"
                    tabIndex={opened ? 0 : -1}
                    disabled={!opened}
                    onClick={() => play(-1)}
                    style={{ right: 10, top: 10, width: 28, height: 28 }}
                  >
                    <svg width="11" height="11" viewBox="0 0 10 10" aria-hidden="true">
                      <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                )}
              </div>
              {/* Outside cover */}
              <div
                className="spl-face"
                aria-hidden="true"
                style={{
                  left: -W / 2,
                  top: -h,
                  width: W,
                  height: h,
                  transform: "rotateX(180deg)",
                  borderRadius: 10,
                  background: "linear-gradient(155deg,#0E1B33 0%,#070D19 100%)",
                  border: "1px solid rgba(251,191,36,0.45)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  gap: 6,
                }}
              >
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: Math.round(W * 0.14), color: "#60A5FA", lineHeight: 1 }}>
                  AWS
                </span>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: Math.round(W * 0.068), color: "#F8FAFD", letterSpacing: 2 }}>
                  {name}
                </span>
                <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 10, color: "#93C5FD", letterSpacing: 2.4, textTransform: "uppercase" }}>
                  {issue}
                </span>
              </div>
            </div>

            {/* Pop-Up Layer 0: Snowy Winter Hills */}
            <div
              ref={(el) => {
                layerRefs.current[0] = el;
              }}
              className="spl-face"
              aria-hidden="true"
              style={{
                left: -W * 0.48,
                top: -h * 0.34,
                width: W * 0.96,
                height: h * 0.34,
                overflow: "visible",
                transformOrigin: "50% 100%",
                opacity: 0,
              }}
            >
              <svg viewBox="0 0 400 100" className="w-full h-full" preserveAspectRatio="none">
                <path d="M0,100 L0,62 Q65,18 140,56 Q220,10 300,52 Q355,22 400,58 L400,100 Z" fill="#1E3A6D" />
                <path d="M0,62 Q65,18 140,56 Q220,10 300,52 Q355,22 400,58 L400,66 Q355,32 300,60 Q220,20 140,64 Q65,28 0,70 Z" fill="#DBEAFE" opacity="0.85" />
              </svg>
            </div>

            {/* Pop-Up Layer 1: Christmas Pines + Bhopal Domes */}
            <div
              ref={(el) => {
                layerRefs.current[1] = el;
              }}
              className="spl-face"
              aria-hidden="true"
              style={{
                left: -W * 0.46,
                top: -h * 0.38,
                width: W * 0.92,
                height: h * 0.38,
                overflow: "visible",
                transformOrigin: "50% 100%",
                opacity: 0,
              }}
            >
              <svg viewBox="0 0 400 120" className="w-full h-full" preserveAspectRatio="xMidYMax meet">
                {/* Left Christmas pine trees */}
                <polygon points="48,25 26,65 36,65 20,96 76,96 60,65 70,65" fill="#065F46" />
                <polygon points="48,25 36,46 60,46" fill="#E0F2FE" opacity="0.9" />
                <circle cx="48" cy="22" r="4" fill="#fbbf24" />
                <polygon points="92,42 74,76 82,76 68,104 116,104 102,76 110,76" fill="#047857" />
                {/* Bhopal Mosque Silhouette Center */}
                <rect x="165" y="74" width="70" height="46" fill="#0F1B33" />
                <path d="M178,74 Q200,32 222,74 Z" fill="#1E3A6D" stroke="#fbbf24" strokeWidth="1.5" />
                <rect x="150" y="38" width="12" height="82" fill="#0F1B33" />
                <polygon points="150,38 156,22 162,38" fill="#fbbf24" />
                <rect x="238" y="38" width="12" height="82" fill="#0F1B33" />
                <polygon points="238,38 244,22 250,38" fill="#fbbf24" />
                {/* Glowing warm windows */}
                <rect x="180" y="88" width="8" height="14" rx="4" fill="#fde68a" />
                <rect x="196" y="85" width="8" height="17" rx="4" fill="#fde68a" />
                <rect x="212" y="88" width="8" height="14" rx="4" fill="#fde68a" />
                {/* Right Christmas pine trees */}
                <polygon points="310,40 292,76 300,76 286,104 334,104 320,76 328,76" fill="#047857" />
                <polygon points="355,22 332,64 342,64 326,98 384,98 368,64 378,64" fill="#065F46" />
                <polygon points="355,22 343,43 367,43" fill="#E0F2FE" opacity="0.9" />
                <circle cx="355" cy="19" r="4" fill="#fbbf24" />
              </svg>
            </div>

            {/* Pop-Up Layer 2: Snowbank + Gift Boxes */}
            <div
              ref={(el) => {
                layerRefs.current[2] = el;
              }}
              className="spl-face"
              aria-hidden="true"
              style={{
                left: -W * 0.45,
                top: -h * 0.22,
                width: W * 0.9,
                height: h * 0.22,
                overflow: "visible",
                transformOrigin: "50% 100%",
                opacity: 0,
              }}
            >
              <svg viewBox="0 0 400 70" className="w-full h-full" preserveAspectRatio="xMidYMax meet">
                <path d="M0,70 L0,48 Q100,32 200,46 Q300,30 400,48 L400,70 Z" fill="#F1F5F9" />
                {/* Red gift box */}
                <rect x="65" y="26" width="32" height="28" rx="3" fill="#DC2626" />
                <rect x="78" y="26" width="6" height="28" fill="#fbbf24" />
                <rect x="65" y="37" width="32" height="5" fill="#fbbf24" />
                {/* Blue AWS gift box */}
                <rect x="302" y="24" width="34" height="30" rx="3" fill="#2B5797" />
                <rect x="316" y="24" width="6" height="30" fill="#fde68a" />
                <rect x="302" y="36" width="34" height="5" fill="#fde68a" />
              </svg>
            </div>

            {/* Lower half with CTA */}
            <div className="spl-g" style={{ transform: "rotateX(" + FOLD_OPEN + "deg)" }}>
              <div
                className="spl-face"
                style={{
                  left: -W / 2,
                  top: 0,
                  width: W,
                  height: h,
                  borderRadius: "0 0 10px 10px",
                  background: "linear-gradient(180deg,#E2E8F0 0%,#F8FAFD 26%,#EBF3FC 100%)",
                  border: "1px solid rgba(43,87,151,0.35)",
                }}
              >
                <div
                  ref={copyRef}
                  style={{
                    position: "absolute",
                    inset: "18% 8% 8%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    opacity: 0,
                  }}
                >
                  {children}
                </div>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{
                  left: -W / 2,
                  top: 0,
                  width: W,
                  height: h,
                  transform: "rotateX(180deg)",
                  borderRadius: 10,
                  background: "linear-gradient(180deg,#0E1B33,#070D19)",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div
        ref={chromeRef}
        className="spl-chrome"
        style={{ ["--spl-chrome" as string]: 0 }}
      >
        <span className="spl-label" style={{ opacity: closer ? 0 : 1 }}>
          {name} · VIT Bhopal
        </span>
        <span
          className="spl-hint"
          aria-live="polite"
          style={{ opacity: (closer ? 0 : opened ? "var(--spl-chrome)" : 1) as unknown as number }}
        >
          {opened ? "Drag gently to tilt" : "Tap the red AWS seal to open"}
        </span>
        <button
          type="button"
          className="spl-pill"
          onClick={() => {
            const next = !closer;
            setCloser(next);
            live.current.viewT = next ? 1 : 0;
          }}
          aria-pressed={closer}
          disabled={!opened}
          tabIndex={opened ? 0 : -1}
          style={{
            opacity: "var(--spl-chrome)" as unknown as number,
            pointerEvents: opened ? "auto" : "none",
          }}
        >
          {closer ? "Step back" : "Look closer"}
        </button>
      </div>
    </div>
  );
}
