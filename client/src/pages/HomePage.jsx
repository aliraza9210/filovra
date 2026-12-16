import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight, Zap, ShieldCheck, Globe, Upload, Cpu, Download,
  ChevronDown, Lock, Wrench, Sparkles, Image as ImageIcon,
  Layers, Wand2, Repeat, ScanText, Eraser,
} from 'lucide-react';
import ToolCard from '../components/ToolCard';
import SearchBar from '../components/SearchBar';
import Hero3DVisual from '../components/Hero3DVisual';
import CategoryTabs from '../components/CategoryTabs';
import Reveal from '../components/Reveal';
import CountUp from '../components/CountUp';
import { TOOLS, POPULAR_TOOLS, TOOLS_BY_CATEGORY, CATEGORIES, searchTools } from '../data/toolsRegistry';

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] },
  }),
};

/** Sets --mx/--my CSS vars for cursor-spotlight surfaces. */
function spotlightHandlers() {
  return {
    onMouseMove: (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
      e.currentTarget.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
    },
  };
}

function Section({ children, className = '', id, style }) {
  return (
    <section id={id} style={style} className={`py-20 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto ${className}`}>
      {children}
    </section>
  );
}

function SectionHeader({ eyebrow, title, subtitle }) {
  return (
    <Reveal className="text-center mb-14">
      {eyebrow && <span className="eyebrow mb-4">{eyebrow}</span>}
      <h2 className="section-heading mb-4">{title}</h2>
      {subtitle && (
        <p className="text-base max-w-2xl mx-auto" style={{ color: 'var(--text-muted)' }}>
          {subtitle}
        </p>
      )}
    </Reveal>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function HeroSection() {
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.length > 1 ? searchTools(query).slice(0, 6) : []), [query]);
  const heroRef = useRef(null);

  // Subtle scroll parallax on the aurora backdrop
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const backdropY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const backdropOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.35]);

  const POPULAR_CHIPS = POPULAR_TOOLS.slice(0, 5);

  const STATS = [
    { value: TOOLS.length, suffix: '', label: 'free tools' },
    { value: CATEGORIES.length, suffix: '', label: 'categories' },
    { value: 60, suffix: ' min', label: 'auto-delete' },
    { value: 35, suffix: ' MB', label: 'max file size' },
  ];

  return (
    <div ref={heroRef} className="relative flex items-center pt-36 sm:pt-40 pb-20 overflow-hidden">
      <motion.div
        className="aurora-backdrop"
        style={{ y: backdropY, opacity: backdropOpacity }}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-5xl mx-auto px-4 sm:px-6 text-center z-10">
        <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0} className="mb-7">
          <span className="eyebrow">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent-electric)' }} />
            {TOOLS.length} free tools · No sign-up needed
          </span>
        </motion.div>

        <motion.h1
          className="hero-heading mb-7"
          variants={fadeUp} initial="hidden" animate="visible" custom={1}
        >
          Every image. Every document.
          <br className="hidden sm:inline" />{' '}
          <span className="text-gradient-animated">One workspace.</span>
        </motion.h1>

        <motion.p
          className="text-lg sm:text-xl mb-10 max-w-2xl mx-auto leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
          variants={fadeUp} initial="hidden" animate="visible" custom={2}
        >
          Compress, convert, edit and organise your files right in the browser.
          No installs, no watermarks, and your files are deleted automatically after an hour.
        </motion.p>

        <motion.div
          className="flex flex-wrap gap-3.5 justify-center mb-10"
          variants={fadeUp} initial="hidden" animate="visible" custom={3}
        >
          <Link to="/tools" className="btn-primary px-8 py-3.5 text-base rounded-full">
            Browse all tools <ArrowRight className="w-4 h-4" />
          </Link>
          <a href="#how-it-works" className="btn-secondary px-8 py-3.5 text-base rounded-full">
            How it works
          </a>
        </motion.div>

        {/* Search */}
        <motion.div
          className="relative max-w-xl mx-auto mb-5"
          variants={fadeUp} initial="hidden" animate="visible" custom={3.5}
        >
          <SearchBar
            value={query}
            onChange={setQuery}
            onClear={() => setQuery('')}
            placeholder="Search tools — try “compress image” or “merge pdf”"
          />

          {results.length > 0 && (
            <div
              className="glass-strong absolute top-full left-0 right-0 mt-2 rounded-2xl overflow-hidden z-50 text-left"
            >
              {results.map((tool) => (
                <Link
                  key={tool.id}
                  to={tool.route}
                  onClick={() => setQuery('')}
                  className="flex items-center gap-3 px-4 py-3 text-sm transition-colors"
                  style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-subtle)' }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'var(--bg-card-hover)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <span
                    className="text-xs px-2 py-0.5 rounded font-mono font-semibold"
                    style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}
                  >
                    {tool.category}
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{tool.name}</span>
                </Link>
              ))}
            </div>
          )}
        </motion.div>

        {/* Popular chips */}
        <motion.div
          className="flex flex-wrap gap-2 justify-center mb-12"
          variants={fadeUp} initial="hidden" animate="visible" custom={4}
        >
          <span className="text-xs self-center font-semibold" style={{ color: 'var(--text-muted)' }}>Popular:</span>
          {POPULAR_CHIPS.map((tool) => (
            <Link key={tool.id} to={tool.route} className="chip">
              {tool.name}
            </Link>
          ))}
        </motion.div>

        {/* Product visual */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={4.5}
          className="max-w-xl mx-auto"
        >
          <Hero3DVisual />
        </motion.div>

        {/* Stats */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={5}
          className="glass-strong mt-12 mx-auto max-w-2xl rounded-3xl px-6 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6"
        >
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="stat-num text-3xl sm:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>
                <CountUp end={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-xs font-medium mt-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>

        {/* Trust row */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={5.5}
          className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          <span className="inline-flex items-center gap-2">
            <Wrench className="w-4 h-4" style={{ color: 'var(--accent-electric)' }} /> {TOOLS.length} tools, all free
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent-electric)' }} /> Files deleted in 60 minutes
          </span>
          <span className="inline-flex items-center gap-2">
            <Zap className="w-4 h-4" style={{ color: 'var(--accent-electric)' }} /> No watermarks, no sign-up
          </span>
        </motion.div>
      </div>
    </div>
  );
}

// ─── Bento: featured categories ───────────────────────────────────────────────
const BENTO_TILES = [
  {
    category: 'AI & Smart Tools',
    title: 'AI & Smart Tools',
    desc: 'On-device AI for background removal, upscaling, OCR and document intelligence — your files stay private.',
    bullets: ['Runs in your browser', 'No uploads for on-device AI', 'Transparent PNG export'],
    icon: Sparkles,
    to: '/ai-tools',
    span: 'bento-span-2 bento-span-2-rows',
    featured: true,
  },
  {
    category: 'Image Editing',
    title: 'Image Editing',
    desc: 'Crop, resize, rotate, watermark and fine-tune any image in seconds.',
    icon: ImageIcon,
    to: '/image-tools',
    span: 'bento-span-2',
  },
  {
    category: 'Background & Transparency',
    title: 'Backgrounds',
    desc: 'Remove or replace backgrounds with clean edges.',
    icon: Eraser,
    to: '/image-tools',
    span: '',
  },
  {
    category: 'Format Conversion',
    title: 'Convert',
    desc: 'JPG, PNG, WebP, AVIF and more — batch-ready.',
    icon: Repeat,
    to: '/image-tools',
    span: '',
  },
  {
    category: 'Organize PDF',
    title: 'Organise PDF',
    desc: 'Merge, split, reorder and compress documents without the bloat.',
    icon: Layers,
    to: '/pdf-tools',
    span: 'bento-span-2',
  },
  {
    category: 'Photo Effects',
    title: 'Photo Effects',
    desc: 'Filters, blur, sharpen and creative looks.',
    icon: Wand2,
    to: '/image-tools',
    span: '',
  },
  {
    category: 'PDF Intelligence',
    title: 'PDF Intelligence',
    desc: 'Extract text, summarise and ask questions of any PDF.',
    icon: ScanText,
    to: '/pdf-tools',
    span: '',
  },
];

function BentoSection() {
  return (
    <Section id="featured-categories" style={{ paddingTop: '1rem' }}>
      <SectionHeader
        eyebrow="Featured"
        title="Start with what people use most"
        subtitle="The most-loved corners of the toolkit, one tap away."
      />
      <div className="bento-grid">
        {BENTO_TILES.map((tile, i) => {
          const tools = (TOOLS_BY_CATEGORY[tile.category] || []).slice(0, tile.featured ? 5 : 3);
          const count = (TOOLS_BY_CATEGORY[tile.category] || []).length;
          return (
            <Reveal key={tile.category} delay={i * 70} className={tile.span}>
              <div
                className="bento-tile glass-strong h-full"
                {...spotlightHandlers()}
              >
                <div className="relative z-[2] flex flex-col h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`icon-tile-gradient ${tile.featured ? 'w-14 h-14' : 'w-11 h-11'}`}>
                      <tile.icon className={tile.featured ? 'w-7 h-7' : 'w-5 h-5'} strokeWidth={1.9} />
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full font-mono"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent-electric)', border: '1px solid var(--border-medium)' }}
                    >
                      {count} tools
                    </span>
                  </div>
                  <h3
                    className={`${tile.featured ? 'text-2xl' : 'text-lg'} font-bold mb-2`}
                    style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
                  >
                    {tile.title}
                  </h3>
                  <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--text-muted)' }}>
                    {tile.desc}
                  </p>
                  {tile.bullets && (
                    <ul className="space-y-2.5 mb-6">
                      {tile.bullets.map((b) => (
                        <li key={b} className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                          <span
                            className="flex items-center justify-center w-5 h-5 rounded-full shrink-0"
                            style={{ background: 'var(--accent-soft)', border: '1px solid var(--border-medium)' }}
                          >
                            <ShieldCheck className="w-3 h-3" style={{ color: 'var(--accent-electric)' }} />
                          </span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {tools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.route}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5"
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-medium)';
                          e.currentTarget.style.color = 'var(--accent-electric)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-subtle)';
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }}
                      >
                        {tool.name}
                      </Link>
                    ))}
                    <Link
                      to={tile.to}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-full transition-all duration-200 hover:-translate-y-0.5"
                      style={{ color: 'var(--accent-electric)' }}
                    >
                      View all <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

// ─── Tools showcase ───────────────────────────────────────────────────────────
function FeatureToolsSection() {
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = ['Image Editing', 'Convert Image', 'Organize PDF', 'PDF Intelligence'];
  const counts = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[cat] = (TOOLS_BY_CATEGORY[cat] || []).length;
    });
    return map;
  }, []);

  const filteredTools = useMemo(() => {
    if (activeCategory === 'All') {
      return POPULAR_TOOLS.slice(0, 8);
    }
    return (TOOLS_BY_CATEGORY[activeCategory] || []).slice(0, 8);
  }, [activeCategory]);

  return (
    <Section id="tools-showcase" style={{ paddingTop: '2rem' }}>
      <SectionHeader
        eyebrow="The toolkit"
        title="Tools that do what they say"
        subtitle="Every tool is tested with real files before it ships. Pick one and start — most finish in a few seconds."
      />

      <div className="flex justify-center mb-10">
        <CategoryTabs
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
          counts={counts}
        />
      </div>

      <div className="grid-tools" key={activeCategory}>
        {filteredTools.map((tool, i) => (
          <motion.div
            key={tool.id}
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            custom={i % 4}
          >
            <ToolCard tool={tool} />
          </motion.div>
        ))}
      </div>

      <div className="text-center mt-12">
        <Link to="/tools" className="btn-secondary px-6 py-3 text-sm rounded-full">
          Browse all {TOOLS.length} tools <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </Section>
  );
}

// ─── How it works ─────────────────────────────────────────────────────────────
function HowItWorks() {
  const steps = [
    {
      icon: Upload,
      title: 'Add your file',
      desc: 'Drag and drop an image or PDF, or pick one from your device. Files up to 35 MB per conversion.',
    },
    {
      icon: Cpu,
      title: 'We process it',
      desc: 'Sharp, pdf-lib and on-device AI do the heavy lifting — compression, conversion, OCR and more, in seconds.',
    },
    {
      icon: Download,
      title: 'Download the result',
      desc: 'Save your finished file right away. Uploads are wiped from the server automatically after 60 minutes.',
    },
  ];

  return (
    <section
      id="how-it-works"
      className="py-24 relative overflow-hidden"
      style={{
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div className="aurora-backdrop" aria-hidden="true" style={{ opacity: 0.5 }} />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          eyebrow="How it works"
          title="Three steps, done"
          subtitle="No software to install and nothing to configure. Add a file, pick your options, download."
        />

        <div className="relative grid md:grid-cols-3 gap-6">
          {/* Connecting line (desktop) */}
          <div
            className="hidden md:block absolute top-16 left-[18%] right-[18%] h-px pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, var(--border-medium), transparent)' }}
            aria-hidden="true"
          />
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 110}>
              <div className="glass-strong rounded-3xl p-8 text-center group h-full transition-transform duration-300 hover:-translate-y-1.5">
                <div className="relative w-16 h-16 mx-auto mb-6">
                  <div className="icon-tile-gradient w-16 h-16 rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <step.icon className="w-7 h-7" strokeWidth={1.8} />
                  </div>
                  <span
                    className="absolute -top-2 -right-2 text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center text-white shadow-md"
                    style={{ background: 'var(--btn-primary-bg)' }}
                  >
                    {i + 1}
                  </span>
                </div>
                <h3 className="text-lg font-semibold mb-2.5" style={{ color: 'var(--text-primary)' }}>
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {step.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Why Filovra ────────────────────────────────────────────────────────────────
function WhyFilovra() {
  const features = [
    {
      icon: Lock,
      title: 'Private by design',
      desc: 'Files are processed in isolated storage and deleted automatically after 60 minutes. We never sell or train on your files.',
    },
    {
      icon: Zap,
      title: 'Fast, even for big files',
      desc: 'Multi-threaded image and PDF engines keep conversions quick — most tools finish before you can blink.',
    },
    {
      icon: Globe,
      title: 'Works anywhere',
      desc: 'Everything runs in your browser on phone, tablet or desktop. No downloads, no plugins, no accounts required.',
    },
    {
      icon: ShieldCheck,
      title: 'Tested, not faked',
      desc: 'Each tool is verified with real files. If something cannot be done properly yet, it stays clearly marked “Soon”.',
    },
  ];

  return (
    <Section id="why-filovra">
      <SectionHeader
        eyebrow="Why Filovra"
        title="Built to be trusted with your files"
        subtitle="A toolkit should be simple, honest and respectful of your privacy. That is the whole design brief."
      />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((f, i) => (
          <Reveal key={f.title} delay={i * 90}>
            <div className="card-depth p-6 h-full" {...spotlightHandlers()}>
              <div className="relative z-[2]">
                <div className="icon-tile-gradient w-11 h-11 mb-4">
                  <f.icon className="w-5 h-5" strokeWidth={1.9} />
                </div>
                <h3 className="font-semibold text-base mb-2" style={{ color: 'var(--text-primary)' }}>
                  {f.title}
                </h3>
                <p className="text-[0.83rem] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {f.desc}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const FAQS = [
  { q: 'Are my files secure and private?', a: 'Yes. Uploads are stored in isolated temporary storage, checked by file signature, and automatically deleted after 60 minutes. Your files are never shared, sold, or used to train models.' },
  { q: 'Do I need an account to use Filovra?', a: 'No. Every tool works without registration. An account simply gives you a history of your recent files and higher batch limits.' },
  { q: 'What is the maximum file size?', a: 'You can process files up to 35 MB each, with batch uploads up to 100 MB in total.' },
  { q: 'How does background removal work?', a: 'It runs an on-device AI model in your browser that separates the subject from the background and exports a transparent PNG — your image never leaves your device for this tool.' },
  { q: 'Is there a light theme?', a: 'Yes. Use the sun/moon toggle in the top bar to switch between the light and dark themes; your choice is remembered.' },
];

function FAQ() {
  const [open, setOpen] = useState(null);
  return (
    <Section id="faq">
      <SectionHeader eyebrow="FAQ" title="Frequently asked questions" />
      <Reveal className="max-w-2xl mx-auto space-y-3">
        {FAQS.map((faq, i) => (
          <div key={i} className="card-depth overflow-hidden">
            <button
              id={`faq-btn-${i}`}
              className="relative z-[2] w-full flex items-center justify-between px-6 py-4 text-left text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
            >
              {faq.q}
              <ChevronDown
                className="w-4 h-4 shrink-0 transition-transform duration-300"
                style={{
                  color: 'var(--text-muted)',
                  transform: open === i ? 'rotate(180deg)' : 'none',
                }}
              />
            </button>
            {open === i && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="relative z-[2] px-6 pb-5 text-sm"
                style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}
              >
                <p className="pt-3.5 leading-relaxed">{faq.a}</p>
              </motion.div>
            )}
          </div>
        ))}
      </Reveal>
    </Section>
  );
}

// ─── Final CTA ────────────────────────────────────────────────────────────────
function FinalCTA() {
  return (
    <section className="py-24 px-4 sm:px-6">
      <Reveal variant="scale" className="max-w-3xl mx-auto">
        <div
          className="text-center rounded-[2rem] p-10 sm:p-14 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #23232C 0%, #141419 55%, #0B0B0F 100%)',
            boxShadow: '0 24px 56px rgba(166, 124, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.12)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 80%)',
            }}
          />
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[240px] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(ellipse, rgba(212,175,55,0.20), transparent 70%)', filter: 'blur(30px)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <h2 className="section-heading mb-4" style={{ color: '#ffffff' }}>
              Start with your first file
            </h2>
            <p className="text-base mb-8 max-w-xl mx-auto" style={{ color: 'rgba(255,255,255,0.85)' }}>
              {TOOLS.length} tools are ready right now — free, private, and nothing to install.
            </p>
            <div className="flex flex-wrap gap-3.5 justify-center">
              <Link
                to="/tools"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-base font-semibold transition-all duration-200 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #E8CE7A 0%, #D4AF37 55%, #B8860B 100%)', color: '#1A1405', boxShadow: '0 8px 24px rgba(0,0,0,0.28)' }}
              >
                Browse all tools <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-base font-semibold transition-all duration-200 hover:-translate-y-0.5"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.35)' }}
              >
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <BentoSection />
      <FeatureToolsSection />
      <HowItWorks />
      <WhyFilovra />
      <FAQ />
      <FinalCTA />
    </div>
  );
}
