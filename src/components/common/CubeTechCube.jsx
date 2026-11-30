import React from 'react';

export default function CubeTechCube({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path d="M20 5L33 12.5L20 20L7 12.5L20 5Z" fill="#38BDF8" />
      <path d="M7 12.5L20 20V35L7 27.5V12.5Z" fill="#0284C7" />
      <path d="M33 12.5L20 20V35L33 27.5V12.5Z" fill="#0369A1" />
      <path
        d="M7 12.5L20 20M20 20L33 12.5M20 20V35"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}