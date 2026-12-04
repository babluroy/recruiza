"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
}

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function RevealSection({ children, className = "", id }: RevealSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.95) {
      return;
    }

    if (prefersReduced) {
      el.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration: 250,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      });
      return;
    }

    let animated = false;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !animated) {
            animated = true;
            const anim = el.animate(
              [
                { opacity: 0.05, transform: "translateY(32px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              {
                duration: 700,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                fill: "both",
              }
            );
            anim.onfinish = () => {
              anim.cancel();
            };
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReduced]);

  return (
    <section ref={ref} id={id} className={className}>
      {children}
    </section>
  );
}

interface HeroEntranceProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

export function HeroEntrance({ children, delayMs = 0, className = "" }: HeroEntranceProps) {
  const prefersReduced = usePrefersReducedMotion();

  return (
    <div
      className={`${prefersReduced ? "" : "animate-weighted-enter"} ${className}`.trim()}
      style={prefersReduced ? undefined : { animationDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  staggerMs?: number;
  maxDelayMs?: number;
}

export function StaggerGroup({
  children,
  className = "",
  staggerMs = 60,
  maxDelayMs = 420,
}: StaggerGroupProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const items = Array.from(container.children) as HTMLElement[];
    if (items.length === 0) return;

    const rect = container.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) {
      return;
    }

    let animated = false;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !animated) {
            animated = true;
            items.forEach((item, idx) => {
              const delay = Math.min(idx * staggerMs, maxDelayMs);
              if (prefersReduced) {
                item.animate([{ opacity: 0.4 }, { opacity: 1 }], {
                  duration: 250,
                  delay: Math.min(idx * 30, 180),
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  fill: "both",
                });
              } else {
                item.animate(
                  [
                    { opacity: 0, transform: "translateY(24px)" },
                    { opacity: 1, transform: "translateY(0)" },
                  ],
                  {
                    duration: 600,
                    delay,
                    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                    fill: "both",
                  }
                );
              }
            });
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [prefersReduced, staggerMs, maxDelayMs]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

interface AnimatedTabPanelProps {
  children: React.ReactNode;
  panelKey: string;
  direction?: "next" | "prev" | "fade";
  className?: string;
}

export function AnimatedTabPanel({
  children,
  panelKey,
  direction = "fade",
  className = "",
}: AnimatedTabPanelProps) {
  const prefersReduced = usePrefersReducedMotion();

  const animClass = prefersReduced
    ? ""
    : direction === "next"
    ? "animate-panel-next"
    : direction === "prev"
    ? "animate-panel-prev"
    : "animate-panel-enter";

  return (
    <div key={panelKey} className={`${animClass} ${className}`.trim()}>
      {children}
    </div>
  );
}

interface TaglineRevealProps {
  text: string;
}

export function TaglineReveal({ text }: TaglineRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = text.split(" ");
  const [revealedCount, setRevealedCount] = useState(0);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      const startLine = viewportHeight * 0.92;
      const endLine = viewportHeight * 0.38;
      const progress = Math.min(
        1,
        Math.max(0, (startLine - rect.top) / Math.max(1, startLine - endLine))
      );

      const nextCount = Math.round(progress * words.length);
      setRevealedCount((prev) => (prev === nextCount ? prev : nextCount));
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    rafId = window.requestAnimationFrame(updateProgress);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [prefersReduced, words.length]);

  return (
    <div ref={containerRef} className="max-w-[680px] mx-auto">
      <p className="heading-2 leading-tight text-foreground">
        {words.map((word, idx) => {
          const isLit = prefersReduced || idx < revealedCount;
          return (
            <span
              key={`${word}-${idx}`}
              className="motion-weighted transition-opacity duration-300 inline-block mr-3"
              style={{ opacity: isLit ? 1 : 0.32 }}
            >
              {word}
            </span>
          );
        })}
      </p>
    </div>
  );
}
