import { Outlet, Link } from 'react-router-dom';
import { ShieldCheck, Zap, ArrowLeft, Scissors, Maximize2, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

const HIGHLIGHTS = [
  {
    icon: Maximize2,
    title: 'Compress without losing quality',
    desc: 'Smart encoding for JPG, PNG, WebP and AVIF.',
    tag: '−82% size',
  },
  {
    icon: Scissors,
    title: 'Remove backgrounds in one click',
    desc: 'Clean transparent PNGs, processed on your device.',
    tag: 'Transparent PNG',
  },
  {
    icon: FileText,
    title: 'Every PDF job covered',
    desc: 'Merge, split, protect, convert and extract text with OCR.',
    tag: 'Private',
  },
];

export default function AuthLayout() {
  return (
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row transition-colors duration-300"
      style={{ background: 'var(--bg-primary)' }}
    >
      {/* ─── LEFT PANE: Brand panel ─── */}
      <div
        className="lg:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden text-white"
        style={{
          background: 'linear-gradient(155deg, #23232C 0%, #141419 55%, #0B0B0F 100%)',
        }}
      >
        {/* Subtle grid + glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 90% 70% at 30% 20%, black 20%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 30% 20%, black 20%, transparent 80%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute -top-32 -right-32 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.20) 0%, transparent 70%)', filter: 'blur(40px)' }}
          aria-hidden="true"
        />

        {/* Brand */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 group" aria-label="Filovra home">
            <span
              className="flex items-center justify-center w-10 h-10 rounded-xl transition-transform duration-300 group-hover:scale-105"
              style={{ background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.35)' }}
            >
              <img src="/logo.svg" alt="" className="w-7 h-7" />
            </span>
            <span className="text-xl font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Filovra
            </span>
          </Link>
        </div>

        {/* Pitch */}
        <div className="my-10 lg:my-14 relative z-10">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mb-3" style={{ color: '#ffffff' }}>
            Your files, handled properly.
          </h2>
          <p className="text-sm sm:text-base leading-relaxed max-w-md mb-8" style={{ color: 'rgba(255,255,255,0.85)' }}>
            113 free tools for images and PDFs. Fast, private, and nothing to install.
          </p>

          <div className="space-y-3 max-w-md">
            {HIGHLIGHTS.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="p-3.5 rounded-xl flex items-center justify-between"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(255,255,255,0.18)', color: '#ffffff' }}
                  >
                    <item.icon className="w-4.5 h-4.5" strokeWidth={1.9} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold" style={{ color: '#ffffff' }}>{item.title}</h4>
                    <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.75)' }}>{item.desc}</p>
                  </div>
                </div>
                <span
                  className="text-[11px] font-bold font-mono px-2 py-0.5 rounded shrink-0"
                  style={{ background: 'rgba(255,255,255,0.18)', color: '#ffffff' }}
                >
                  {item.tag}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="relative z-10 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.25)' }}>
          <p className="text-xs flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.85)' }}>
            <ShieldCheck className="w-3.5 h-3.5" />
            Files are deleted automatically after 60 minutes. Nothing is kept or shared.
          </p>
        </div>
      </div>

      {/* ─── RIGHT PANE: Authentication form ─── */}
      <div className="lg:w-1/2 p-6 sm:p-12 lg:p-16 flex flex-col justify-between items-center relative">
        <div className="w-full max-w-md flex items-center justify-between pb-8">
          <Link to="/" className="btn-ghost text-xs flex items-center gap-1.5 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
          </Link>
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md my-auto"
        >
          <Outlet />
        </motion.div>

        <div className="w-full max-w-md pt-8 text-center text-xs flex items-center justify-center gap-2" style={{ color: 'var(--text-muted)' }}>
          <Zap className="w-3.5 h-3.5" style={{ color: 'var(--accent-electric)' }} />
          <span>© {new Date().getFullYear()} Filovra. All rights reserved.</span>
        </div>
      </div>
    </div>
  );
}
