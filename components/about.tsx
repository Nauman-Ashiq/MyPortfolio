"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";

export function About() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        const split = SplitText.create("[data-read]", { type: "words" });
        gsap.fromTo(
          split.words,
          { opacity: 0.16 },
          { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 15%", end: "bottom 95%", scrub: 0.4 } },
        );
        return () => split.revert();
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} data-pose="about" className="relative min-h-[190svh]">
      <div className="sticky top-0 flex min-h-svh flex-col justify-end gutter pb-[8vh] md:items-end md:justify-center md:pb-0">
        <p data-read className="max-w-[24ch] text-[clamp(1.65rem,3.5vw,3.35rem)] font-medium leading-[1.14] text-paper md:max-w-[19ch]">
          To find the weak point in a system, you have to know how it was put together. So I learn both sides. I write the software, then I test it the way an attacker would, with permission.
        </p>
      </div>
    </section>
  );
}
