"use client";

import * as React from "react";

/**
 * SealedPopupLetter
 *
 * Adapted for AWS Student Builder Group — VIT Bhopal Merchandise Shop.
 * Preserves the full CSS 3D hinged kraft envelope, wax seal crack, opening
 * sequence, pop-up paper layers, drag parallax, and "Look closer" camera —
 * styled to match the site's Navy / Ice Blue / Amber palette and supporting
 * arbitrary form content (such as the Shop order form & QR receipt).
 */

export type SealedPopupLetterProps = {
  /** Any CSS length. Keep it definite: the scene sizes itself against it. */
  height?: number | string;
  /** Printed on the card's cover and in the corner label. */
  name?: string;
  /** Small line under the name on the cover. */
  issue?: string;
  eyebrow?: string;
  headline?: string;
  body?: string;
  /** Optional custom content rendered on the lower half of the opened card. */
  children?: React.ReactNode;
  /** Called with email when using the default built-in newsletter form. */
  onSubscribe?: (email: string) => void | Promise<void>;
  /** Called whenever open/closed state changes. */
  onOpenChange?: (opened: boolean) => void;
  className?: string;
};

export const SITE = "https://kedhar-components.pages.dev/sealed-popup-letter/";

export const ART = {
  sheet: { src: "sheet.webp", w: 1200, h: 758 },
  kraft: "kraft.webp",
  liner: "liner.webp",
  seal: { src: "seal.webp", w: 514, h: 514 },
  stars: [
    { src: "star-0.webp", w: 120, h: 116 },
    { src: "star-1.webp", w: 120, h: 119 },
    { src: "star-2.webp", w: 120, h: 119 },
    { src: "star-3.webp", w: 120, h: 120 },
    { src: "star-4.webp", w: 120, h: 121 },
  ],
  layers: [
    { src: "layer-hills.webp", w: 1400, h: 458, s: 0.04, x: 0.0, wf: 0.98, lift: 0.07 },
    { src: "layer-houses.webp", w: 1400, h: 537, s: 0.12, x: 0.0, wf: 0.95, lift: 0 },
    { src: "layer-quay.webp", w: 1500, h: 482, s: 0.22, x: 0.0, wf: 0.95, lift: 0 },
  ],
};

const STARS: [number, number, number, number, number][] = [
  [0.1, 0.12, 0.045, 0, 0.0],
  [0.22, 0.3, 0.03, 1, 1.1],
  [0.36, 0.09, 0.035, 2, 0.4],
  [0.5, 0.2, 0.05, 3, 1.8],
  [0.6, 0.06, 0.03, 4, 0.7],
  [0.68, 0.27, 0.04, 1, 2.3],
  [0.8, 0.1, 0.036, 0, 1.4],
  [0.88, 0.3, 0.028, 2, 0.2],
  [0.3, 0.17, 0.026, 3, 2.0],
  [0.44, 0.33, 0.024, 4, 0.9],
  [0.14, 0.4, 0.024, 3, 1.6],
];

// Website-matched AWS SBG palette
const WALL_HI = "#2B5797";
const WALL_LO = "#13223D";
const INK = "#1B2C4E";
const MUTED = "#475569";
const PAPER = "#F8FAFD";
const HARBOUR = "#1B2C4E";
const GOLD = "#D97706";
const ERROR = "#B91C1C";

export const END = 4.3;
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
    flap: inOut((t - 0.15) / 0.6),
    slide: inOut((t - 0.95) / 1.05),
    exit: inOut((t - 1.95) / 0.8),
    tip: inOut((t - 2.4) / 0.65),
    open: inOut((t - 2.9) / 0.62),
    pop: [0, 1, 2].map((i) =>
      Math.min(spring((t - 3.05 - i * 0.09) / 0.6), inOut((t - 2.9) / 0.62))
    ),
    stars: out3((t - 3.4) / 0.6),
    copy: out3((t - 3.5) / 0.55),
    chrome: out3((t - 3.75) / 0.5),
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
  return Math.max(240, Math.min(ch * 0.66, cw * 0.86, 560));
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

const CSS =
  ".spl-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;color:var(--spl-ink);font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;border-radius:24px}" +
  ".spl-root *{box-sizing:border-box}" +
  ".spl-root img{max-width:none;display:block;pointer-events:none;-webkit-user-drag:none}" +
  ".spl-wall{position:absolute;inset:0;background:radial-gradient(115% 95% at 45% 32%,var(--spl-wall-hi) 0%,#1B2C4E 54%,var(--spl-wall-lo) 100%)}" +
  ".spl-grain{position:absolute;inset:0;width:100%;height:100%;opacity:.12;mix-blend-mode:soft-light;pointer-events:none}" +
  ".spl-stage{position:absolute;inset:0;touch-action:pan-y;cursor:grab}" +
  ".spl-stage[data-drag='1']{cursor:grabbing}" +
  ".spl-world,.spl-g{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}" +
  ".spl-world{left:50%;top:50%}" +
  ".spl-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}" +
  ".spl-world{pointer-events:none}" +
  ".spl-g[data-live='1'] button,.spl-g[data-live='1'] input,.spl-g[data-live='1'] select,.spl-g[data-live='1'] a,.spl-g[data-live='1'] form,.spl-world .spl-seal-btn{pointer-events:auto}" +
  ".spl-fill{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
  ".spl-shade{position:absolute;inset:0;pointer-events:none}" +
  ".spl-shadow{position:absolute;background:rgba(10,18,34,.55);filter:blur(var(--spl-blur));border-radius:4px}" +
  ".spl-seal-btn{position:absolute;border:0;padding:0;margin:0;background:transparent;border-radius:50%;cursor:pointer;outline:none}" +
  ".spl-seal-btn::after{content:'';position:absolute;inset:-14%;border-radius:50%;border:1.5px solid rgba(248,250,253,.85);opacity:0;animation:spl-ping 2.4s cubic-bezier(.2,.7,.3,1) 0.9s infinite}" +
  ".spl-seal-btn:focus-visible{box-shadow:0 0 0 2px var(--spl-paper),0 0 0 4px var(--spl-gold)}" +
  "@keyframes spl-ping{0%{opacity:.9;transform:scale(.82)}70%{opacity:0;transform:scale(1.22)}100%{opacity:0;transform:scale(1.22)}}" +
  ".spl-star{position:absolute;animation:spl-twinkle 3.2s ease-in-out infinite}" +
  "@keyframes spl-twinkle{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35) saturate(1.1)}}" +
  ".spl-close{position:absolute;display:grid;place-items:center;border:0;background:rgba(255,255,255,.72);color:var(--spl-ink);cursor:pointer;border-radius:50%;padding:0}" +
  ".spl-close:hover{background:#fff}" +
  ".spl-copy{position:absolute;left:6%;right:6%;display:grid;text-align:center}" +
  ".spl-cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:calc(var(--spl-u)*1.2)}" +
  ".spl-mono{font-family:'Bebas Neue',sans-serif;font-size:calc(var(--spl-u)*9.5);line-height:1;color:#2B5797;letter-spacing:.04em}" +
  ".spl-name{font-family:'Bebas Neue',sans-serif;font-size:calc(var(--spl-u)*5.5);color:var(--spl-ink);letter-spacing:.06em}" +
  ".spl-issue{font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;font-size:max(8.5px,calc(var(--spl-u)*2));letter-spacing:.26em;text-transform:uppercase;color:var(--spl-gold)}" +
  ".spl-chrome{position:absolute;inset:0;display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto 1fr auto;align-items:center;column-gap:12px;padding:var(--spl-g);pointer-events:none;font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:rgba(248,250,253,.86)}" +
  ".spl-label{grid-row:3;grid-column:1/-1;justify-self:start;white-space:nowrap;overflow:hidden;max-width:100%;transition:opacity .5s ease}" +
  ".spl-hint{grid-row:1;grid-column:2;justify-self:center;max-width:100%;text-align:center;text-wrap:balance;transition:opacity .5s ease}" +
  ".spl-pill{grid-row:1;grid-column:3;justify-self:end;pointer-events:auto;white-space:nowrap;font:inherit;letter-spacing:inherit;text-transform:inherit;color:#F8FAFD;background:rgba(11,18,32,.35);border:1px solid rgba(216,227,242,.55);border-radius:999px;padding:7px 14px;cursor:pointer;transition:background .25s ease,color .25s ease,opacity .5s ease}" +
  ".spl-pill:hover{background:rgba(216,227,242,.22);color:#fff}" +
  "@container (max-width:560px){.spl-hint{grid-row:2;grid-column:1/-1;align-self:start;margin-top:8px}}" +
  "@media (prefers-reduced-motion:reduce){.spl-seal-btn::after,.spl-star{animation:none}.spl-hint,.spl-pill,.spl-label{transition:none}}";

type Size = { cw: number; ch: number };

export default function SealedPopupLetter({
  height = "680px",
  name = "AWS SBG Shop",
  issue = "Event Day Drop · 2026",
  eyebrow = "Event Day Exclusive",
  headline = "Reserve Your AWS Swag",
  body = "Sign in with Google and lock your merchandise order before stock sells out.",
  children,
  onOpenChange,
  className,
}: SealedPopupLetterProps) {
  const uid = React.useId().replace(/:/g, "");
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

  const [size, setSize] = React.useState<Size>({ cw: 0, ch: 0 });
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
    size: { cw: 0, ch: 0 } as Size,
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

  const W = cardWidth(size.cw || 960, size.ch || 680);
  const h = W * 0.6;
  const EW = W * 1.08;
  const EH = W * 0.7;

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
        else L.t += dt * (L.dir > 0 ? 1.25 : -1.45);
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
      const h = W * 0.6;
      const EH = W * 0.7;
      const p = pose(L.t);
      const phi = fold(p.open);
      const rad = (FOLD_OPEN * Math.PI) / 180;
      const sway = L.reduced ? 0 : 1;
      const idle = Math.sin(L.clock * 1.1) * sway;
      const oy = -Math.min(24, ch * 0.032);

      const P = W * 4.4;
      const mag = Math.max(1, Math.min(1.16, (cw - 40) / (W * 1.16), (ch * 0.86) / (W * 1.12)));
      const zoomZ = P * (1 - 1 / mag);
      const v = L.view;
      const yaw = L.yaw - v * (cw < W * 1.7 ? 0 : 10);
      const pitch = L.pitch - 4 + v * 9 + idle * 0.7 * (1 - p.exit);
      const world = worldRef.current;
      if (world) {
        world.style.transform =
          "translate3d(0," +
          (oy + v * h * 0.1).toFixed(2) +
          "px," +
          (v * zoomZ).toFixed(2) +
          "px) rotateX(" +
          pitch.toFixed(3) +
          "deg) rotateY(" +
          yaw.toFixed(3) +
          "deg)";
      }

      const envY0 = h * 0.12 + idle * 3 * (1 - p.flap);
      const envY = envY0 + p.slide * W * 0.3 + p.exit * (ch * 0.5 + W * 0.9);
      const envFade = 1 - clamp01((p.exit - 0.45) / 0.5);
      const env = envRef.current;
      if (env) {
        env.style.transform = "translate3d(0," + envY.toFixed(2) + "px,0)";
        env.style.setProperty("--spl-env-o", envFade.toFixed(3));
      }
      const flap = flapRef.current;
      if (flap) {
        flap.style.transform =
          "translate3d(0," +
          (-EH / 2).toFixed(2) +
          "px," +
          (4 - 6 * p.flap).toFixed(2) +
          "px) rotateX(" +
          (178 * p.flap).toFixed(2) +
          "deg)";
      }
      const sealLo = sealLoRef.current;
      if (sealLo) {
        sealLo.style.transform =
          "translate3d(0," +
          (p.crack * W * 0.012).toFixed(2) +
          "px,4.6px) rotate(" +
          (p.crack * 5).toFixed(2) +
          "deg)";
      }

      const cardPre = envY0 + p.slide * W * 0.3 - EH / 2 + W * 0.04 - p.slide * h * 0.97;
      const mid = -h * 0.5;
      const settled = h * 0.5 - h * Math.cos(rad) * 0.5 + h * 0.02;
      const cardY =
        cardPre + (mid - cardPre) * p.exit + (settled - mid) * (0.55 * p.tip + 0.45 * p.open);
      const cardZ = p.exit * W * 0.05;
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

      ART.layers.forEach((ly, i) => {
        const el = layerRefs.current[i];
        if (!el) return;
        const kk = p.pop[i];
        const s = ly.s * h;
        const py = s * Math.cos(rad);
        const pz = 0.6 + i * 0.3 + s * Math.sin(rad);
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

      const sh = shadowRef.current;
      if (sh) {
        sh.style.transform =
          "translate3d(" +
          (W * 0.06).toFixed(2) +
          "px," +
          (W * 0.1).toFixed(2) +
          "px," +
          (-W * 0.2).toFixed(2) +
          "px) scale3d(1,1,0.02)";
        sh.style.opacity = (0.85 * (1 - v * 0.75) * Math.max(p.exit, 0.55 * p.slide)).toFixed(3);
      }
      if (shadowCardRef.current) shadowCardRef.current.style.transform = cardT;
      if (shadowLidRef.current) shadowLidRef.current.style.transform = lidT;

      const cp = copyRef.current;
      if (cp) {
        cp.style.opacity = p.copy.toFixed(3);
        cp.style.transform = "translateY(" + ((1 - p.copy) * 8).toFixed(2) + "px)";
      }
      const cr = chromeRef.current;
      if (cr) cr.style.setProperty("--spl-chrome", p.chrome.toFixed(3));
      const root = rootRef.current;
      if (root) {
        root.style.setProperty("--spl-crease", (0.35 * p.open).toFixed(3));
        root.style.setProperty("--spl-stars", p.stars.toFixed(3));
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
    if (!opened) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") play(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened, play]);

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
  const onPointerLeave = () => {
    live.current.hx = 0;
    live.current.hy = 0;
  };
  const onDoubleClick = (e: React.MouseEvent) => {
    if (interactive(e.target)) return;
    live.current.yawT = 0;
    live.current.pitchT = 0;
  };

  const toggleCloser = () => {
    const next = !closer;
    setCloser(next);
    live.current.viewT = next ? 1 : 0;
  };

  const flapPoly = (inset: number) => {
    const tipY = EH * 0.6 - inset;
    const pts = ["0px 0px", EW.toFixed(1) + "px 0px"];
    pts.push(...tornEdge(EW - inset, inset * 0.3, EW / 2, tipY, 26, W * 0.004, 7));
    pts.push((EW / 2).toFixed(1) + "px " + tipY.toFixed(1) + "px");
    pts.push(...tornEdge(EW / 2, tipY, inset, inset * 0.3, 26, W * 0.004, 19));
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
  const sealD = W * 0.2;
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

  const sheet = (bleed: "top" | "bottom") => (
    <img
      src={SITE + ART.sheet.src}
      alt=""
      width={Math.round(W)}
      height={Math.round(h * 1.1)}
      draggable={false}
      style={{
        position: "absolute",
        left: 0,
        width: W,
        height: h * 1.1,
        maxWidth: "none",
        top: bleed === "top" ? -h * 0.1 : 0,
      }}
    />
  );

  const vars = {
    "--spl-ink": INK,
    "--spl-muted": MUTED,
    "--spl-paper": PAPER,
    "--spl-harbour": HARBOUR,
    "--spl-gold": GOLD,
    "--spl-error": ERROR,
    "--spl-wall-hi": WALL_HI,
    "--spl-wall-lo": WALL_LO,
    "--spl-u": (W / 100).toFixed(3) + "px",
    "--spl-g": "clamp(14px, 2.5cqw, 28px)",
    "--spl-blur": Math.round(W * 0.04) + "px",
  } as React.CSSProperties;

  const leafEnv = { opacity: "var(--spl-env-o)" } as unknown as React.CSSProperties;

  return (
    <div
      ref={rootRef}
      className={"spl-root" + (className ? " " + className : "")}
      style={{ height, width: "100%", ...vars }}
    >
      <style>{CSS}</style>
      <div className="spl-wall" aria-hidden="true" />
      <svg className="spl-grain" aria-hidden="true">
        <filter id={uid + "g"}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.8  0 0 0 0 0.88  0 0 0 0 1  0 0 0 0.45 0" />
        </filter>
        <rect width="100%" height="100%" filter={"url(#" + uid + "g)"} />
      </svg>

      <div
        ref={stageRef}
        className="spl-stage"
        style={{ perspective: Math.round(W * 4.4) + "px", perspectiveOrigin: "50% 42%" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onDoubleClick={onDoubleClick}
      >
        <div ref={worldRef} className="spl-world">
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

          <div ref={envRef} className="spl-g">
            <div
              className="spl-shadow"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2 + W * 0.05,
                top: -EH / 2 + W * 0.06,
                width: EW,
                height: EH,
                transform: "translateZ(" + (-W * 0.3).toFixed(1) + "px)",
              }}
            />
            <div
              className="spl-face"
              aria-hidden="true"
              style={{ ...leafEnv, left: -EW / 2, top: -EH / 2, width: EW, height: EH, transform: "translateZ(-2px)" }}
            >
              <img className="spl-fill" src={SITE + ART.liner} alt="" draggable={false} />
              <div className="spl-shade" style={{ background: "linear-gradient(180deg,rgba(27,44,78,.22),rgba(11,18,32,.55))" }} />
            </div>
            <div
              className="spl-face"
              aria-hidden="true"
              style={{
                ...leafEnv,
                left: -EW / 2,
                top: -EH / 2,
                width: EW,
                height: EH,
                transform: "translateZ(3px)",
                clipPath: pocketPoly,
              }}
            >
              <img className="spl-fill" src={SITE + ART.kraft} alt="" draggable={false} />
              <div
                className="spl-shade"
                style={{
                  background:
                    "linear-gradient(" +
                    Math.round((Math.atan2(EH, EW / 2) * 180) / Math.PI) +
                    "deg,transparent 49.6%,rgba(27,44,78,.18) 50%,rgba(248,250,253,.14) 50.6%,transparent 52%)," +
                    "linear-gradient(-" +
                    Math.round((Math.atan2(EH, EW / 2) * 180) / Math.PI) +
                    "deg,transparent 49.6%,rgba(27,44,78,.18) 50%,rgba(248,250,253,.14) 50.6%,transparent 52%)," +
                    "radial-gradient(90% 70% at 35% 25%,rgba(248,250,253,.18),transparent 70%),linear-gradient(180deg,transparent 60%,rgba(19,34,61,.24))",
                }}
              />
            </div>

            <div ref={flapRef} className="spl-g">
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ ...leafEnv, left: -EW / 2, top: 0, width: EW, height: EH * 0.62 }}
              >
                <div style={{ position: "absolute", inset: 0, clipPath: flapPoly(0), background: "linear-gradient(135deg,#f59e0b,#2B5797 48%,#60a5fa 75%,#1B2C4E)" }} />
                <div style={{ position: "absolute", inset: 0, clipPath: flapPoly(W * 0.008) }}>
                  <img className="spl-fill" src={SITE + ART.kraft} alt="" draggable={false} style={{ objectPosition: "50% 0%" }} />
                  <div className="spl-shade" style={{ background: "linear-gradient(180deg,rgba(248,250,253,.16),rgba(27,44,78,.18))" }} />
                </div>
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
                  <img
                    src={SITE + ART.seal.src}
                    alt=""
                    width={Math.round(sealD)}
                    height={Math.round(sealD)}
                    draggable={false}
                    style={{ width: sealD, height: sealD, filter: "drop-shadow(1px 2px 3px rgba(11,18,32,.5))" }}
                  />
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
                }}
              >
                <img className="spl-fill" src={SITE + ART.liner} alt="" draggable={false} />
                <div className="spl-shade" style={{ background: "linear-gradient(0deg,rgba(11,18,32,.32),transparent 60%)" }} />
              </div>
            </div>

            <div
              ref={sealLoRef}
              className="spl-g"
              style={{ left: -sealD / 2, top: sealY - sealD / 2 }}
            >
              <div className="spl-face" aria-hidden="true" style={{ ...leafEnv, left: 0, top: 0, width: sealD, height: sealD, clipPath: crack(false) }}>
                <img src={SITE + ART.seal.src} alt="" width={Math.round(sealD)} height={Math.round(sealD)} draggable={false} style={{ width: sealD, height: sealD }} />
              </div>
            </div>

            <button
              type="button"
              className="spl-seal-btn"
              aria-label="Break the seal and open the order form"
              disabled={opened}
              tabIndex={opened ? -1 : 0}
              onClick={() => play(1)}
              style={{
                left: -sealD * 0.55,
                top: sealY - sealD * 0.55,
                width: sealD * 1.1,
                height: sealD * 1.1,
                transform: "translateZ(6px)",
                pointerEvents: opened ? "none" : "auto",
              }}
            />
          </div>

          <div ref={cardRef} className="spl-g" data-live={opened ? "1" : "0"}>
            <div ref={lidRef} className="spl-g">
              <div className="spl-face" style={{ left: -W / 2, top: -h, width: W, height: h }}>
                {sheet("bottom")}
                <div className="spl-shade" style={{ background: "radial-gradient(75% 65% at 50% 90%,rgba(96,165,250,.28),transparent 70%),linear-gradient(180deg,rgba(27,44,78,0) 70%,rgba(27,44,78,var(--spl-crease)))" }} />
                {STARS.map(([x, y, s, n, d], i) => {
                  const st = ART.stars[n];
                  return (
                    <img
                      key={i}
                      className="spl-star"
                      src={SITE + st.src}
                      alt=""
                      draggable={false}
                      width={Math.round(W * s)}
                      height={Math.round(W * s)}
                      style={{
                        left: W * x,
                        top: h * y,
                        width: W * s,
                        height: W * s,
                        animationDelay: d + "s",
                        opacity: "var(--spl-stars)" as unknown as number,
                      }}
                    />
                  );
                })}
                <div
                  className="pointer-events-none absolute inset-x-[10%] top-[18%] text-center"
                  style={{ opacity: "var(--spl-stars)" as unknown as number }}
                >
                  <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#D97706] font-bold">
                    {eyebrow}
                  </p>
                  <h3
                    className="mt-1 text-[#1B2C4E] uppercase tracking-wide"
                    style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: `calc(var(--spl-u) * 5.8)` }}
                  >
                    {headline}
                  </h3>
                  <p className="text-[11px] text-[#475569] leading-snug max-w-[300px] mx-auto">
                    {body}
                  </p>
                </div>
                <button
                  type="button"
                  className="spl-close"
                  aria-label="Close the order letter"
                  tabIndex={opened ? 0 : -1}
                  disabled={!opened}
                  onClick={() => play(-1)}
                  style={{ right: W * 0.03, top: W * 0.03, width: W * 0.072, height: W * 0.072 }}
                >
                  <svg width={W * 0.034} height={W * 0.034} viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ left: -W / 2, top: -h, width: W, height: h, transform: "rotateX(180deg)" }}
              >
                {sheet("top")}
                <div className="spl-cover">
                  <span className="spl-mono">AWS</span>
                  <span className="spl-name">{name}</span>
                  <span className="spl-issue">{issue}</span>
                </div>
              </div>
            </div>

            {ART.layers.map((ly, i) => {
              const lw = W * ly.wf;
              const lh = (lw * ly.h) / ly.w;
              return (
                <div
                  key={ly.src}
                  ref={(el) => {
                    layerRefs.current[i] = el;
                  }}
                  className="spl-face"
                  aria-hidden="true"
                  style={{
                    left: -lw / 2 + ly.x * W,
                    top: -lh,
                    width: lw,
                    height: lh,
                    overflow: "visible",
                    transformOrigin: "50% 100%",
                    opacity: 0,
                  }}
                >
                  <img
                    src={SITE + ly.src}
                    alt=""
                    width={Math.round(lw)}
                    height={Math.round(lh)}
                    draggable={false}
                    style={{ width: lw, height: lh }}
                  />
                </div>
              );
            })}

            <div className="spl-g" style={{ transform: "rotateX(" + FOLD_OPEN + "deg)" }}>
              <div className="spl-face" style={{ left: -W / 2, top: 0, width: W, height: h }}>
                {sheet("top")}
                <div className="spl-shade" style={{ background: "linear-gradient(180deg,rgba(27,44,78,var(--spl-crease)),rgba(27,44,78,0) 16%)" }} />
                <div
                  ref={copyRef}
                  className="spl-copy"
                  style={{ top: h * 0.1, bottom: h * 0.04, opacity: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}
                >
                  {children}
                </div>
              </div>
              <div
                className="spl-face"
                aria-hidden="true"
                style={{ left: -W / 2, top: 0, width: W, height: h, transform: "rotateX(180deg)" }}
              >
                {sheet("bottom")}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={chromeRef}
        className="spl-chrome"
        style={{ "--spl-chrome": 0 } as React.CSSProperties}
      >
        <span className="spl-label" style={{ opacity: closer ? 0 : 1 }}>
          {name} · VIT Bhopal
        </span>
        <span
          className="spl-hint"
          aria-live="polite"
          style={{ opacity: (closer ? 0 : opened ? "var(--spl-chrome)" : 1) as unknown as number }}
        >
          {opened ? "Drag gently to tilt · Or use the form below" : "Press the wax seal to open"}
        </span>
        <button
          type="button"
          className="spl-pill"
          onClick={toggleCloser}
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
