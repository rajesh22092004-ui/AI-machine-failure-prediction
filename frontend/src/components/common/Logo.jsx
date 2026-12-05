import React from 'react';

const Logo = ({ size = 32, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient
          id="pw-grad"
          x1="4"
          y1="4"
          x2="60"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient
          id="pw-pulse"
          x1="12"
          y1="32"
          x2="52"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#a5f3fc" />
        </linearGradient>
      </defs>

      {/* Rounded squircle container */}
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#pw-grad)" />
      <rect
        x="5"
        y="5"
        width="54"
        height="54"
        rx="15"
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="1.5"
      />

      {/* Web Globe grid lines */}
      <circle
        cx="32"
        cy="32"
        r="18"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
      <ellipse
        cx="32"
        cy="32"
        rx="8.5"
        ry="18"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
      <line
        x1="14"
        y1="32"
        x2="50"
        y2="32"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.2"
      />

      {/* AI Pulse waveform */}
      <path
        d="M 12 33 L 22 33 L 26 21 L 32 43 L 38 27 L 42 33 L 52 33"
        stroke="url(#pw-pulse)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Prediction node dots */}
      <circle cx="26" cy="21" r="2.2" fill="#ffffff" />
      <circle cx="32" cy="43" r="2.2" fill="#38bdf8" />
      <circle cx="38" cy="27" r="2.2" fill="#ffffff" />
    </svg>
  );
};

export default Logo;