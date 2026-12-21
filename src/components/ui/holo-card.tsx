"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  /** The card's face: usually a photo and some type. Mark the photo data-holo-window to keep the foil off it, and give
   *  type relative z-10 to keep it above the foil. */
  children: ReactNode;
  /** Most the card tilts toward the pointer, in degrees. */
  tilt?: number;
  /** How strong the rainbow foil is, 0 (none) to 1. */
  foil?: number;
  /** Optional explicit CSS aspect-ratio for the card shell (e.g., "1600 / 900"). */
  aspectRatio?: string;
  className?: string;
};

/**
 * A collectible card with a holographic foil. It tilts toward the pointer like you're turning it in your hand; a
 * band of rainbow foil slides across its frame the opposite way (only a whisper of it reaches the picture), a thin
 * streak and a soft glare follow the light, and fine sparkle catches near it. Left alone it turns slowly on its own,
 * while it's on screen.
 */
export function HoloCard({
  children,
  tilt = 14,
  foil = 0.7,
  aspectRatio,
  className = "",
}: Props) {
  const card = useRef<HTMLDivElement>(null);
  const settings = useRef({ tilt });
  useEffect(() => {
    settings.current = { tilt };
  });

  // The picture on the face, marked data-holo-window: the foil covers the whole card except exactly that box.
  useEffect(() => {
    const el = card.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const win = el.querySelector<HTMLElement>("[data-holo-window]");
      if (!win) {
        el.style.setProperty("--ww", "0px");
        el.style.setProperty("--wh", "0px");
        return;
      }
      // Layout boxes, not the tilted ones: offsets from the card.
      let x = 0;
      let y = 0;
      for (let n: HTMLElement | null = win; n && n !== el; n = n.offsetParent as HTMLElement | null) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      el.style.setProperty("--wx", `${x}px`);
      el.style.setProperty("--wy", `${y}px`);
      el.style.setProperty("--ww", `${win.offsetWidth}px`);
      el.style.setProperty("--wh", `${win.offsetHeight}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = card.current;
    if (!el || typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // Where the light is on the card, 0 to 1 each way, and whether a pointer is on it.
    const aim = { x: 0.5, y: 0.5, on: false };
    const at = { x: 0.5, y: 0.5, lift: 0 };
    let raf = 0;
    let then = performance.now();
    let t = Math.random() * 10;
    let seen = false;
    let running = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      if (!seen) {
        running = false;
        return;
      }
      if (!reduced) t += dt;
      // Without a pointer it turns slowly in a figure of eight.
      const tx = aim.on ? aim.x : 0.5 + Math.sin(t * 0.6) * 0.32;
      const ty = aim.on ? aim.y : 0.5 + Math.sin(t * 1.2) * 0.18;
      const k = 1 - Math.exp(-dt * (aim.on ? 8 : 3));
      at.x += (tx - at.x) * k;
      at.y += (ty - at.y) * k;
      at.lift += ((aim.on ? 1 : 0) - at.lift) * (1 - Math.exp(-dt * 6));
      const deg = reduced ? 0 : settings.current.tilt;
      el.style.setProperty("--rx", `${((0.5 - at.y) * 2 * deg).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((at.x - 0.5) * 2 * deg).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(at.x * 100).toFixed(2)}%`);
      el.style.setProperty("--my", `${(at.y * 100).toFixed(2)}%`);
      // How far the light is from the middle: the foil is strongest at a steep angle.
      el.style.setProperty("--d", Math.min(1, Math.hypot(at.x - 0.5, at.y - 0.5) * 2.2).toFixed(3));
      el.style.setProperty("--lift", at.lift.toFixed(3));
      const settled =
        Math.abs(tx - at.x) + Math.abs(ty - at.y) < 0.001 &&
        Math.abs((aim.on ? 1 : 0) - at.lift) < 0.002;
      if (reduced && !aim.on && settled) running = false;
      else raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (running || !seen) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      aim.x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
      aim.y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      aim.on = true;
      wake();
    };
    const onLeave = () => {
      aim.on = false;
      wake();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Everything on the card except the picture's box.
  const outsideWindow = {
    maskImage: "linear-gradient(#000 0 0), linear-gradient(#000 0 0)",
    maskSize: "100% 100%, var(--ww, 0px) var(--wh, 0px)",
    maskPosition: "0 0, var(--wx, 0px) var(--wy, 0px)",
    maskRepeat: "no-repeat",
    maskComposite: "exclude",
    WebkitMaskComposite: "xor",
  } as const;

  return (
    <div className={`[perspective:70rem] ${className}`}>
      <div
        ref={card}
        className={`relative isolate ${
          aspectRatio ? "" : "aspect-[5/7]"
        } w-full touch-pan-y overflow-hidden rounded-[var(--radius,18px)] shadow-[0_calc(18px+var(--lift,0)*18px)_calc(36px+var(--lift,0)*26px)_-14px_rgba(27,44,78,0.38)] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))_scale(calc(1+var(--lift,0)*0.03))] will-change-transform`}
        style={{
          ["--foil" as string]: foil,
          ...(aspectRatio ? { aspectRatio } : {}),
        }}
      >
        {children}
        {/* The foil: a rainbow band that slides against the tilt, with fine diagonal lines through it, over the whole
            card except the picture. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-hard-light"
          style={{
            opacity: "min(1, calc(var(--foil) * (1 + var(--d, 0) * 0.45)))",
            backgroundImage:
              "repeating-linear-gradient(115deg, rgba(255,255,255,0) 0 2px, rgba(255,255,255,0.22) 2px 3px), linear-gradient(115deg, transparent 8%, #ff4fd0 22%, #ffcf4a 34%, #3dffa0 46%, #3dc8ff 58%, #a070ff 70%, transparent 86%)",
            backgroundSize: "100% 100%, 260% 260%",
            backgroundPosition: "0 0, calc(100% - var(--mx, 50%)) calc(100% - var(--my, 50%))",
            ...outsideWindow,
          }}
        />
        {/* Over the picture, only a whisper of the same colours, so the photo keeps its own. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            opacity: "calc(var(--foil) * (0.16 + var(--d, 0) * 0.25))",
            backgroundImage:
              "linear-gradient(115deg, transparent 8%, #ff4fd0 22%, #ffcf4a 34%, #3dffa0 46%, #3dc8ff 58%, #a070ff 70%, transparent 86%)",
            backgroundSize: "260% 260%",
            backgroundPosition: "calc(100% - var(--mx, 50%)) calc(100% - var(--my, 50%))",
          }}
        />
        {/* Sparkle: a fine grain of points that only catch near the light. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            opacity: "calc(var(--foil) * 0.7)",
            backgroundImage:
              "radial-gradient(circle at 30% 30%, #fff 0.6px, transparent 1.2px), radial-gradient(circle at 70% 60%, #fff 0.5px, transparent 1.1px)",
            backgroundSize: "7px 7px, 11px 11px",
            ...outsideWindow,
          }}
        />
        {/* A thin specular streak across the card that follows the light, and a soft glare where it hits. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            background:
              "linear-gradient(115deg, transparent calc(var(--mx, 50%) - 14%), rgba(255,255,255,0.55) var(--mx, 50%), transparent calc(var(--mx, 50%) + 14%))",
            opacity: "calc(0.35 + var(--lift, 0) * 0.4)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            background:
              "radial-gradient(55% 45% at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.55), rgba(255,255,255,0) 70%)",
          }}
        />
        {/* A thin bright edge, like a laminated card. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.45)]"
        />
      </div>
    </div>
  );
}

export default HoloCard;
