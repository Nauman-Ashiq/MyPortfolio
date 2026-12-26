"use client";

import Image from "next/image";
import { useId, useRef } from "react";
import type { Project } from "@/lib/content";

export function ProjectDetails({ project }: { project: Project }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return (
    <>
      <button type="button" className="button-solid" onClick={() => dialog.current?.showModal()} aria-label={`How ${project.name} works`}>
        How it works
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        data-lenis-prevent
        className="sheet"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="p-6 md:p-10">
          <div className="flex items-start justify-between gap-6">
            <h4 id={title} className="display text-[clamp(1.8rem,3.4vw,3rem)] text-ink">{project.name}</h4>
            <button type="button" className="button-ink shrink-0" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          {project.image && (
            <Image src={project.image.src} alt={project.image.alt} width={1440} height={900} sizes="(max-width: 900px) 92vw, 820px" className="mt-6 max-h-[42svh] w-full rounded-sm object-cover object-top" />
          )}
          <ul className="mt-6 grid gap-4 text-ink/85 md:grid-cols-3 md:gap-8">
            {project.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
