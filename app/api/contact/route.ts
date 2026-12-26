import { NextResponse } from "next/server";

const MAX_BYTES = 24_000;
const WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map<string, { count: number; expires: number }>();
const reply = (message: string, status: number) => NextResponse.json({ message }, { status });
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

function tooMany(key: string) {
  const now = Date.now();
  for (const [ip, item] of attempts) if (item.expires <= now) attempts.delete(ip);
  const entry = attempts.get(key) ?? { count: 0, expires: now + WINDOW_MS };
  entry.count++;
  attempts.set(key, entry);
  return entry.count > 5 || attempts.size > 10_000;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply("This form only works from the portfolio itself.", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return reply("That message is too long. Keep it under 5,000 characters.", 413);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BYTES) return reply("That message is too long. Keep it under 5,000 characters.", 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Error("Not an object");
  } catch {
    return reply("The form data could not be read. Reload the page and try again.", 400);
  }
  // Hidden field that only bots fill in.
  if (body.website) return reply("Message sent.", 200);

  const name = text(body.name);
  const email = text(body.email);
  const message = text(body.message);
  if (name.length < 2 || name.length > 100 || /[\r\n]/.test(name)) return reply("Enter a name between 2 and 100 characters.", 400);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply("Enter a valid email address.", 400);
  if (message.length < 10 || message.length > 5000) return reply("Write a message between 10 and 5,000 characters.", 400);
  if (tooMany((request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim())) return reply("That's a lot of messages. Try again in ten minutes.", 429);

  const { RESEND_API_KEY: key, CONTACT_EMAIL: to, CONTACT_FROM_EMAIL: from } = process.env;
  if (!key || !to || !from) return reply("Email delivery is not set up.", 503);
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: email, subject: `Portfolio message from ${name}`, text: `${message}\n\n${name}\n${email}` }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? reply("Message sent.", 200) : reply("The message could not be delivered. Email me directly instead.", 502);
  } catch {
    return reply("The message could not be delivered. Email me directly instead.", 502);
  }
}
