"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { skillGroups, smallerBuilds } from "@/lib/content";
import { MOTION_OK } from "@/lib/gsap";
import { useMediaQuery } from "@/lib/use-media-query";
import { hasWebGL } from "@/lib/webgl";

const Wall = dynamic(() => import("./world/wall"), { ssr: false });

export function Skills() {
  const stageBox = useRef<HTMLDivElement>(null);
  const motionOk = useMediaQuery(MOTION_OK);
  const narrow = useMediaQuery("(max-width: 1023px)");
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!stageBox.current) return;
    const loader = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(hasWebGL()), { rootMargin: "900px" });
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    loader.observe(stageBox.current);
    watcher.observe(stageBox.current);
    return () => {
      loader.disconnect();
      watcher.disconnect();
    };
  }, []);

  return (
    <section id="skills" data-covers data-tone="deep" aria-labelledby="skills-title" className="relative z-10 bg-deep">
      <div className="gutter pt-[14vh]">
        <h2 className="text-2xl font-medium text-paper">Smaller builds</h2>
        <ul className="mt-6">
          {smallerBuilds.map((build) => (
            <li key={build.name} className="grid gap-1 border-t border-paper/20 py-5 md:grid-cols-[1.1fr_2fr_1fr_auto] md:items-baseline md:gap-8">
              <span className="text-xl font-medium text-paper">{build.name}</span>
              <span className="text-mist">{build.what}</span>
              <span className="text-sm text-mist">{build.tools}</span>
              {build.code ? (
                <a href={build.code} target="_blank" rel="noopener noreferrer" className="link w-fit whitespace-nowrap">View the code</a>
              ) : (
                <span className="hidden w-[6.6rem] md:block" />
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="gutter pt-[16vh]">
        <h2 id="skills-title" className="display max-w-[12ch] text-[clamp(2.75rem,8.4vw,8.5rem)]">What I build with</h2>
        <p className="only-live mt-5 max-w-[36ch] text-mist">Everything you make should survive a few hits. Tap a block to throw something at it.</p>
      </div>
      <div ref={stageBox} className="only-live relative h-[78svh] md:h-[88svh]">
        {near && motionOk && <Wall key={narrow ? "narrow" : "wide"} narrow={narrow} active={visible} />}
      </div>
      <dl className="grid gap-8 gutter pb-[16vh] pt-10 md:grid-cols-3">
        {skillGroups.map((group) => (
          <div key={group.name}>
            <dt className="flex items-center gap-3 text-xl font-medium text-paper">
              <span aria-hidden="true" className="size-4" style={{ background: group.color }} />
              {group.name}
            </dt>
            <dd className="mt-2 text-mist">{group.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
