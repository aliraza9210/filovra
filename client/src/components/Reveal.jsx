import { useEffect, useRef } from 'react';

/**
 * Scroll-triggered reveal wrapper (IntersectionObserver + CSS).
 * Adds `.is-visible` when the element enters the viewport.
 * Variants: 'up' (default), 'scale', 'fade'. `delay` staggers siblings.
 * Respects prefers-reduced-motion via CSS (elements render visible).
 */
export default function Reveal({
  children,
  variant = 'up',
  delay = 0,
  className = '',
  style,
  as: Tag = 'div',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-visible');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const variantClass = variant === 'scale' ? 'reveal-scale' : '';

  return (
    <Tag
      ref={ref}
      className={`reveal ${variantClass} ${className}`.trim()}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
    >
      {children}
    </Tag>
  );
}
