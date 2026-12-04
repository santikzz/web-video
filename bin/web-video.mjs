#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { compose } from "../src/compose.mjs";
import { loadConfig } from "../src/config.mjs";
import { contactSheet, mediaDuration } from "../src/ffmpeg.mjs";
import { scrubHar } from "../src/mocks/api.mjs";
import { describePage } from "../src/probe.mjs";
import { startSession } from "../src/recorder/session.mjs";
import { createVoice } from "../src/voice/index.mjs";
import { TEMPLATES } from "../src/templates.mjs";

const HELP = `web-video <command>

  init                       Create web-video.config.mjs, flows/example.mjs and mocks/api.mjs here
  probe <flow> [--until N]   Run the flow up to scene N (number or id), print the screen, save a screenshot
  record <flow>              Record videos/<name>.mp4 + timeline, .srt, .vtt and script
  review <name>              Contact sheet of a recording (one thumbnail every --every seconds)
  compose <name>             Render the final video with Remotion (--layout landscape|portrait)
  make <flow>                record + compose
  say "<text>"               Test the voice engine with one line

Options:
  --config <file>    Config file (default web-video.config.mjs)
  --name <name>      Output name (default: the flow file name)
  --headed           Show the browser while recording
  --har-update       Record API responses into mocks.har.file from the real backend
  --layout <l>       landscape (phone on the right, steps on the left) or portrait
  --frame <f>        iphone, android, browser or none
  --captions         Burn the narration in as captions
  --zoom             Zoom the screen in on each tap
  --title <text>     Title for the step panel
  --studio           Open Remotion Studio instead of rendering
  --every <sec>      Review: seconds between thumbnails (default 2)
`;

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string" },
    name: { type: "string" },
    until: { type: "string" },
    headed: { type: "boolean", default: false },
    "har-update": { type: "boolean", default: false },
    layout: { type: "string" },
    frame: { type: "string" },
    captions: { type: "boolean" },
    zoom: { type: "boolean" },
    title: { type: "string" },
    subtitle: { type: "string" },
    studio: { type: "boolean", default: false },
    every: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

const [command, target] = positionals;

class StopProbe extends Error {}

async function loadFlow(cfg, file) {
  if (!file) throw new Error("Give the flow file, for example: web-video record flows/signup.mjs");
  const full = path.resolve(cfg.root, file);
  const mod = await import(pathToFileURL(full).href);
  const run = mod.default ?? mod.run;
  if (typeof run !== "function") throw new Error(`${file} must export a default async function (h) => {...}`);
  return { run, meta: mod.meta ?? {}, name: opts.name ?? mod.meta?.name ?? path.basename(file, path.extname(file)) };
}

async function record(cfg, file) {
  const flow = await loadFlow(cfg, file);
  const h = await startSession(cfg, { name: flow.name, camera: flow.meta.camera, headed: opts.headed, harUpdate: opts["har-update"] });
  h.recordOnLoad = true;
  try {
    await flow.run(h);
  } catch (e) {
    mkdirSync(cfg.cacheDir, { recursive: true });
    const shot = path.join(cfg.cacheDir, `FAILED-${flow.name}.png`);
    await h.screenshot(shot).catch(() => {});
    await h.close();
    throw new Error(`${e.message}\nScreenshot: ${shot}`);
  }
  const out = await h.stop();
  if (opts["har-update"] && cfg.mocks.har?.file) scrubHar(path.resolve(cfg.root, cfg.mocks.har.file), cfg.mocks.scrub);
  if (!out) throw new Error("Nothing was recorded. Does the flow call h.goto() or h.blank()?");
  console.log(`video     ${out.video} (${(await mediaDuration(out.video)).toFixed(1)}s)`);
  console.log(`timeline  ${out.timeline}`);
  return flow.name;
}

async function probe(cfg, file) {
  const flow = await loadFlow(cfg, file);
  const h = await startSession(cfg, { name: `probe-${flow.name}`, camera: flow.meta.camera, headed: opts.headed });
  const until = opts.until;
  let index = 0;
  const scene = h.scene;
  h.scene = async (id, o, fn) => {
    index += 1;
    if (until && (String(index) === until || id === until)) throw new StopProbe(`stopped before scene ${index} (${id})`);
    return scene(id, o, fn);
  };
  try {
    await flow.run(h);
    console.log("flow finished");
  } catch (e) {
    console.log(e instanceof StopProbe ? e.message : `FAILED: ${e.message.split("\n").slice(0, 6).join("\n")}`);
  }
  mkdirSync(cfg.cacheDir, { recursive: true });
  const shot = path.join(cfg.cacheDir, "probe.png");
  await h.screenshot(shot).catch(() => {});
  console.log(`\nurl  ${h.page.url()}\nshot ${shot}\n`);
  console.log(await describePage(h.page).catch(() => ""));
  const unhandled = h.mockLog.filter((l) => l.status === "UNHANDLED");
  if (unhandled.length) console.log(`\nunhandled mock calls:\n${unhandled.map((l) => `  ${l.method} ${l.path}`).join("\n")}`);
  await h.close();
}

async function review(cfg, name) {
  const video = existsSync(name) ? name : path.join(cfg.outDir, `${name}.mp4`);
  const every = Number(opts.every ?? 2);
  mkdirSync(path.join(cfg.cacheDir, "review"), { recursive: true });
  const out = path.join(cfg.cacheDir, "review", `${path.basename(video, ".mp4")}.png`);
  const { count } = await contactSheet(video, out, { every });
  console.log(`${out}\n${count} thumbnails, left to right, top to bottom, one every ${every}s.`);
}

function init() {
  for (const [file, content] of Object.entries(TEMPLATES)) {
    if (existsSync(file)) {
      console.log(`skip    ${file} (exists)`);
      continue;
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`create  ${file}`);
  }
  console.log("\nNext: set baseURL in web-video.config.mjs, then run: web-video probe flows/example.mjs");
}

const composeOptions = () =>
  Object.fromEntries(
    Object.entries({ layout: opts.layout, frame: opts.frame, captions: opts.captions, zoom: opts.zoom, title: opts.title, subtitle: opts.subtitle, studio: opts.studio }).filter(
      ([, v]) => v !== undefined
    )
  );

async function main() {
  if (!command || opts.help) return console.log(HELP);
  if (command === "init") return init();
  const cfg = await loadConfig(process.cwd(), opts.config);
  if (command === "probe") return probe(cfg, target);
  if (command === "record") return record(cfg, target);
  if (command === "review") return review(cfg, target);
  if (command === "compose") return console.log(`video ${await compose(cfg, target, composeOptions())}`);
  if (command === "make") {
    const name = await record(cfg, target);
    return console.log(`video ${await compose(cfg, name, composeOptions())}`);
  }
  if (command === "say") {
    const voice = createVoice(cfg.voice, cfg.cacheDir);
    const out = await voice.say(target ?? "This is a test of the narration voice.");
    return console.log(`${voice.name}: ${out.file ?? "(no audio, provider none)"} ${out.duration.toFixed(2)}s`);
  }
  console.log(HELP);
  process.exitCode = 1;
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
