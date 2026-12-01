import React, { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * Vector AWS Student Builder Group — VIT Bhopal emblem styled in the
 * Ice & Midnight Navy palette (#F8FAFD, #D8E3F2, #8A9EBC, #2B5797, #1B2C4E, #232F3E).
 */
const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `brandBg-${uid}`;
  const sheenGradId = `brandSheen-${uid}`;
  const chipGradId = `brandChip-${uid}`;
  const ringGradId = `brandRing-${uid}`;

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label="AWS Student Builder Group VIT Bhopal Logo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={bgGradId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#1B2C4E" />
          <stop offset="55%" stopColor="#232F3E" />
          <stop offset="100%" stopColor="#162238" />
        </radialGradient>

        <radialGradient id={sheenGradId} cx="78%" cy="72%" r="55%">
          <stop offset="0%" stopColor="#2B5797" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#2B5797" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#232F3E" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={chipGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFD" />
          <stop offset="50%" stopColor="#D8E3F2" />
          <stop offset="100%" stopColor="#8A9EBC" />
        </linearGradient>

        <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D8E3F2" />
          <stop offset="50%" stopColor="#8A9EBC" />
          <stop offset="100%" stopColor="#2B5797" />
        </linearGradient>
      </defs>

      {/* Deep Navy Medallion Base */}
      <circle cx="200" cy="200" r="200" fill={`url(#${bgGradId})`} />
      <circle cx="200" cy="200" r="200" fill={`url(#${sheenGradId})`} />

      {/* Crisp Outer Orbital Ring */}
      <circle
        cx="200"
        cy="200"
        r="176"
        fill="none"
        stroke={`url(#${ringGradId})`}
        strokeWidth="4"
        strokeOpacity="0.9"
      />

      {/* CPU / Chip Emblem (symmetric 3-pin layout matching club emblem) */}
      <g fill={`url(#${chipGradId})`}>
        {/* Hollow chip frame */}
        <path
          fillRule="evenodd"
          d="M148 90 H252 V194 H148 Z M166 108 V176 H234 V108 Z"
        />
        {/* Top pins */}
        <rect x="162" y="72" width="16" height="18" rx="1.5" />
        <rect x="192" y="72" width="16" height="18" rx="1.5" />
        <rect x="222" y="72" width="16" height="18" rx="1.5" />
        {/* Bottom pins */}
        <rect x="162" y="194" width="16" height="18" rx="1.5" />
        <rect x="192" y="194" width="16" height="18" rx="1.5" />
        <rect x="222" y="194" width="16" height="18" rx="1.5" />
        {/* Left pins */}
        <rect x="130" y="104" width="18" height="16" rx="1.5" />
        <rect x="130" y="134" width="18" height="16" rx="1.5" />
        <rect x="130" y="164" width="18" height="16" rx="1.5" />
        {/* Right pins */}
        <rect x="252" y="104" width="18" height="16" rx="1.5" />
        <rect x="252" y="134" width="18" height="16" rx="1.5" />
        <rect x="252" y="164" width="18" height="16" rx="1.5" />
      </g>

      {/* Typography */}
      <text
        x="200"
        y="246"
        textAnchor="middle"
        fill="#F8FAFD"
        fontFamily="Montserrat, system-ui, sans-serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="3"
      >
        AWS
      </text>

      <text
        x="200"
        y="278"
        textAnchor="middle"
        fill="#F8FAFD"
        fontFamily="Montserrat, system-ui, sans-serif"
        fontWeight="800"
        fontSize="25"
        letterSpacing="1.4"
      >
        STUDENT BUILDER
      </text>

      {/* GROUP Divider */}
      <line x1="98" y1="300" x2="148" y2="300" stroke="#8A9EBC" strokeWidth="2" strokeLinecap="round" />
      <text
        x="200"
        y="306"
        textAnchor="middle"
        fill="#D8E3F2"
        fontFamily="Montserrat, system-ui, sans-serif"
        fontWeight="700"
        fontSize="18"
        letterSpacing="4.5"
      >
        GROUP
      </text>
      <line x1="252" y1="300" x2="302" y2="300" stroke="#8A9EBC" strokeWidth="2" strokeLinecap="round" />

      <text
        x="200"
        y="335"
        textAnchor="middle"
        fill="#8A9EBC"
        fontFamily="Montserrat, system-ui, sans-serif"
        fontWeight="600"
        fontSize="13.5"
        letterSpacing="5"
      >
        VIT BHOPAL
      </text>
    </svg>
  );
};

export default BrandLogo;
