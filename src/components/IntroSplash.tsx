import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import BrandLogo from './BrandLogo';

export type IntroSplashPhase = 'loading' | 'revealing' | 'done';

export const IntroPhaseContext = createContext<IntroSplashPhase>('done');
export const useIntroPhase = () => useContext(IntroPhaseContext);

interface IntroSplashProps {
  onPhaseChange: (phase: IntroSplashPhase) => void;
}

type InternalStage = 'entering' | 'holding' | 'flying' | 'settling' | 'done';

const MIN_SHOWCASE_MS = 450;
const MAX_WAIT_MS = 950;
const FLIGHT_DURATION_MS = 600;
const HANDOFF_DURATION_MS = 120;

const IntroSplash: React.FC<IntroSplashProps> = ({ onPhaseChange }) => {
  const [stage, setStage] = useState<InternalStage>('entering');
  const [flightTransform, setFlightTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [reducedMotion, setReducedMotion] = useState(false);

  const logoBoxRef = useRef<HTMLDivElement>(null);
  const flightStartedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const isReduced = Boolean(motionQuery?.matches);
    setReducedMotion(isReduced);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setStage('holding');
      });
    });

    let minElapsed = false;
    // Do not block splash reveal on heavy below-the-fold images/videos (`window.load`);
    // reveal as soon as DOM is interactive/complete and showcase minimum elapses.
    let docReady = document.readyState !== 'loading';
    const timers: number[] = [];

    const startReveal = () => {
      if (flightStartedRef.current) return;
      flightStartedRef.current = true;
      document.body.style.overflow = prevOverflow;

      if (isReduced) {
        onPhaseChange('revealing');
        setStage('settling');
        timers.push(
          window.setTimeout(() => {
            onPhaseChange('done');
            setStage('done');
          }, 320)
        );
        return;
      }

      const targetEl = document.querySelector<HTMLElement>('[data-brand-logo-target="true"]');
      const logoEl = logoBoxRef.current;

      if (targetEl && logoEl) {
        const targetRect = targetEl.getBoundingClientRect();
        const logoRect = logoEl.getBoundingClientRect();

        if (targetRect.width > 0 && logoRect.width > 0) {
          const dx =
            targetRect.left + targetRect.width / 2 - (logoRect.left + logoRect.width / 2);
          const dy =
            targetRect.top + targetRect.height / 2 - (logoRect.top + logoRect.height / 2);
          const scale = targetRect.width / logoRect.width;

          setFlightTransform(
            `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
          );
        }
      }

      setStage('flying');
      onPhaseChange('revealing');

      timers.push(
        window.setTimeout(() => {
          onPhaseChange('done');
          setStage('settling');
          timers.push(
            window.setTimeout(() => {
              setStage('done');
            }, HANDOFF_DURATION_MS)
          );
        }, FLIGHT_DURATION_MS)
      );
    };

    const tryStart = () => {
      if (minElapsed && docReady) {
        startReveal();
      }
    };

    timers.push(
      window.setTimeout(() => {
        minElapsed = true;
        tryStart();
      }, isReduced ? 350 : MIN_SHOWCASE_MS)
    );

    timers.push(
      window.setTimeout(() => {
        minElapsed = true;
        docReady = true;
        startReveal();
      }, isReduced ? 500 : MAX_WAIT_MS)
    );

    const handleDomReady = () => {
      docReady = true;
      tryStart();
    };

    if (!docReady) {
      document.addEventListener('DOMContentLoaded', handleDomReady, { once: true });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('DOMContentLoaded', handleDomReady);
      timers.forEach((t) => window.clearTimeout(t));
      document.body.style.overflow = prevOverflow;
    };
  }, [onPhaseChange]);

  if (stage === 'done') return null;

  const isEntering = stage === 'entering';
  const isHolding = stage === 'holding';
  const isFlying = stage === 'flying';
  const isSettling = stage === 'settling';
  const isCurtainFading = isFlying || isSettling;

  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center select-none ${
        isCurtainFading ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Backdrop Curtain */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#F8FAFD] via-[#F8FAFD] to-[#D8E3F2]"
        style={{
          opacity: isCurtainFading ? 0 : 1,
          transition: reducedMotion
            ? 'opacity 300ms ease-out'
            : 'opacity 760ms cubic-bezier(0.4, 0, 0.2, 1) 100ms',
        }}
      >
        {/* Blueprint grid matching website */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(43,87,151,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(43,87,151,0.28) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Ambient center radial aura */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: isCurtainFading ? 0 : 1,
            background:
              'radial-gradient(circle at 50% 48%, rgba(43, 87, 151, 0.14) 0%, rgba(138, 158, 188, 0.1) 28%, rgba(248, 250, 253, 0) 62%)',
          }}
        />
      </div>

      {/* Centered Stage */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Soft glowing halo & orbital ring (fades cleanly before flight) */}
        <div
          className="relative flex items-center justify-center"
          style={{
            opacity: isEntering ? 0 : 1,
            transition: 'opacity 420ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Animated circular progress ring */}
          <svg
            className="absolute w-[204px] h-[204px] sm:w-[224px] sm:h-[224px] -rotate-90 pointer-events-none"
            viewBox="0 0 200 200"
            style={{
              opacity: isCurtainFading ? 0 : 1,
              transform: isCurtainFading ? 'rotate(-90deg) scale(1.08)' : 'rotate(-90deg) scale(1)',
              transition: 'opacity 220ms ease-out, transform 300ms ease-out',
            }}
          >
            <defs>
              <linearGradient id="splashRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2B5797" />
                <stop offset="50%" stopColor="#8A9EBC" />
                <stop offset="100%" stopColor="#1B2C4E" />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r={ringRadius}
              fill="none"
              stroke="rgba(138, 158, 188, 0.35)"
              strokeWidth="1.25"
            />
            <circle
              cx="100"
              cy="100"
              r={ringRadius}
              fill="none"
              stroke="url(#splashRingGrad)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={isEntering ? ringCircumference : 0}
              style={{
                transition: 'stroke-dashoffset 980ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </svg>

          {/* Ambient blur glow behind logo */}
          <div
            className="absolute w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-[#2B5797] blur-3xl pointer-events-none"
            style={{
              opacity: isCurtainFading ? 0 : isHolding ? 0.16 : 0,
              transition: 'opacity 400ms ease-out',
            }}
          />

          {/* The Flying Logo Medallion — lands pixel-perfectly on navbar left target */}
          <div
            ref={logoBoxRef}
            className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full overflow-hidden bg-[#232F3E] border-2 border-[#2B5797]/40 shadow-[0_18px_48px_rgba(27,44,78,0.24)] will-change-transform"
            style={{
              transform: isEntering
                ? 'translate3d(0px, 0px, 0) scale(0.84)'
                : isFlying || isSettling
                ? flightTransform
                : 'translate3d(0px, 0px, 0) scale(1)',
              opacity: isSettling ? 0 : isEntering ? 0 : 1,
              transition: isFlying
                ? `transform ${FLIGHT_DURATION_MS}ms cubic-bezier(0.76, 0, 0.24, 1), box-shadow 500ms ease-out`
                : isSettling
                ? `opacity ${HANDOFF_DURATION_MS}ms ease-out`
                : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease-out',
            }}
          >
            <BrandLogo className="w-full h-full" />
          </div>
        </div>

        {/* Minimalist Club Caption & Hairline Loader below Logo */}
        <div
          className="mt-8 flex flex-col items-center text-center"
          style={{
            opacity: isCurtainFading || isEntering ? 0 : 1,
            transform: isCurtainFading
              ? 'translateY(8px)'
              : isEntering
              ? 'translateY(10px)'
              : 'translateY(0px)',
            transition: isCurtainFading
              ? 'opacity 200ms ease-out, transform 240ms ease-out'
              : 'opacity 450ms ease-out 140ms, transform 450ms cubic-bezier(0.16, 1, 0.3, 1) 140ms',
          }}
        >
          <span
            className="text-[#1B2C4E] text-base sm:text-lg font-semibold tracking-[-0.01em]"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            AWS Student Builder Group
          </span>
          <span
            className="text-[#2B5797] text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase mt-1"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            VIT BHOPAL
          </span>

          {/* Hairline progress track */}
          <div className="mt-4 w-32 h-[2px] rounded-full bg-[#D8E3F2] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2B5797] via-[#8A9EBC] to-[#1B2C4E]"
              style={{
                width: isEntering ? '0%' : '100%',
                transition: 'width 950ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntroSplash;
