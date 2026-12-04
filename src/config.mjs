import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { resolveDevice } from "./devices.mjs";

/**
 * @typedef {object} WebVideoConfig
 * @property {string} baseURL              App URL. Flows call h.goto("/path").
 * @property {string|object} [device]      Preset name (phone, iphone, android, tablet, desktop) or {viewport, scale, mobile, userAgent, frame}.
 * @property {string} [outDir]             Where videos and timelines go. Default "videos".
 * @property {string} [locale]             Browser locale. Default "en-US".
 * @property {string} [timezoneId]         Browser time zone.
 * @property {string|number|Date} [clock]  Freeze the page clock at this time, so dates in the video never change.
 * @property {object} [voice]              See src/voice/index.mjs.
 * @property {object} [mocks]              {api: handler module, har: {file, mode, url}, initScripts: []}.
 * @property {object} [compose]            Defaults for `web-video compose`.
 * @property {number} [typingDelay]        Milliseconds per key. Default 60.
 */

export function defineConfig(config) {
  return config;
}

export async function loadConfig(cwd = process.cwd(), file) {
  const candidates = file ? [file] : ["web-video.config.mjs", "web-video.config.js"];
  for (const name of candidates) {
    const full = path.resolve(cwd, name);
    if (!existsSync(full)) continue;
    const mod = await import(pathToFileURL(full).href);
    return normalize(mod.default ?? mod, path.dirname(full));
  }
  throw new Error(`No web-video.config.mjs found in ${cwd}. Run "web-video init" to create one.`);
}

function normalize(config, root) {
  if (!config.baseURL) throw new Error("web-video.config.mjs: baseURL is required.");
  return {
    root,
    outDir: path.resolve(root, config.outDir ?? "videos"),
    cacheDir: path.resolve(root, ".web-video"),
    locale: "en-US",
    typingDelay: 60,
    voice: { provider: "none" },
    mocks: {},
    compose: {},
    ...config,
    device: resolveDevice(config.device),
  };
}
