import React from 'react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ size = 'md', to = '/', showWordmark = true, className = '' }) {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
    xl: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
    xl: 'text-3xl',
  };

  const content = (
    <div className={`flex items-center gap-2.5 shrink-0 ${className}`}>
      {/* Precision Geometric Monogram Icon */}
      <div
        className={`${iconSizes[size] || iconSizes.md} rounded-xl flex items-center justify-center p-1.5 transition-transform hover:scale-105 shadow-sm`}
        style={{
          background: 'linear-gradient(135deg, #18181B 0%, #0A0A0B 100%)',
          border: '1px solid rgba(212, 175, 55, 0.35)',
          boxShadow: '0 2px 10px rgba(212, 175, 55, 0.12)',
        }}
      >
        <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="logoGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5E6BE" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#AA820A" />
            </linearGradient>
          </defs>
          <path d="M9 7.5 H23 V11 H13 V14 H20.5 V17.5 H13 V24.5 H9 Z" fill="url(#logoGold)" />
          <circle cx="21" cy="22.5" r="2.2" fill="url(#logoGold)" />
        </svg>
      </div>

      {showWordmark && (
        <span
          className={`${textSizes[size] || textSizes.md} font-bold tracking-tight select-none`}
          style={{
            fontFamily: 'Space Grotesk, sans-serif',
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
          }}
        >
          Filovra
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center group" aria-label="Filovra home">
        {content}
      </Link>
    );
  }

  return content;
}
