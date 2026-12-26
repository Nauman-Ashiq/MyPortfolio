import { projects } from "@/lib/content";
import { ProjectDetails } from "./project-details";

export function Work() {
  return (
    <section id="work" aria-labelledby="work-title">
      <div className="flex min-h-[70svh] items-end md:items-center gutter">
        <h2 id="work-title" className="display max-w-[13ch] text-[clamp(2.75rem,7.2vw,7.25rem)]">
          Same pieces, different machines.
        </h2>
      </div>
      {projects.map((project) => (
        <article key={project.name} data-pose={project.pose} className="relative min-h-[165svh]">
          <div className="sticky top-0 flex min-h-svh flex-col justify-end gutter pb-[7vh] md:justify-center md:pb-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative still of the 3D shape */}
            <img src={`/still/${project.pose}.webp`} alt="" width={720} height={720} loading="lazy" className="only-still mx-auto w-3/4 md:absolute md:right-[4.4vw] md:top-1/2 md:w-[min(42vw,78svh)] md:-translate-y-1/2" />
            <div className="max-w-[33rem]">
              <h3 className="display text-[clamp(2.4rem,5.2vw,5rem)]">{project.name}</h3>
              <p className="mt-4 text-[clamp(1.15rem,1.6vw,1.45rem)] font-medium leading-snug text-paper">{project.summary}</p>
              <p className="mt-3 text-mist">{project.body}</p>
              <p className="mt-4 text-sm text-mist">Made with {project.tools}.</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <ProjectDetails project={project} />
                {project.site && (
                  <a href={project.site} target="_blank" rel="noopener noreferrer" className="button-line">
                    Visit the site
                  </a>
                )}
                {project.code && (
                  <a href={project.code} target="_blank" rel="noopener noreferrer" className="button-line">
                    View the code
                  </a>
                )}
              </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
