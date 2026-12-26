import { profile } from "@/lib/content";
import { HoldButton } from "./hold-button";
import { KineticName } from "./kinetic-name";
import { Magnetic } from "./magnetic";

export function Hero() {
  return (
    <section id="top" data-pose="hero" className="relative flex min-h-svh flex-col justify-end gutter pb-8 pt-24 md:pb-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- a still copy of the 3D portrait, already sized and compressed */}
      <img src="/portrait.webp" alt={`${profile.name} in a dark suit and tie`} width={900} height={799} className="hero-still" />
      <div className="relative mb-[4vh] max-w-[25rem] md:mb-[9vh]">
        <p className="text-[clamp(1.5rem,2.5vw,2.25rem)] font-medium leading-[1.15] text-paper">I build software. Then I try to break it.</p>
        <p className="mt-4 text-mist">Software engineering student, web developer and security tester at the University of Rasul, Mandi Bahauddin.</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Magnetic>
            <a href="#work" className="button-solid">See my work</a>
          </Magnetic>
          <Magnetic>
            <HoldButton />
          </Magnetic>
        </div>
      </div>
      <KineticName text={profile.name} />
    </section>
  );
}
