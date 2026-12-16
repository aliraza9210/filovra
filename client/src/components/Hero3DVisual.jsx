import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  Image as ImageIcon,
  Scissors,
  FileText,
  CheckCircle2,
  ArrowDown,
} from 'lucide-react';

/**
 * Hero workspace preview — a calm, realistic mock of a Filovra tool
 * (Compress Image) with a before/after comparison, size chips and
 * a gentle parallax tilt. Purely decorative.
 */
export default function Hero3DVisual() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 26, stiffness: 160, mass: 0.7 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-xl mx-auto py-8 select-none perspective-1400"
      aria-hidden="true"
    >
      {/* Soft brand backlight */}
      <div
        className="absolute inset-0 -z-10 rounded-full blur-3xl pointer-events-none"
        style={{
          background: 'radial-gradient(circle, var(--hero-glow-1) 0%, transparent 70%)',
          transform: 'scale(1.2)',
        }}
      />

      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        animate={{ y: [0, -8, 0] }}
        transition={{ y: { repeat: Infinity, duration: 7, ease: 'easeInOut' } }}
        className="relative"
      >
        {/* Main workspace card */}
        <div
          className="glass-strong rounded-3xl p-5 sm:p-6 text-left"
          style={{ transform: 'translateZ(24px)' }}
        >
          {/* Window header */}
          <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#f87171' }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#fbbf24' }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#34d399' }} />
              </div>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Filovra — Compress Image
              </span>
            </div>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-electric)', border: '1px solid var(--border-medium)' }}
            >
              <CheckCircle2 className="w-3 h-3" /> Done
            </span>
          </div>

          {/* Before / after comparison */}
          <div className="relative mt-5 rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-subtle)' }}>
            {/* "Photo" — layered gradient landscape (golden hour) */}
            <div
              className="h-44 sm:h-52 w-full"
              style={{
                background:
                  'linear-gradient(180deg, #F6E3B4 0%, #F2D492 42%, #EBC078 62%, #D9A84E 70%, #A98A4A 71%, #7A6A3A 100%)',
              }}
            />
            {/* Sun */}
            <div
              className="absolute rounded-full"
              style={{
                width: 54, height: 54, top: 22, right: 44,
                background: 'radial-gradient(circle, #FFF3C4 0%, #E8CE7A 60%, rgba(232,206,122,0) 78%)',
              }}
            />
            {/* Mountain silhouettes */}
            <div
              className="absolute left-0 right-0"
              style={{
                bottom: '29%', height: 70,
                background: 'linear-gradient(160deg, transparent 46%, #C9A227 47%, #8A6508 100%)',
                clipPath: 'polygon(0 100%, 18% 38%, 34% 78%, 52% 18%, 70% 66%, 86% 34%, 100% 80%, 100% 100%)',
                opacity: 0.85,
              }}
            />
            {/* Comparison divider */}
            <motion.div
              className="absolute top-0 bottom-0 w-[2px] bg-white/90 shadow"
              animate={{ left: ['32%', '68%', '32%'] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center w-7 h-7 rounded-full bg-white shadow-md text-[10px] font-bold"
                style={{ color: '#8A6508' }}
              >
                ⇄
              </span>
            </motion.div>
            <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-black/45 text-white">
              Original · 4.8 MB
            </span>
            <span className="absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-black/45 text-white">
              Compressed · 860 KB
            </span>
          </div>

          {/* Result row */}
          <div className="flex items-center justify-between mt-5">
            <div className="flex items-center gap-3">
              <div className="icon-tile w-9 h-9">
                <ImageIcon className="w-4 h-4" strokeWidth={1.9} />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                  vacation-photo.jpg
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Same quality, 82% smaller
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--accent-electric)' }}>
              4.8 MB <ArrowDown className="w-3.5 h-3.5" /> 860 KB
            </div>
          </div>

          {/* Progress */}
          <div className="mt-4 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'var(--btn-primary-bg)' }}
              animate={{ width: ['12%', '100%', '100%', '12%'] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', times: [0, 0.55, 0.85, 1] }}
            />
          </div>
        </div>

        {/* Floating chip — background removal */}
        <motion.div
          style={{ transform: 'translateZ(52px)' }}
          animate={{ y: [-4, 5, -4] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="glass-strong absolute -top-4 -right-2 sm:-right-8 hidden sm:flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
          >
          <div className="icon-tile w-8 h-8">
            <Scissors className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <p className="text-xs font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>Remove background</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Transparent PNG</p>
          </div>
        </motion.div>

        {/* Floating chip — PDF tools */}
        <motion.div
          style={{ transform: 'translateZ(44px)' }}
          animate={{ y: [5, -5, 5] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="glass-strong absolute -bottom-4 -left-2 sm:-left-8 hidden sm:flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
          >
          <div className="icon-tile w-8 h-8">
            <FileText className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <p className="text-xs font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>Merge PDF</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>12 files → 1 document</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
