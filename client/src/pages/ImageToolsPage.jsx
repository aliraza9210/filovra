import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import CategoryTabs from '../components/CategoryTabs';
import ToolGrid from '../components/ToolGrid';
import { TOOLS, IMAGE_CATEGORIES, TOOLS_BY_CATEGORY } from '../data/toolsRegistry';

const categoryCounts = IMAGE_CATEGORIES.reduce((acc, cat) => {
  acc[cat] = (TOOLS_BY_CATEGORY[cat] || []).length;
  return acc;
}, {});

const IMAGE_TOOLS = TOOLS.filter((t) => IMAGE_CATEGORIES.includes(t.category));
const AI_COUNT = IMAGE_TOOLS.filter((t) => t.processingType === 'ai').length;

export default function ImageToolsPage() {
  const [activeCategory, setActiveCategory] = useState('All');

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return IMAGE_TOOLS;
    return TOOLS_BY_CATEGORY[activeCategory] || [];
  }, [activeCategory]);

  return (
    <div className="min-h-screen pt-24 pb-20 relative" style={{ background: 'var(--bg-primary)' }}>
      <div className="hero-mesh" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10"
        >
          <span className="eyebrow mb-4">Image tools</span>
          <h1 className="section-heading mb-3">Image tools</h1>
          <p className="text-base max-w-xl" style={{ color: 'var(--text-secondary)' }}>
            Edit, compress, convert and enhance your images — {IMAGE_TOOLS.length} tools across{' '}
            {IMAGE_CATEGORIES.length} categories, all free.
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            <span className="chip"><strong style={{ color: 'var(--text-primary)' }}>{IMAGE_TOOLS.length}</strong>&nbsp;tools</span>
            <span className="chip"><strong style={{ color: 'var(--text-primary)' }}>{IMAGE_CATEGORIES.length}</strong>&nbsp;categories</span>
            <span className="chip"><strong style={{ color: 'var(--text-primary)' }}>{AI_COUNT}</strong>&nbsp;AI-powered</span>
            <span className="chip">Free · No sign-up</span>
          </div>
        </motion.div>

        {/* Category tabs */}
        <div className="mb-8">
          <CategoryTabs
            categories={IMAGE_CATEGORIES}
            active={activeCategory}
            onChange={setActiveCategory}
            counts={categoryCounts}
          />
        </div>

        <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
          {filtered.length} {filtered.length === 1 ? 'tool' : 'tools'}
          {activeCategory !== 'All' ? ` in ${activeCategory}` : ''}
        </p>

        <ToolGrid tools={filtered} />

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="card-depth mt-16 p-8 flex flex-wrap items-center justify-between gap-5"
        >
          <div>
            <h2 className="text-xl font-bold mb-1.5">Working with PDFs too?</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Merge, split, convert, sign and extract text — the full PDF suite is one click away.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/pdf-tools" className="btn-primary">
              PDF tools <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/tools" className="btn-secondary">
              All tools
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
