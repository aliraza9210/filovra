import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Icons from 'lucide-react';
import { ArrowLeft, Clock, Zap, Shield, AlertCircle } from 'lucide-react';
import { getToolById, TOOLS } from '../data/toolsRegistry';
import ToolCard from '../components/ToolCard';
import ToolWorkspaceRunner from '../components/ToolWorkspaceRunner';

export default function ToolWorkspacePage() {
  const { toolId } = useParams();
  const tool = getToolById(toolId);

  useEffect(() => {
    if (!tool) return;

    const originalTitle = document.title;
    document.title = `${tool.name} Online - Free & Secure | Filovra`;

    let descMeta = document.querySelector('meta[name="description"]');
    const originalDesc = descMeta ? descMeta.getAttribute('content') : '';
    if (descMeta) {
      descMeta.setAttribute('content', `${tool.description} Fast, secure online processing with Filovra.`);
    }

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    const originalCanonical = canonicalLink ? canonicalLink.getAttribute('href') : '';
    if (canonicalLink) {
      canonicalLink.setAttribute('href', `https://filovra.io/tools/${tool.id}`);
    }

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', `${tool.name} Online — Filovra`);

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', tool.description);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', `https://filovra.io/tools/${tool.id}`);

    return () => {
      document.title = originalTitle;
      if (descMeta && originalDesc) descMeta.setAttribute('content', originalDesc);
      if (canonicalLink && originalCanonical) canonicalLink.setAttribute('href', originalCanonical);
    };
  }, [tool]);

  if (!tool) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-16">
        <div className="text-center px-4">
          <div className="icon-tile w-16 h-16 rounded-2xl mx-auto mb-5">
            <Icons.SearchX className="w-7 h-7" strokeWidth={1.8} />
          </div>
          <h1 className="text-2xl font-bold mb-3">Tool not found</h1>
          <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>This tool doesn't exist or has been moved.</p>
          <Link to="/tools" className="btn-primary">Browse all tools</Link>
        </div>
      </div>
    );
  }

  const Icon = Icons[tool.icon] || Icons.Wrench;
  const isComingSoon = tool.implementationStatus === 'coming-soon';

  // Related tools — same category, exclude self
  const related = TOOLS.filter((t) => t.category === tool.category && t.id !== tool.id).slice(0, 4);

  return (
    <div className="min-h-screen pt-28 pb-20 relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Aurora glow behind the header */}
      <div className="aurora-backdrop" style={{ height: '420px', opacity: 0.8 }} aria-hidden="true" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative">
        {/* Back */}
        <Link to="/tools" className="btn-ghost mb-8 inline-flex text-sm -ml-2 rounded-full">
          <ArrowLeft className="w-4 h-4" /> Back to tools
        </Link>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="mb-8">
          <div className="flex items-start gap-5 mb-6">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(145deg, var(--accent-electric), var(--accent-primary) 60%, var(--brand-deep))',
                border: '1px solid rgba(255,255,255,0.18)',
                boxShadow: '0 14px 32px rgba(166, 124, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.35)',
              }}
            >
              <Icon className="w-8 h-8" style={{ color: '#ffffff' }} strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h1 className="text-3xl sm:text-4xl font-bold" style={{ letterSpacing: '-0.03em' }}>{tool.name}</h1>
                {tool.processingType === 'ai' && <span className="badge-ai">AI</span>}
                {isComingSoon ? <span className="badge-coming-soon">Coming Soon</span> : <span className="badge-available">Live</span>}
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>{tool.description}</p>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                Category: <span style={{ color: 'var(--text-secondary)' }}>{tool.category}</span>
              </p>
            </div>
          </div>

          {/* Meta pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { icon: Zap, label: `${tool.processingType === 'client' ? 'Runs in your browser' : 'Server-side processing'}` },
              { icon: Shield, label: 'Files auto-deleted in 60 min' },
              { icon: Clock, label: 'Usually done in seconds' },
            ].map(({ icon: MetaIcon, label }) => (
              <span key={label} className="chip">
                <MetaIcon className="w-3.5 h-3.5" style={{ color: 'var(--accent-electric)' }} />
                {label}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Workspace Area */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="glass-strong rounded-3xl p-6 sm:p-8 mb-10"
          style={{ minHeight: '320px' }}
        >
          {isComingSoon ? (
            <div className="text-center py-8">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
                style={{ background: `${tool.color}12`, border: `1px solid ${tool.color}25` }}
              >
                <AlertCircle className="w-9 h-9" style={{ color: tool.color }} />
              </div>
              <h2 className="text-xl font-bold mb-3">Coming Soon</h2>
              <p className="text-sm max-w-md mx-auto mb-6" style={{ color: 'var(--text-secondary)' }}>
                <strong>{tool.name}</strong> is currently in active development. We're working hard to bring
                you a best-in-class experience. Sign up to be notified when it launches.
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link to="/signup" className="btn-primary">Notify me when live</Link>
                <Link to="/tools" className="btn-secondary">Browse available tools</Link>
              </div>
            </div>
          ) : (
            <ToolWorkspaceRunner tool={tool} />
          )}
        </motion.div>

        {/* Supported formats */}
        {(tool.inputFormats.length > 0 || tool.outputFormats.length > 0) && (
          <div className="grid sm:grid-cols-2 gap-5 mb-12">
            {tool.inputFormats.length > 0 && (
              <div className="card-depth p-5">
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>ACCEPTS</h3>
                <div className="flex flex-wrap gap-2">
                  {tool.inputFormats.map((f) => (
                    <span key={f} className="text-xs font-mono px-2.5 py-1 rounded-md uppercase"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >{f}</span>
                  ))}
                </div>
              </div>
            )}
            {tool.outputFormats.length > 0 && (
              <div className="card-depth p-5">
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>OUTPUTS</h3>
                <div className="flex flex-wrap gap-2">
                  {tool.outputFormats.map((f) => (
                    <span key={f} className="text-xs font-mono px-2.5 py-1 rounded-md uppercase"
                      style={{ background: 'var(--accent-soft)', border: '1px solid var(--border-medium)', color: 'var(--accent-electric)' }}
                    >{f}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Related tools */}
        {related.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-5">Related tools</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((t) => <ToolCard key={t.id} tool={t} compact />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
