"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";

const WIDTH = 100;
const scatter = (i: number, salt: number) => {
  const n = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return ((n - Math.floor(n)) * 2 - 1).toFixed(2);
};

/** The name: letters widen near the mouse while the line keeps its length, and scatter when things break. */
export function KineticName({ text }: { text: string }) {
  const root = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        const el = root.current;
        if (!el) return;
        const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
        const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        const widths = letters.map(() => WIDTH);
        let shownBreak = 0;
        const tick = () => {
          const box = el.getBoundingClientRect();
          if (box.bottom < 0) return;
          // The name stays put during the opening rebuild, so it can be read straight away.
          if (stage.built && Math.abs(stage.break - shownBreak) > 0.002) {
            shownBreak = stage.break;
            el.style.setProperty("--b", shownBreak.toFixed(3));
            el.style.setProperty("--h", `${Math.round(gsap.utils.clamp(0, 1, shownBreak * 1.6) * 100)}%`);
          }
          if (!fine) return;
          const px = ((stage.pointer.x + 1) / 2) * window.innerWidth;
          const py = ((1 - stage.pointer.y) / 2) * window.innerHeight;
          const reach = Math.max(0, 1 - Math.abs(py - (box.top + box.height / 2)) / (box.height * 1.3)) * (stage.pointer.active ? 1 : 0);
          const centers = letters.map((letter) => letter.offsetLeft + letter.offsetWidth / 2 + box.left);
          const pull = centers.map((c) => Math.exp(-(((c - px) / (box.width * 0.13)) ** 2)) * reach);
          const mean = pull.reduce((sum, p) => sum + p, 0) / pull.length;
          pull.forEach((p, i) => {
            const goal = gsap.utils.clamp(56, 150, WIDTH + (p - mean) * 72);
            const next = widths[i] + (goal - widths[i]) * 0.14;
            if (Math.abs(next - widths[i]) < 0.05) return;
            widths[i] = next;
            letters[i].style.fontVariationSettings = `"wdth" ${next.toFixed(1)}`;
          });
        };
        gsap.ticker.add(tick);
        return () => gsap.ticker.remove(tick);
      });
    },
    { scope: root },
  );

  let index = 0;
  return (
    <h1 ref={root} className="kinetic-name" aria-label={text}>
      {text.split(" ").map((word) => (
        <span key={word} aria-hidden="true" className="kinetic-word">
          {[...word].map((letter) => {
            const i = index++;
            return (
              <span key={i} data-letter style={{ "--x": scatter(i, 1), "--y": scatter(i, 2), "--r": scatter(i, 3) } as React.CSSProperties}>
                {letter}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
