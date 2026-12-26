"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useState } from "react";
import { MOTION_OK } from "@/lib/gsap";
import { useMediaQuery } from "@/lib/use-media-query";
import { hasWebGL } from "@/lib/webgl";

const World = dynamic(() => import("./world"), { ssr: false });

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Decides whether this visitor gets the 3D world, and stops drawing it while an opaque section covers it. */
export function WorldLoader() {
  const motionOk = useMediaQuery(MOTION_OK);
  const narrow = useMediaQuery("(max-width: 1023px)");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [covered, setCovered] = useState(false);
  const giveUp = useCallback(() => setSupported(false), []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setSupported(hasWebGL()));
    const covers = [...document.querySelectorAll<HTMLElement>("[data-covers]")];
    const check = () => {
      const first = covers[0]?.getBoundingClientRect().top ?? Infinity;
      const last = covers.at(-1)?.getBoundingClientRect().bottom ?? -Infinity;
      setCovered(first <= 0 && last >= window.innerHeight);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  const show = supported === true && motionOk;
  useEffect(() => {
    if (supported !== null) document.documentElement.dataset.world = show ? "live" : "still";
  }, [show, supported]);

  return (
    <div data-world-canvas aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      {show && (
        <Guard onFail={giveUp}>
          <World key={narrow ? "narrow" : "wide"} active={!covered} narrow={narrow} onFail={giveUp} />
        </Guard>
      )}
    </div>
  );
}
