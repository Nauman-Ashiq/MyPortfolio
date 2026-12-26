import { About } from "@/components/about";
import { BreakControl } from "@/components/break-control";
import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Path } from "@/components/path";
import { Skills } from "@/components/skills";
import { Work } from "@/components/work";
import { WorldLoader } from "@/components/world/world-loader";

export default function Page() {
  return (
    <>
      <a href="#work" className="skip">Skip to my work</a>
      <Nav />
      <WorldLoader />
      <main className="relative z-10">
        <Hero />
        <About />
        <Work />
        <Skills />
        <Path />
        <Contact />
      </main>
      <BreakControl />
    </>
  );
}
