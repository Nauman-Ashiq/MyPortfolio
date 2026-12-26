"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** Lets a control lean toward the mouse while the mouse is near it. */
export function Magnetic({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
      const outer = box.current;
      const inner = outer?.firstElementChild;
      if (!outer || !inner) return;
      const x = gsap.quickTo(inner, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
      const y = gsap.quickTo(inner, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
      const move = (event: PointerEvent) => {
        const rect = outer.getBoundingClientRect();
        x((event.clientX - rect.left - rect.width / 2) * 0.32);
        y((event.clientY - rect.top - rect.height / 2) * 0.32);
      };
      const leave = () => {
        x(0);
        y(0);
      };
      outer.addEventListener("pointermove", move);
      outer.addEventListener("pointerleave", leave);
      return () => {
        outer.removeEventListener("pointermove", move);
        outer.removeEventListener("pointerleave", leave);
      };
    });
  });
  return (
    <span ref={box} className="-m-3 inline-block p-3">
      <span className="inline-block">{children}</span>
    </span>
  );
}
