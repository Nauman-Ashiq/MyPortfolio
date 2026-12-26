"use client";

import { useEffect, useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { setHolding, setPointer, stage, stepBreak } from "@/lib/stage";

const KEEP = "a, button, input, textarea, select, label, dialog, h1, h2, h3, p, li, [data-covers]";

/** Runs the break spring, listens for press and hold, and draws the ring that follows the mouse. */
export function BreakControl() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(MOTION_OK, () => {
      const root = document.documentElement;
      const free = (target: EventTarget | null) => root.dataset.world === "live" && target instanceof Element && !target.closest(KEEP);
      const step = (_: number, ms: number) => stepBreak(ms / 1000);
      const release = () => {
        setHolding(false);
        root.classList.remove("select-none");
      };
      const press = (event: PointerEvent) => {
        if (event.button !== 0 || !free(event.target)) return;
        setHolding(true);
        root.classList.add("select-none");
      };
      const move = (event: PointerEvent) => {
        setPointer((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2, event.pointerType === "mouse");
      };
      const leave = () => setPointer(0, 0, false);

      gsap.ticker.add(step);
      window.addEventListener("pointerdown", press);
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      window.addEventListener("blur", release);
      document.addEventListener("mouseleave", leave);
      return () => {
        release();
        gsap.ticker.remove(step);
        window.removeEventListener("pointerdown", press);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
        window.removeEventListener("blur", release);
        document.removeEventListener("mouseleave", leave);
      };
    });

    media.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
      const el = ring.current;
      if (!el) return;
      const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
      const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
      const follow = (event: PointerEvent) => {
        x(event.clientX);
        y(event.clientY);
        const target = event.target instanceof Element ? event.target : null;
        const live = document.documentElement.dataset.world === "live";
        el.dataset.mode = target?.closest("[data-throw]") ? "throw" : target?.closest("a, button") ? "link" : live && target && !target.closest(KEEP) ? "hold" : "idle";
      };
      const pressRing = (scale: number) => gsap.to(el, { scale, duration: 0.3, overwrite: "auto" });
      const down = () => pressRing(stage.holding ? 1.5 : 0.85);
      const up = () => pressRing(1);
      window.addEventListener("pointermove", follow, { passive: true });
      window.addEventListener("pointerdown", down);
      window.addEventListener("pointerup", up);
      return () => {
        window.removeEventListener("pointermove", follow);
        window.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", up);
        el.dataset.mode = "off";
      };
    });
    return () => media.revert();
  }, []);

  return (
    <div ref={ring} data-mode="off" aria-hidden="true" className="ring-cursor">
      <span data-for="hold">Hold</span>
      <span data-for="throw">Throw</span>
    </div>
  );
}
