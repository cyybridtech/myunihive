import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react';
import { animate, stagger } from 'animejs';

interface SplitTextRevealProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * React Bits-style word-by-word text reveal powered by Anime.js.
 */
export function SplitTextReveal({ text, className = '', delay = 0 }: SplitTextRevealProps) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const words = el.querySelectorAll('.rb-word');
    if (words.length === 0) return;

    const anim = animate(words, {
      opacity: [0, 1],
      translateY: [18, 0],
      duration: 650,
      delay: stagger(55, { start: delay }),
      ease: 'outCubic',
    });

    return () => {
      anim.pause();
    };
  }, [text, delay]);

  return (
    <span ref={containerRef} className={`inline-block ${className}`}>
      {text.split(' ').map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="rb-word inline-block opacity-0 will-change-transform mr-[0.26em] last:mr-0"
        >
          {word}
        </span>
      ))}
    </span>
  );
}

interface CountUpNumberProps {
  value: string | number;
  className?: string;
}

/**
 * Smooth numeric counter powered by Anime.js.
 */
export function CountUpNumber({ value, className = '' }: CountUpNumberProps) {
  const target = Number(String(value).replace(/[^0-9.]/g, '')) || 0;
  const [display, setDisplay] = useState(target);
  const objRef = useRef({ val: 0 });

  useEffect(() => {
    if (target === 0) {
      setDisplay(0);
      return;
    }

    const anim = animate(objRef.current, {
      val: [0, target],
      duration: 1100,
      ease: 'outExpo',
      onUpdate: () => {
        setDisplay(Math.round(objRef.current.val));
      },
    });

    return () => {
      anim.pause();
    };
  }, [target]);

  return <span className={className}>{display.toLocaleString()}</span>;
}

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * React Bits-style radial mouse-tracking spotlight card.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(245, 158, 11, 0.14)',
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`,
        }}
      />
      {children}
    </div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  selector?: string;
  staggerMs?: number;
  triggerKey?: number | string;
}

/**
 * Scroll-triggered Anime.js entrance animation for grids and sections.
 */
export function ScrollReveal({
  children,
  className = '',
  selector = '.reveal-item',
  staggerMs = 90,
  triggerKey,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const items = el.querySelectorAll(selector);
    if (items.length === 0) return;

    let animated = false;
    const runReveal = () => {
      if (animated) return;
      animated = true;
      animate(items, {
        opacity: [0, 1],
        translateY: [24, 0],
        duration: 700,
        delay: stagger(staggerMs),
        ease: 'outCubic',
      });
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      runReveal();
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          runReveal();
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [selector, staggerMs, triggerKey]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
