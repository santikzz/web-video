// Recording session: a browser shaped like the target device, a screencast that becomes an mp4,
// scenes that pace the video to the narration, and a timeline of everything that happened.
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { encodeFrames } from "../ffmpeg.mjs";
import { installMocks } from "../mocks/api.mjs";
import { createVoice } from "../voice/index.mjs";
import { faceScan } from "./overlays/face-scan.mjs";
import { imageData } from "./image.mjs";
import { showMail } from "./overlays/mail.mjs";
import { pageInit } from "./page-init.mjs";
import { writeSubtitles } from "../subtitles.mjs";

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));


/**
 * @param {object} cfg       Loaded config (see config.mjs).
 * @param {object} options   {name, camera: {key: file | {file, mode}}, headed, harUpdate}
 */
export async function startSession(cfg, { name, camera = {}, headed = false, harUpdate = false } = {}) {
  const { device } = cfg;
  const frameDir = path.join(cfg.cacheDir, "frames", name);
  rmSync(frameDir, { recursive: true, force: true });
  mkdirSync(frameDir, { recursive: true });

  const browser = await chromium.launch({ headless: !headed });
  const context = await browser.newContext({
    viewport: device.viewport,
    deviceScaleFactor: device.scale,
    isMobile: device.mobile,
    hasTouch: device.mobile,
    userAgent: device.userAgent,
    locale: cfg.locale,
    timezoneId: cfg.timezoneId,
    bypassCSP: true,
    permissions: ["camera", "microphone", "clipboard-read", "clipboard-write"],
  });
  if (cfg.clock) await context.clock.install({ time: new Date(cfg.clock) });

  const cameraImages = Object.fromEntries(
    Object.entries(camera).map(([k, v]) => {
      const spec = typeof v === "string" ? { file: v } : v;
      return [k, { src: imageData(path.resolve(cfg.root, spec.file)), mode: spec.mode ?? "document" }];
    })
  );
  const tap = { enabled: true, size: 46, fill: "rgba(120,130,145,.55)", border: "#fff", ...cfg.tap };
  await context.addInitScript(pageInit, { tap, cameraImages });
  const mockLog = await installMocks(context, cfg, { harUpdate });
  const voice = createVoice(cfg.voice, cfg.cacheDir);

  const frames = [];
  const scenes = [];
  const events = [];
  const pauses = [];
  let page = null;
  let cdp = null;
  let recording = false;
  let startedAt = 0;

  const pausedBefore = (wall) => pauses.reduce((sum, p) => sum + (p.from < wall ? Math.min(p.to, wall) - p.from : 0), 0);
  const videoTime = (wall = Date.now()) => (recording ? (wall - startedAt - pausedBefore(wall)) / 1000 : 0);

  const startCast = () =>
    cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 92,
      maxWidth: device.viewport.width * device.scale,
      maxHeight: device.viewport.height * device.scale,
      everyNthFrame: 1,
    });

  async function attach(next) {
    if (cdp) {
      await cdp.send("Page.stopScreencast").catch(() => {});
      await cdp.detach().catch(() => {});
    }
    page = next;
    page.setDefaultTimeout(cfg.timeout ?? 10000);
    page.on("pageerror", (e) => console.warn(`[page] ${e.message}`));
    const session = await context.newCDPSession(page);
    cdp = session;
    session.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
      await session.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      if (session !== cdp || !recording) return;
      const file = path.join(frameDir, `${String(frames.length).padStart(6, "0")}.jpg`);
      writeFileSync(file, Buffer.from(data, "base64"));
      // A new screencast first sends the last painted frame, stamped with its old paint time.
      const t = Math.min(videoTime(), Math.max(videoTime(metadata.timestamp * 1000), frames.at(-1)?.t ?? 0));
      frames.push({ file, t });
    });
    await page.bringToFront();
    if (recording) await startCast();
  }

  await attach(await context.newPage());

  async function scrollTo(locator) {
    await locator.waitFor({ state: "visible" });
    const moved = await locator.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const inView = r.top >= 70 && r.bottom <= innerHeight - 90;
      if (!inView) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return !inView;
    });
    if (moved) await wait(700);
  }

  async function logTap(locator, type = "tap") {
    const box = await locator.boundingBox().catch(() => null);
    if (box) events.push({ t: videoTime(), type, x: box.x + box.width / 2, y: box.y + box.height / 2, box });
  }

  const h = {
    cfg,
    context,
    voice,
    mockLog,
    get page() {
      return page;
    },
    attach,
    wait,
    scrollTo,

    /** Start the video. Called by goto() on the first navigation when record mode is on. */
    async record() {
      if (recording) return;
      recording = true;
      startedAt = Date.now();
      await startCast();
    },

    /** Run work (narration synthesis, slow setup) without it showing up as dead time in the video. */
    async offCamera(fn) {
      if (!recording) return fn();
      const from = Date.now();
      await cdp.send("Page.stopScreencast").catch(() => {});
      try {
        return await fn();
      } finally {
        pauses.push({ from, to: Date.now() });
        await startCast();
      }
    },

    async goto(url) {
      await page.goto(new URL(url, cfg.baseURL).href);
      await page.waitForLoadState("networkidle").catch(() => {});
      if (h.recordOnLoad) await h.record();
      await wait(1000);
    },

    /**
     * A step of the video. The narration (say) is synthesized first; the scene then lasts at least
     * as long as its audio, so picture and voice stay in sync whatever engine is used.
     *   await h.scene("login", { title: "Sign in", say: "Enter your email..." }, async () => {...})
     */
    async scene(id, opts, fn) {
      const { title = id, say = "", voice: voiceName, tail = 0.35 } = typeof opts === "string" ? { say: opts } : opts;
      const audio = say ? await h.offCamera(() => voice.say(say, voiceName ? { voice: voiceName } : {})) : { file: null, duration: 0 };
      const entry = { id, title, say, start: videoTime(), audio: audio.file, audioDuration: audio.duration };
      scenes.push(entry);
      if (fn) await fn();
      const left = entry.start + audio.duration + (say ? tail : 0) - videoTime();
      if (left > 0) await wait(left * 1000);
      entry.end = videoTime();
    },

    async tap(locator, { after = 650 } = {}) {
      await scrollTo(locator);
      await wait(250);
      await logTap(locator);
      await locator.click();
      await wait(after);
    },

    async type(locator, text, { delay = cfg.typingDelay } = {}) {
      await scrollTo(locator);
      await wait(200);
      await logTap(locator, "type");
      await locator.click();
      await locator.pressSequentially(String(text), { delay });
      await wait(350);
    },

    /** Type only when the field is empty (lookups often fill fields while the flow runs). */
    async fillIfEmpty(locator, text, opts) {
      if (await locator.inputValue()) return;
      await h.type(locator, text, opts);
    },

    /** Open a dropdown or sheet and pick an option by its accessible name. */
    async pick(trigger, option, { search, role = "option" } = {}) {
      await h.tap(trigger, { after: 700 });
      if (search) await h.type(page.getByRole("textbox").last(), search, { delay: 90 });
      const opt = page.getByRole(role, { name: option }).first();
      if (!(await opt.count())) {
        const all = await page.getByRole(role).allInnerTexts();
        throw new Error(`Option ${option} not found. Options: ${all.join(" | ")}`);
      }
      await h.tap(opt, { after: 700 });
    },

    async press(key, { after = 400 } = {}) {
      await page.keyboard.press(key);
      await wait(after);
    },

    async scrollBy(dy, ms = 900) {
      await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), dy);
      await wait(ms);
    },

    /** Scroll a scrollable box (a terms dialog, a list) like a reader would. */
    async scrollInside(locator, { swipes = 2 } = {}) {
      const el = await locator.elementHandle();
      for (let i = 0; i < swipes; i += 1) {
        await el.evaluate((n) => n.scrollBy({ top: n.clientHeight * 0.8, behavior: "smooth" }));
        await wait(900);
      }
      await el.evaluate((n) => n.scrollTo({ top: n.scrollHeight, behavior: "smooth" }));
      await wait(1100);
    },

    /** Upload files through the picker that `zone` opens; falls back to the input itself. */
    async upload(zone, files, { input } = {}) {
      const chooser = page.waitForEvent("filechooser", { timeout: 3000 }).catch(() => null);
      await h.tap(zone, { after: 0 });
      const picked = await chooser;
      const list = [files].flat().map((f) => path.resolve(cfg.root, f));
      if (picked) await picked.setFiles(list);
      else await (input ?? page.locator('input[type="file"]').last()).setInputFiles(list);
      await wait(1200);
    },

    /** Draw a handwritten-looking signature on a canvas. */
    async sign(canvas) {
      await scrollTo(canvas);
      const box = await canvas.boundingBox();
      const first = Array.from({ length: 14 }, (_, i) => [0.1 + 0.04 * (i / 13) ** 1.5, 0.15 + 0.6 * (i / 13)]);
      for (let i = 1; i < 100; i += 1) {
        const t = (i / 99) * Math.PI * 8;
        const r = 0.16 * (0.75 + 0.25 * Math.sin(t * 0.41)) * (1 - i / 220);
        first.push([0.14 + 0.02 * t + 0.03 * Math.sin(t), 0.75 - r * (1 - Math.cos(t))]);
      }
      const under = Array.from({ length: 40 }, (_, i) => [0.06 + 0.86 * (i / 39), 0.9 - 0.12 * (i / 39) ** 2 + 0.03 * Math.sin((i / 39) * Math.PI)]);
      for (const stroke of [first, under]) {
        const pt = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
        await page.mouse.move(...pt(stroke[0]));
        await page.mouse.down();
        for (const p of stroke.slice(1)) {
          await page.mouse.move(...pt(p), { steps: 1 });
          await wait(14);
        }
        await page.mouse.up();
        await wait(250);
      }
      await wait(500);
    },

    /** Choose which camera image the fake camera shows. */
    camera: (key) => page.evaluate((k) => (window.__wvCamera = k), key),

    /** Tap something that opens a new tab and continue the video in that tab. */
    async follow(trigger) {
      const popup = context.waitForEvent("page");
      await h.tap(trigger, { after: 0 });
      await attach(await popup);
      await page.waitForLoadState("networkidle").catch(() => {});
      await wait(800);
    },

    /** Go back to an earlier tab (by index, 0 = first). */
    async switchTo(index) {
      await attach(context.pages()[index]);
      await wait(800);
    },

    /** Start on a blank page, for scenes that begin outside the app (for example in a mail app). */
    async blank() {
      await page.setContent('<html><body style="margin:0;background:#fff"></body></html>');
      if (h.recordOnLoad) await h.record();
    },

    showMail: (mail) => showMail(h, mail),
    faceScan: (opts) => faceScan(h, { ...opts, image: path.resolve(cfg.root, opts.image) }),

    async screenshot(file) {
      await page.screenshot({ path: file });
    },

    /** Stop, encode the mp4 and write the timeline and subtitles. Returns the output paths. */
    async stop({ tail = 1500 } = {}) {
      await wait(tail);
      const end = videoTime();
      if (recording) await cdp.send("Page.stopScreencast").catch(() => {});
      await browser.close();
      if (!frames.length) return null;
      const out = path.join(cfg.outDir, `${name}.mp4`);
      await encodeFrames(frames, end, out, { width: cfg.videoWidth ?? 1080 });
      rmSync(frameDir, { recursive: true, force: true });
      const timeline = {
        name,
        video: path.basename(out),
        duration: end,
        viewport: device.viewport,
        scale: device.scale,
        frame: device.frame,
        scenes,
        events,
      };
      const timelineFile = path.join(cfg.outDir, `${name}.timeline.json`);
      writeFileSync(timelineFile, JSON.stringify(timeline, null, 2));
      writeSubtitles(timeline, cfg.outDir);
      return { video: out, timeline: timelineFile };
    },

    /** Close without encoding (probe mode). */
    async close() {
      await browser.close();
      rmSync(frameDir, { recursive: true, force: true });
    },
  };
  return h;
}
