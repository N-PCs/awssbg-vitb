import React, { useEffect, useRef } from 'react';

interface DotParticle {
  el: HTMLSpanElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  active: boolean;
}

const POOL_SIZE = 44;
// Exact SiteFooter (HalftoneWordmarkFooter) palette: cobalt, ink, deep navy
const FOOTER_DOT_COLORS = ['#60A5FA', '#93C5FD', '#2B5797', '#F8FAFD', '#0F1A2E'];
// 5px pixel grid step for crisp pixelated dither placement
const DITHER_GRID = 5;

const snapDither = (val: number) => Math.round(val / DITHER_GRID) * DITHER_GRID;

const GtaHalftoneCursor: React.FC = () => {
  const arrowRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const poolRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reducedMotion) return undefined;

    const arrowEl = arrowRef.current;
    const svgEl = svgRef.current;
    const poolEl = poolRef.current;
    if (!arrowEl || !svgEl || !poolEl) return undefined;

    const particles: DotParticle[] = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const el = document.createElement('span');
      el.className = 'fixed top-0 left-0 pointer-events-none will-change-transform';
      el.style.opacity = '0';
      el.style.backgroundColor = FOOTER_DOT_COLORS[i % FOOTER_DOT_COLORS.length];
      poolEl.appendChild(el);
      particles.push({ el, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, active: false });
    }

    let poolIdx = 0;
    let tx = -100;
    let ty = -100;
    let x = -100;
    let y = -100;
    let visible = false;
    let interactive = false;
    let pressed = false;
    let rafId = 0;
    let lastTrailDist = 0;
    let lastPx = -100;
    let lastPy = -100;

    const spawnDitherDot = (px: number, py: number, vx: number, vy: number, size: number, maxLife: number) => {
      const p = particles[poolIdx];
      poolIdx = (poolIdx + 1) % POOL_SIZE;
      p.x = snapDither(px);
      p.y = snapDither(py);
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.active = true;
      p.el.style.width = `${size}px`;
      p.el.style.height = `${size}px`;
    };

    const wake = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      rafId = 0;
      let needsNext = false;

      const dx = tx - x;
      const dy = ty - y;
      x += dx * 0.65;
      y += dy * 0.65;

      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        needsNext = true;
      }

      if (visible) {
        arrowEl.style.opacity = '1';
        const scale = pressed ? 0.92 : 1;
        arrowEl.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      } else {
        arrowEl.style.opacity = '0';
      }

      for (let i = 0; i < POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;

        if (p.life <= 0) {
          p.active = false;
          p.el.style.opacity = '0';
        } else {
          const t = p.life / p.maxLife;
          p.el.style.opacity = `${(t * 0.9).toFixed(2)}`;
          p.el.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0)`;
          needsNext = true;
        }
      }

      if (needsNext) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        x = tx;
        y = ty;
        visible = true;
      }

      const target = e.target as HTMLElement | null;
      const nextInteractive = Boolean(target?.closest('a, button, [role="button"], input, select, textarea, label'));
      if (nextInteractive !== interactive) {
        interactive = nextInteractive;
        const path = svgEl.querySelector('path');
        if (path) {
          path.setAttribute('fill', interactive ? '#2B5797' : '#0F1A2E');
          path.setAttribute('stroke', interactive ? '#F8FAFD' : '#60A5FA');
        }
      }

      // Leave a crisp pixelated dither trail behind the arrow; denser when hovering interactive elements
      const dist = Math.hypot(tx - lastPx, ty - lastPy);
      lastTrailDist += dist;
      const threshold = interactive ? 6 : 9;
      if (lastTrailDist >= threshold) {
        lastTrailDist = 0;
        const count = interactive ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const spread = interactive ? 20 : 14;
          const pxSize = Math.random() > 0.5 ? 4 : 5;
          spawnDitherDot(
            tx + 12 + (Math.random() - 0.5) * spread,
            ty + 14 + (Math.random() - 0.5) * spread,
            (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 0.35,
            pxSize,
            interactive ? 26 : 20
          );
        }
      }
      lastPx = tx;
      lastPy = ty;
      wake();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      const count = 10;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 2.0;
        spawnDitherDot(
          e.clientX + 4,
          e.clientY + 4,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          3 + Math.random() * 2.5,
          22
        );
      }
      wake();
    };

    const onUp = () => {
      pressed = false;
      wake();
    };

    const onLeave = () => {
      visible = false;
      pressed = false;
      wake();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      poolEl.innerHTML = '';
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] hidden md:block">
      {/* Footer-themed halftone dither dot pool */}
      <div ref={poolRef} />

      {/* Rounded pointer arrow matching user reference + SiteFooter palette */}
      <div
        ref={arrowRef}
        className="fixed top-0 left-0 opacity-0 will-change-transform"
        style={{ transformOrigin: '2px 2px', marginLeft: '-2px', marginTop: '-2px' }}
      >
        <svg
          ref={svgRef}
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.2 3.1C3.1 2.5 2.1 3.4 2.4 4.6L6.8 22.8C7.1 24.1 8.8 24.4 9.6 23.3L13.4 17.7C13.9 17.0 14.7 16.5 15.6 16.4L22.4 15.5C23.7 15.3 24.2 13.7 23.0 13.0L4.2 3.1Z"
            fill="#0F1A2E"
            stroke="#60A5FA"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};

export default GtaHalftoneCursor;
