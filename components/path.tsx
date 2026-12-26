"use client";

import { useRef } from "react";
import { path } from "@/lib/content";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

export function Path() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(`${MOTION_OK} and (min-width: 1024px)`, () => {
        const track = root.current?.querySelector<HTMLElement>("[data-track]");
        if (!track) return;
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: { trigger: root.current, pin: true, scrub: 0.5, start: "top top", end: () => `+=${distance()}`, invalidateOnRefresh: true },
        });
        gsap.utils.toArray<HTMLElement>("[data-year]").forEach((year) => {
          gsap.fromTo(
            year,
            { fontVariationSettings: '"wdth" 50' },
            { fontVariationSettings: '"wdth" 122', ease: "none", scrollTrigger: { trigger: year.parentElement, containerAnimation: slide, start: "left 95%", end: "left 25%", scrub: true } },
          );
        });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} id="path" data-covers data-tone="light" aria-labelledby="path-title" className="relative z-10 overflow-hidden bg-paper text-ink">
      <div data-track className="flex flex-col gap-14 gutter py-[14vh] md:h-svh md:w-max md:flex-row md:items-center md:gap-[7vw] md:py-0">
        <h2 id="path-title" className="display text-[clamp(2.75rem,8.4vw,8.5rem)] md:w-[46vw] md:shrink-0">How I got here</h2>
        <ol className="flex flex-col gap-12 md:flex-row md:gap-[6vw]">
          {path.map((step) => (
            <li key={step.year} className="md:w-[33vw] md:max-w-[34rem] md:shrink-0">
              <span data-year className="display block text-[clamp(4rem,10.5vw,11rem)] leading-none text-blueprint">{step.year}</span>
              <h3 className="mt-4 text-[clamp(1.35rem,2vw,1.9rem)] font-medium leading-tight">{step.title}</h3>
              <p className="mt-1 text-ink/75">{step.place}</p>
              <p className="mt-3 max-w-[38ch] text-ink/75">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
