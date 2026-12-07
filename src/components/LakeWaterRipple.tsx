import React, { useEffect, useRef, useState } from "react";
import { getImageUrl } from "../utils/assets";

interface LakeWaterRippleProps {
  isRevealed: boolean;
}

const SRC_W = 978;
const SRC_H = 562;
const WATERLINE_RATIO = 0.906;
const WATERLINE_Y = Math.round(SRC_H * WATERLINE_RATIO); // 509px
const REFLECT_SHIFT_Y = -0.108 * SRC_H; // -60.7px: aligns treeline & mosque base to waterline

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function buildWaterBuffer(
  hillsImg: HTMLImageElement,
  mosqueImg: HTMLImageElement,
  bufH: number
): HTMLCanvasElement {
  const buffer = document.createElement("canvas");
  buffer.width = SRC_W;
  buffer.height = bufH;
  const ctx = buffer.getContext("2d");
  if (!ctx) return buffer;

  // 1. Soft base lake tint right at shoreline so semi-transparent PNG edges never expose gaps
  const shoreTint = ctx.createLinearGradient(0, 0, 0, Math.min(bufH, 28));
  shoreTint.addColorStop(0, "rgba(43, 87, 151, 0.16)");
  shoreTint.addColorStop(0.55, "rgba(138, 158, 188, 0.08)");
  shoreTint.addColorStop(1, "rgba(138, 158, 188, 0)");
  ctx.fillStyle = shoreTint;
  ctx.fillRect(0, 0, SRC_W, Math.min(bufH, 28));

  // 2. Mirrored reflection (aligned at y=90.6% with -10.8% offset) feathered cleanly down the lake
  const refl = document.createElement("canvas");
  refl.width = SRC_W;
  refl.height = bufH;
  const rCtx = refl.getContext("2d");
  if (rCtx) {
    rCtx.save();
    rCtx.translate(0, REFLECT_SHIFT_Y + SRC_H);
    rCtx.scale(1, -1);
    rCtx.globalAlpha = 0.85;
    rCtx.drawImage(hillsImg, 0, 0, SRC_W, SRC_H);
    rCtx.globalAlpha = 0.8;
    rCtx.drawImage(mosqueImg, 0, 0, SRC_W, SRC_H);
    rCtx.restore();

    rCtx.globalCompositeOperation = "destination-in";
    const reflMask = rCtx.createLinearGradient(0, 0, 0, bufH);
    reflMask.addColorStop(0, "rgba(0,0,0,1)");
    reflMask.addColorStop(0.46, "rgba(0,0,0,1)");
    reflMask.addColorStop(0.98, "rgba(0,0,0,0)");
    rCtx.fillStyle = reflMask;
    rCtx.fillRect(0, 0, SRC_W, bufH);
    ctx.drawImage(refl, 0, 0);
  }

  // 3. Upper-lake water strip from hero-lake-hills (y=509..562) feathered smoothly into reflection
  const upperH = SRC_H - WATERLINE_Y;
  const upper = document.createElement("canvas");
  upper.width = SRC_W;
  upper.height = upperH;
  const uCtx = upper.getContext("2d");
  if (uCtx) {
    uCtx.drawImage(hillsImg, 0, WATERLINE_Y, SRC_W, upperH, 0, 0, SRC_W, upperH);
    uCtx.globalCompositeOperation = "destination-out";
    const upperFade = uCtx.createLinearGradient(0, upperH * 0.55, 0, upperH);
    upperFade.addColorStop(0, "rgba(0,0,0,0)");
    upperFade.addColorStop(1, "rgba(0,0,0,1)");
    uCtx.fillStyle = upperFade;
    uCtx.fillRect(0, upperH * 0.55, SRC_W, upperH * 0.45);
    ctx.drawImage(upper, 0, 0);
  }

  return buffer;
}

const LakeWaterRipple: React.FC<LakeWaterRippleProps> = ({ isRevealed }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const hillsUrl = getImageUrl("hero/hero-lake-hills.webp");
  const mosqueUrl = getImageUrl("hero/hero-taj-ul-masajid.webp");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let isInView = true;
    let bufferCanvas: HTMLCanvasElement | null = null;
    let hillsImg: HTMLImageElement | null = null;
    let mosqueImg: HTMLImageElement | null = null;
    let bufH = 150;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduceMotion = Boolean(motionQuery?.matches);

    const measureAndBuild = () => {
      if (!hillsImg || !mosqueImg || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const scale = rect.width / SRC_W;
      const nextH = Math.max(84, Math.min(280, Math.round(rect.height / scale)));
      if (!bufferCanvas || Math.abs(nextH - bufH) > 2) {
        bufH = nextH;
        canvas.width = SRC_W;
        canvas.height = bufH;
        bufferCanvas = buildWaterBuffer(hillsImg, mosqueImg, bufH);
      }
    };

    const drawStaticFrame = () => {
      if (!bufferCanvas) return;
      ctx.clearRect(0, 0, SRC_W, bufH);
      ctx.drawImage(bufferCanvas, 0, 0);
    };

    const renderFrame = (nowMs: number) => {
      if (cancelled || !bufferCanvas || !isInView || document.hidden || reduceMotion) {
        rafId = 0;
        return;
      }

      const t = nowMs * 0.001;
      ctx.clearRect(0, 0, SRC_W, bufH);

      const stripH = 2;
      for (let y = 0; y < bufH; y += stripH) {
        const depth = Math.min(1, y / 8);
        const wave1 = Math.sin(y * 0.2 - t * 2.7) * 5.2;
        const wave2 = Math.sin(y * 0.44 + t * 3.4) * 2.8;
        const wave3 = Math.cos(y * 0.095 - t * 1.35) * 2.2;
        const dx = (wave1 + wave2 + wave3) * depth;
        const h = Math.min(stripH, bufH - y);

        ctx.drawImage(bufferCanvas, 0, y, SRC_W, h, dx, y, SRC_W, h);
        if (dx > 0.2) {
          ctx.drawImage(bufferCanvas, 0, y, 2, h, 0, y, dx + 1, h);
        } else if (dx < -0.2) {
          ctx.drawImage(bufferCanvas, SRC_W - 2, y, 2, h, SRC_W + dx - 1, y, -dx + 1, h);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (cancelled || !bufferCanvas) return;
      if (reduceMotion) {
        drawStaticFrame();
        return;
      }
      if (!rafId && isInView && !document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    Promise.all([loadImage(hillsUrl), loadImage(mosqueUrl)])
      .then(([hImg, mImg]) => {
        if (cancelled) return;
        hillsImg = hImg;
        mosqueImg = mImg;
        measureAndBuild();
        drawStaticFrame();
        setCanvasReady(true);
        startLoop();
      })
      .catch(() => {
        // Fallback static CSS reflection remains visible if image decoding fails
      });

    const resizeObs =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measureAndBuild();
            if (reduceMotion) drawStaticFrame();
          })
        : null;
    resizeObs?.observe(container);

    const viewObs =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              isInView = Boolean(entry?.isIntersecting);
              if (isInView) startLoop();
              else stopLoop();
            },
            { rootMargin: "300px" }
          )
        : null;
    viewObs?.observe(container);

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches;
      if (reduceMotion) {
        stopLoop();
        drawStaticFrame();
      } else {
        startLoop();
      }
    };
    motionQuery?.addEventListener?.("change", handleMotionChange);

    return () => {
      cancelled = true;
      stopLoop();
      resizeObs?.disconnect();
      viewObs?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery?.removeEventListener?.("change", handleMotionChange);
    };
  }, [hillsUrl, mosqueUrl]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-x-0 top-[90.6%] bottom-[-2.25rem] sm:bottom-[-5.25rem] lg:bottom-[-6.5rem] z-[6] overflow-hidden pointer-events-none transition-opacity duration-700 ${
        isRevealed ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Instant static fallback shown only until canvas paints first frame */}
      {!canvasReady && (
        <div
          className="relative w-full aspect-[978/562]"
          style={{
            transform: "translateY(-10.8%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 46%, transparent 98%)",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 46%, transparent 98%)",
          }}
        >
          <img
            src={hillsUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-bottom scale-y-[-1] opacity-85"
          />
          <img
            src={mosqueUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-bottom scale-y-[-1] opacity-80"
          />
        </div>
      )}

      {/* GPU-friendly 60fps scanline water ripple canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full block transition-opacity duration-200 ${
          canvasReady ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Soft natural lake fade into #F8FAFD at bottom */}
      <div
        className="absolute inset-x-0 top-[42%] bottom-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(216,227,242,0) 0%, rgba(216,227,242,0.42) 48%, #F8FAFD 98%)",
        }}
      />
    </div>
  );
};

export default LakeWaterRipple;
