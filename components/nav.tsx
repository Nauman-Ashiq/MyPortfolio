"use client";

import { motion, MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { profile, sections } from "@/lib/content";

export function Nav() {
  const [current, setCurrent] = useState("");
  const [tone, setTone] = useState("open");

  useEffect(() => {
    const watch = (margin: string, onChange: (entry: IntersectionObserverEntry) => void) =>
      new IntersectionObserver((entries) => entries.forEach(onChange), { rootMargin: margin });
    const spy = watch("-50% 0px -50% 0px", ({ target, isIntersecting }) => setCurrent((old) => (isIntersecting ? target.id : old === target.id ? "" : old)));
    const toneSpy = watch("-36px 0px -95% 0px", ({ target, isIntersecting }) => {
      const zone = (target as HTMLElement).dataset.tone ?? "open";
      setTone((old) => (isIntersecting ? zone : old === zone ? "open" : old));
    });
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    document.querySelectorAll("main [data-tone]").forEach((el) => toneSpy.observe(el));
    return () => {
      spy.disconnect();
      toneSpy.disconnect();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <header data-tone={tone} className={`site-header fixed inset-x-0 top-0 z-30 flex items-center justify-between gutter py-5 transition-colors duration-300 ${tone === "light" ? "text-ink" : "text-paper"}`}>
        <a href="#top" aria-label={`${profile.name}, back to top`} className="py-2">
          <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true" fill="currentColor">
            <path d="M3 3h7v7H3zM3 11h7v7H3zM3 19h7v6H3zM11 7h6v7h-6zM11 15h6v7h-6zM18 3h7v7h-7zM18 11h7v7h-7zM18 19h7v6h-7z" />
          </svg>
        </a>
        <nav aria-label="Main">
          <ul className="flex gap-1 text-[0.95rem] md:gap-3">
            {sections.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={current === id ? "location" : undefined} className="relative block px-2.5 py-2">
                  {label}
                  {current === id && <motion.span layoutId="nav-mark" className="absolute inset-x-2.5 bottom-1 h-[2px] bg-current" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </MotionConfig>
  );
}
