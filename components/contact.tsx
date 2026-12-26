"use client";

import { useState } from "react";
import { profile } from "@/lib/content";
import { gsap } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import { Magnetic } from "./magnetic";

type Status = { kind: "idle" | "sending" | "done" | "error"; text: string };

function launch() {
  gsap.timeline().to(stage, { launch: 1, duration: 1.5, ease: "power2.in" }).set(stage, { launch: 0 }, "+=1.6");
}

export function Contact() {
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus({ kind: "sending", text: "" });
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      if (response.status === 503) {
        // No mail service is set up on this server, so hand the message to the visitor's own email app.
        const body = `${values.message}\n\n${values.name}\n${values.email}`;
        window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent("Hello from your portfolio")}&body=${encodeURIComponent(body)}`;
        setStatus({ kind: "done", text: "Your email app should open with the message ready to send." });
      } else {
        const result = (await response.json()) as { message?: string };
        if (!response.ok) throw new Error(result.message);
        form.reset();
        setStatus({ kind: "done", text: "Message sent. I'll reply by email." });
      }
      launch();
    } catch (error) {
      const text = error instanceof Error && error.message && !(error instanceof TypeError) ? error.message : `The message didn't go through. Email me at ${profile.email} instead.`;
      setStatus({ kind: "error", text });
    }
  }

  return (
    <section id="contact" data-pose="contact" aria-labelledby="contact-title" className="relative flex min-h-svh flex-col justify-end gutter pb-10 pt-[46svh] md:pb-[7vh] md:pt-[36svh]">
      <div className="grid gap-10 md:grid-cols-2 md:gap-[8vw]">
        <div className="flex flex-col justify-between gap-10">
          <h2 id="contact-title" className="display max-w-[11ch] text-[clamp(2.6rem,5.4vw,5.5rem)]">Got something to build, or break?</h2>
          <ul className="flex flex-wrap gap-x-7 gap-y-3">
            <li><a className="link" href={`mailto:${profile.email}`}>{profile.email}</a></li>
            <li><a className="link" href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a className="link" href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
            <li><a className="link" href={profile.resume} download>Download résumé</a></li>
          </ul>
        </div>
        <form onSubmit={send} className="flex flex-col gap-5 self-end">
          <label className="field">Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
          <label className="field">Your email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          <label className="field">Message<textarea name="message" rows={4} required minLength={10} maxLength={5000} /></label>
          <label className="absolute -left-[9999px]" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className="flex flex-wrap items-center gap-4">
            <Magnetic>
              <button type="submit" className="button-solid" disabled={status.kind === "sending"}>{status.kind === "sending" ? "Sending" : "Send message"}</button>
            </Magnetic>
            <p role="status" className={status.kind === "error" ? "max-w-[36ch] text-hot-soft" : "max-w-[36ch] text-paper"}>{status.text}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
