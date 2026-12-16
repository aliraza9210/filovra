import { motion } from 'framer-motion';
import { Sparkles, Brain, ScanText, Scissors } from 'lucide-react';
import ToolGrid from '../components/ToolGrid';
import { TOOLS } from '../data/toolsRegistry';

const AI_TOOLS = TOOLS.filter((t) => t.processingType === 'ai');

const AI_FEATURES = [
  { icon: Brain, title: 'AI Summarization', desc: 'Instantly distill long PDFs into concise summaries using language models.' },
  { icon: ScanText, title: 'OCR Recognition', desc: 'Extract machine-readable text from scanned documents and images.' },
  { icon: Scissors, title: 'Background Removal', desc: 'AI-powered subject isolation — no manual masking required.' },
];

export default function AiToolsPage() {
  return (
    <div className="min-h-screen pt-24 pb-20 relative" style={{ background: 'var(--bg-primary)' }}>
      <div className="hero-mesh" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mb-12">
          <span className="eyebrow mb-4">
            <Sparkles className="w-3.5 h-3.5" /> AI tools
          </span>
          <h1 className="section-heading mb-3">AI tools</h1>
          <p className="text-base max-w-xl" style={{ color: 'var(--text-secondary)' }}>
            Tools that understand your content — summarise documents, read scanned text,
            and isolate subjects from their backgrounds.
          </p>
        </motion.div>

        {/* Feature highlights */}
        <div className="grid sm:grid-cols-3 gap-5 mb-14">
          {AI_FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="card-depth p-6"
            >
              <div className="icon-tile w-10 h-10 mb-4">
                <f.icon className="w-4.5 h-4.5" strokeWidth={1.9} />
              </div>
              <h3 className="font-semibold mb-2 text-sm">{f.title}</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>Available AI tools</h2>
        <ToolGrid tools={AI_TOOLS} />
      </div>
    </div>
  );
}
