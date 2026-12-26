// Runs the production build in installed Chrome and checks that the site really works.
// Usage: npm run build, then npm run test:browser
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";

const PORT = 3217;
const SITE = `http://localhost:${PORT}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const chrome = ["--use-angle=d3d11", "--ignore-gpu-blocklist"];
// Raised inside React Three Fiber and Rapier, not by this project. Remove once those libraries update.
const UPSTREAM = ["THREE.Clock: This module has been deprecated", "using deprecated parameters for the initialization function"];
let failures = 0;

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  stdio: "ignore",
  env: { ...process.env, RESEND_API_KEY: "", CONTACT_EMAIL: "", CONTACT_FROM_EMAIL: "" },
});

async function visit(browser, name, options, run) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const problems = [];
  const external = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !UPSTREAM.some((known) => m.text().includes(known)) && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(SITE) && external.push(r.url()));
  const check = (label, ok, detail = "") => {
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${label} ${detail}`);
  };
  try {
    if (options.noWebGL)
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return type.startsWith("webgl") ? null : original.call(this, type, ...rest);
        };
      });
    if (options.dropFile) await page.route(options.dropFile, (route) => route.abort());
    await page.goto(SITE, { waitUntil: "load" });
    await run(page, check, problems);
    if (options.dropFile) problems.length = 0; // the browser rightly reports the file this test blocked
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check("no sideways overflow", overflow <= 0, `(${overflow}px)`);
    check("no console errors or warnings", problems.length === 0, [...new Set(problems)].join(" || ").slice(0, 700));
    check("no third-party requests", external.length === 0, external.join(", "));
  } catch (error) {
    check("completed", false, error.message);
  } finally {
    await context.close();
  }
}

const broken = (page) => page.locator("h1").evaluate((el) => Number(el.style.getPropertyValue("--b") || 0));
const settle = (page, test, arg) => page.waitForFunction(test, arg, { timeout: 12000 });
const built = (page) => settle(page, () => document.documentElement.dataset.built === "true" && Math.abs(Number(document.querySelector("h1").style.getPropertyValue("--b") || 0)) < 0.02);
const center = (page, selector) =>
  page.evaluate((s) => {
    const box = document.querySelector(s).getBoundingClientRect();
    window.scrollTo(0, scrollY + box.top + box.height / 2 - innerHeight / 2);
  }, selector);

/** Counts skin-coloured pixels, which only the real photo has on this blue page. */
async function showsPhoto(page) {
  const { data, info } = await sharp(await page.screenshot()).resize(200).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let skin = 0;
  for (let i = 0; i < data.length; i += 3) if (data[i] > 110 && data[i] - data[i + 2] > 25 && data[i] - data[i + 1] < 90) skin++;
  return skin / (info.width * info.height);
}

async function live(page, check) {
  const { width, height } = page.viewportSize();
  await built(page);
  check("portrait builds itself", true, `(${Math.round(await page.evaluate(() => performance.now()))} ms after opening)`);

  await wait(400);
  const skin = await showsPhoto(page);
  check("real photo is shown in colour", skin > 0.03, `(${(skin * 100).toFixed(1)}% of the screen is skin tone)`);

  await page.mouse.move(width * 0.6, height * 0.3);
  await page.mouse.down();
  await wait(700);
  check("press and hold breaks it", (await broken(page)) > 0.7, `(${await broken(page)})`);
  await page.mouse.up();
  await built(page);
  check("letting go rebuilds it", true);

  const hold = page.getByRole("button", { name: "Hold to break it" });
  await hold.focus();
  await page.keyboard.down("Space");
  await wait(600);
  check("keyboard hold breaks it", (await broken(page)) > 0.6);
  await page.keyboard.up("Space");
  await built(page);

  const canvas = page.locator("[data-world-canvas]");
  const frames = [];
  for (const pose of ["hero", "exam", "scan", "tower", "hostel", "contact"]) {
    await center(page, `[data-pose=${pose}]`);
    await wait(700);
    const shot = await canvas.screenshot();
    frames.push(shot.length);
    if (shot.length < 20000) check(`${pose} scene draws`, false, `(${shot.length} bytes)`);
  }
  check("every scene draws a different picture", new Set(frames).size === frames.length);

  await center(page, "[data-pose=exam]");
  await page.getByRole("button", { name: "How ExamCore works" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  check("project details open", await dialog.getByText("Every answer saves on click").isVisible());
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  check("Escape closes details and returns focus", await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "How ExamCore works"));

  await page.evaluate(() => window.scrollTo(0, scrollY + document.querySelector("#skills-title").getBoundingClientRect().bottom));
  const wall = page.locator("[data-throw]");
  await wall.waitFor();
  await wait(1800);
  const before = await wall.screenshot();
  await page.getByRole("button", { name: "Throw one" }).click();
  await wait(900);
  check("throwing moves the wall", !before.equals(await wall.screenshot()));
  await page.getByRole("button", { name: "Rebuild the wall" }).click();
  await wait(900);

  if (width >= 1024) {
    await page.evaluate(() => document.querySelector("#path").scrollIntoView());
    await wait(500);
    const read = () => page.locator("[data-track]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);
    const start = await read();
    await page.evaluate(() => window.scrollBy(0, 900));
    await wait(1100);
    check("timeline slides sideways", (await read()) < start - 300, `(${Math.round(start)} to ${Math.round(await read())}px)`);
  }
  await form(page, check);
}

async function form(page, check) {
  await page.locator("#contact form").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Send message" }).click();
  check("empty form is stopped", await page.locator("input[name=name]").evaluate((el) => el.matches(":invalid") && document.activeElement === el));
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, contentType: "application/json", body: '{"message":"Message sent."}' }));
  await page.getByLabel("Your name").fill("Test Visitor");
  await page.getByLabel("Your email").fill("visitor@example.com");
  await page.getByLabel("Message").fill("Hello, this is only a test message.");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByText("Message sent. I'll reply by email.").waitFor();
  check("form confirms a sent message", true);
}

async function still(page, check) {
  await settle(page, () => document.documentElement.dataset.world === "still");
  await wait(400);
  check("still portrait stands in", (await page.locator(".hero-still").evaluate((el) => getComputedStyle(el).opacity)) === "1");
  check("real photo is shown in colour", (await showsPhoto(page)) > 0.03);
  check("no 3D is loaded", (await page.locator("canvas").count()) === 0);
  await page.locator("[data-pose=exam]").scrollIntoViewIfNeeded();
  check("project pictures show", await page.locator("[data-pose=exam] img.only-still").isVisible());
  check("skills stay readable as text", await page.getByText("Burp Suite, Nmap").isVisible());
  await form(page, check);
}

async function api(check) {
  const post = (body, headers = {}) =>
    fetch(`${SITE}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }).then((r) => r.status);
  const good = { name: "Test Visitor", email: "visitor@example.com", message: "A long enough message." };
  const got = [
    await post(good),
    await post({ ...good, email: "nope" }),
    await post({ ...good, message: "short" }),
    await post("not json"),
    await post(good, { Origin: "https://elsewhere.example" }),
    await post({ ...good, message: "x".repeat(30000) }),
  ];
  check("contact endpoint answers correctly", got.join() === "503,400,400,400,403,413", `(${got.join()})`);
  let last = 0;
  for (let i = 0; i < 6; i++) last = await post(good);
  check("contact endpoint limits repeats", last === 429, `(${last})`);
}

/** GPU-synced speed, with Chrome's own cap lifted so a low battery cannot hide the real number. */
async function speed(browser, label, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  // Without a cap, frames flood the GPU and delay everything else, so wait for it on every frame.
  await page.addInitScript(() => {
    const pixel = new Uint8Array(4);
    const pace = () => {
      const gl = document.querySelector("[data-world-canvas] canvas")?.getContext("webgl2");
      gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (!window.stopPacing) requestAnimationFrame(pace);
    };
    requestAnimationFrame(pace);
  });
  await page.goto(SITE);
  await built(page);
  await settle(page, () => document.querySelector("[data-quality]").dataset.quality !== "starting");
  await wait(1500); // let the glow fade in, so it is part of the measurement
  await page.evaluate(() => (window.stopPacing = true));
  const results = [];
  for (const [name, selector] of [["portrait", "[data-pose=hero]"], ["scanner", "[data-pose=scan]"], ["wall", "[data-throw]"]]) {
    if (name === "wall") {
      await page.evaluate(() => window.scrollTo(0, scrollY + document.querySelector("#skills-title").getBoundingClientRect().bottom));
      await page.locator(selector).waitFor();
      await wait(1000);
    } else await center(page, selector);
    const fps = await page.evaluate(async (wall) => {
      const canvas = document.querySelector(wall ? "[data-throw] canvas" : "[data-world-canvas] canvas");
      const gl = canvas.getContext("webgl2");
      const pixel = new Uint8Array(4);
      const sync = async () => {
        await new Promise(requestAnimationFrame);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      };
      for (let i = 0; i < 30; i++) await sync();
      let frames = 0;
      const start = performance.now();
      while (performance.now() - start < 1500) {
        await sync();
        frames++;
      }
      return Math.round((frames * 1000) / (performance.now() - start));
    }, name === "wall");
    results.push(`${name} ${fps}`);
  }
  console.log(`INFO  ${label} frames per second: ${results.join(", ")} (effects ${await page.locator("[data-quality]").first().getAttribute("data-quality")})`);
  await context.close();
}

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 } },
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};
const log = (label, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  server: ${label} ${detail}`);
};

try {
  for (let i = 0; i < 80; i++) {
    if (await fetch(SITE).then((r) => r.ok, () => false)) break;
    await wait(250);
  }
  const browser = await chromium.launch({ channel: "chrome", args: chrome });
  // 3D runs go one at a time so they do not fight over the graphics chip. The light ones share a slot.
  for (const [name, options] of Object.entries(sizes)) await visit(browser, name, options, live);
  await Promise.all([
    visit(browser, "reduced motion", { ...sizes.desktop, reducedMotion: "reduce" }, still),
    visit(browser, "no WebGL on a phone", { ...sizes.phone, noWebGL: true }, still),
    visit(browser, "3D file fails to load", { ...sizes.desktop, dropFile: "**/portrait.bin" }, still),
    api(log),
  ]);
  await browser.close();
  const uncapped = await chromium.launch({ channel: "chrome", args: [...chrome, "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
  await speed(uncapped, "desktop", sizes.desktop);
  await speed(uncapped, "phone size", sizes.phone);
  await uncapped.close();
} finally {
  server.kill();
}
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
