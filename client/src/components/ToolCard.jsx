import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import TiltCard from './TiltCard';

const STATUS_BADGE = {
  available: (
    <span className="badge-available">
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'currentColor' }} />
      Live
    </span>
  ),
  'coming-soon': <span className="badge-coming-soon">Soon</span>,
};

const TYPE_BADGE = {
  ai: <span className="badge-ai">AI</span>,
};

function ToolIcon({ iconName }) {
  const Icon = Icons[iconName] || Icons.Wrench;
  return (
    <div className="icon-tile-gradient w-11 h-11 shrink-0 transition-transform duration-300 group-hover:scale-[1.08] group-hover:-rotate-3">
      <Icon className="w-5 h-5" strokeWidth={1.9} />
    </div>
  );
}

export default function ToolCard({ tool, compact = false }) {
  return (
    <TiltCard maxTilt={6} scale={1.018}>
      <Link
        to={tool.route}
        id={`tool-card-${tool.id}`}
        className="card-depth group relative flex h-full flex-col justify-between overflow-hidden p-5 sm:p-6"
        aria-label={`Open ${tool.name} tool`}
        tabIndex={0}
      >
        <div className="relative z-[2]">
          <div className="mb-4 flex items-start justify-between">
            <ToolIcon iconName={tool.icon} />
            <div className="flex items-center gap-1.5">
              {tool.processingType === 'ai' && TYPE_BADGE.ai}
              {STATUS_BADGE[tool.implementationStatus] || null}
            </div>
          </div>

          <h3
            className="mb-1.5 text-[0.95rem] font-semibold transition-colors duration-200 group-hover:text-[var(--accent-electric)]"
            style={{ color: 'var(--text-primary)' }}
          >
            {tool.name}
          </h3>
          {!compact && (
            <p
              className="mb-4 line-clamp-2 text-[0.8rem] leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              {tool.description}
            </p>
          )}

          {!compact && tool.inputFormats && tool.inputFormats.length > 0 && (
            <div className="mb-4 mt-2 flex flex-wrap gap-1">
              {tool.inputFormats.slice(0, 4).map((fmt) => (
                <span
                  key={fmt}
                  className="rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
                  style={{
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {fmt}
                </span>
              ))}
              {tool.inputFormats.length > 4 && (
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                  style={{
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  +{tool.inputFormats.length - 4}
                </span>
              )}
            </div>
          )}
        </div>

        <div
          className="relative z-[2] mt-2 flex items-center justify-between border-t pt-3.5 text-[0.8rem] font-semibold"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-electric)' }}
        >
          <span>Launch tool</span>
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-300 group-hover:translate-x-1.5 group-hover:bg-[var(--accent-electric)] group-hover:text-white group-hover:shadow-[0_6px_16px_rgba(0,150,199,0.35)]"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-electric)' }}
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
