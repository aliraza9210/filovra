import React from 'react';
import useThemeStore from '../store/themeStore';

export default function AuroraBackground({ className = '' }) {
  const theme = useThemeStore((s) => s.theme);
  const isLight = theme === 'light';

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none ${className}`}
      style={{ zIndex: 0 }}
    >
      {/* Deep luxury ambient glow layer */}
      <div
        className="absolute top-[-10%] left-[15%] w-[700px] h-[550px] rounded-full animate-pulse-glow"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(212, 175, 55, 0.12) 0%, rgba(184, 134, 11, 0.04) 50%, transparent 75%)'
            : 'radial-gradient(circle, rgba(212, 175, 55, 0.09) 0%, rgba(153, 122, 21, 0.03) 50%, transparent 75%)',
          filter: 'blur(90px)',
        }}
      />

      {/* Floating secondary gold / champagne beam */}
      <div
        className="absolute top-[20%] right-[10%] w-[580px] h-[480px] rounded-full animate-float-3d"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(245, 230, 190, 0.35) 0%, rgba(212, 175, 55, 0.08) 50%, transparent 75%)'
            : 'radial-gradient(circle, rgba(212, 175, 55, 0.06) 0%, rgba(24, 24, 27, 0.4) 60%, transparent 80%)',
          filter: 'blur(80px)',
        }}
      />

      {/* Bottom subtle anchor glow */}
      <div
        className="absolute bottom-[-15%] left-[30%] w-[650px] h-[450px] rounded-full animate-float-reverse"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(212, 175, 55, 0.08) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(212, 175, 55, 0.05) 0%, transparent 70%)',
          filter: 'blur(95px)',
        }}
      />

      {/* Subtle geometric precision grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(to right, ${isLight ? '#000000' : '#D4AF37'} 1px, transparent 1px), linear-gradient(to bottom, ${isLight ? '#000000' : '#D4AF37'} 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 40%, transparent 80%)',
        }}
      />
    </div>
  );
}
