import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import BrandLogo from './BrandLogo';

export type IntroSplashPhase = 'loading' | 'revealing' | 'done';

export const IntroPhaseContext = createContext<IntroSplashPhase>('done');
export const useIntroPhase = () => useContext(IntroPhaseContext);

interface IntroSplashProps {
  onPhaseChange: (phase: IntroSplashPhase) => void;
}

type InternalStage = 'entering' | 'holding' | 'flying' | 'settling' | 'done';

const MIN_SHOWCASE_MS = 480;
const MAX_WAIT_MS = 950;
const FLIGHT_DURATION_MS = 560;
const HANDOFF_DURATION_MS = 120;
const INTRO_SEEN_KEY = 'awssbg_intro_seen_v1';

const IntroSplash: React.FC<IntroSplashProps> = ({ onPhaseChange }) => {
  const [alreadySeen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [stage, setStage] = useState<InternalStage>(alreadySeen ? 'done' : 'entering');
  const [flightTransform, setFlightTransform] = useState<string>('translate3d(0px, 0px, 0) scale(1)');
  const [reducedMotion, setReducedMotion] = useState(false);

  const logoBoxRef = useRef<HTMLDivElement>(null);
  const flightStartedRef = useRef(false);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (alreadySeen) {
      onPhaseChangeRef.current('done');
      setStage('done');
      return;
    }

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const isReduced = Boolean(motionQuery?.matches);
    setReducedMotion(isReduced);

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setStage('holding');
      });
    });

    const timers: number[] = [];

    const startReveal = () => {
      if (flightStartedRef.current) return;
      flightStartedRef.current = true;
      try {
        window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
      } catch {
        // ignore
      }

      if (isReduced) {
        onPhaseChangeRef.current('revealing');
        setStage('settling');
        timers.push(
          window.setTimeout(() => {
            onPhaseChangeRef.current('done');
            setStage('done');
          }, 200)
        );
        return;
      }

      const targetEl = document.querySelector<HTMLElement>('[data-brand-logo-target="true"]');
      const logoEl = logoBoxRef.current;
      let hasFlightTarget = false;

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
          hasFlightTarget = true;
        }
      }

      if (!hasFlightTarget) {
        onPhaseChangeRef.current('revealing');
        setStage('settling');
        timers.push(
          window.setTimeout(() => {
            onPhaseChangeRef.current('done');
            setStage('done');
          }, HANDOFF_DURATION_MS)
        );
        return;
      }

      setStage('flying');
      onPhaseChangeRef.current('revealing');

      timers.push(
        window.setTimeout(() => {
          onPhaseChangeRef.current('done');
          setStage('settling');
          timers.push(
            window.setTimeout(() => {
              setStage('done');
            }, HANDOFF_DURATION_MS)
          );
        }, FLIGHT_DURATION_MS)
      );
    };

    timers.push(
      window.setTimeout(startReveal, isReduced ? 150 : MIN_SHOWCASE_MS)
    );
    timers.push(
      window.setTimeout(startReveal, isReduced ? 200 : MAX_WAIT_MS)
    );

    return () => {
      window.cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [alreadySeen]);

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
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#F8FAFD] via-[#F8FAFD] to-[#D8E3F2] dark:from-[#0B1220] dark:via-[#0B1220] dark:to-[#132038]"
        style={{
          opacity: isCurtainFading ? 0 : 1,
          transition: reducedMotion
            ? 'opacity 220ms ease-out'
            : 'opacity 540ms cubic-bezier(0.4, 0, 0.2, 1) 60ms',
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(43,87,151,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(43,87,151,0.28) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative flex flex-col items-center justify-center">
        <div
          className="relative flex items-center justify-center"
          style={{
            opacity: isEntering ? 0 : 1,
            transition: 'opacity 280ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <svg
            className="absolute w-[184px] h-[184px] sm:w-[214px] sm:h-[214px] -rotate-90 pointer-events-none"
            viewBox="0 0 200 200"
            style={{
              opacity: isCurtainFading ? 0 : 1,
              transform: isCurtainFading ? 'rotate(-90deg) scale(1.08)' : 'rotate(-90deg) scale(1)',
              transition: 'opacity 180ms ease-out, transform 240ms ease-out',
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
                transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </svg>

          <div
            className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-[#2B5797] blur-3xl pointer-events-none"
            style={{
              opacity: isCurtainFading ? 0 : isHolding ? 0.16 : 0,
              transition: 'opacity 300ms ease-out',
            }}
          />

          <div
            ref={logoBoxRef}
            className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden bg-[#232F3E] border-2 border-[#2B5797]/40 shadow-[0_18px_48px_rgba(27,44,78,0.24)] will-change-transform"
            style={{
              transform: isEntering
                ? 'translate3d(0px, 0px, 0) scale(0.86)'
                : isFlying || isSettling
                ? flightTransform
                : 'translate3d(0px, 0px, 0) scale(1)',
              opacity: isSettling ? 0 : isEntering ? 0 : 1,
              transition: isFlying
                ? `transform ${FLIGHT_DURATION_MS}ms cubic-bezier(0.76, 0, 0.24, 1)`
                : isSettling
                ? `opacity ${HANDOFF_DURATION_MS}ms ease-out`
                : 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1), opacity 300ms ease-out',
            }}
          >
            <BrandLogo className="w-full h-full" />
          </div>
        </div>

        <div
          className="mt-7 flex flex-col items-center text-center"
          style={{
            opacity: isCurtainFading || isEntering ? 0 : 1,
            transform: isCurtainFading || isEntering ? 'translateY(8px)' : 'translateY(0px)',
            transition: 'opacity 250ms ease-out, transform 250ms ease-out',
          }}
        >
          <span className="text-[#1B2C4E] dark:text-[#E6EEF9] text-base sm:text-lg font-semibold tracking-[-0.01em]">
            AWS Student Builder Group
          </span>
          <span className="text-[#2B5797] dark:text-[#60A5FA] text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase mt-1">
            VIT BHOPAL
          </span>
        </div>
      </div>
    </div>
  );
};

export default IntroSplash;
