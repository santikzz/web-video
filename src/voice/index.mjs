// Narration engines. Every engine writes one audio file per scene; this module caches the file
// by content hash and measures its length, which sets how long the scene stays on screen.
//
// Config (web-video.config.mjs):
//   voice: { provider: "none" }                                   no audio, length estimated from the text
//   voice: { provider: "qwen3", voice: "warm male narrator", lang: "spanish" }  local, Apple Silicon
//   voice: { provider: "command", command: "piper -m es.onnx -f {out}", stdin: true }
//   voice: { provider: { name: "mine", ext: "mp3", synth: async ({ text, out, voice }) => {...} } }
import { createHash } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { audioDuration } from "../ffmpeg.mjs";
import { commandEngine } from "./command.mjs";
import { qwen3Engine } from "./qwen3.mjs";

const WORDS_PER_SECOND = 2.6;

const ENGINES = { qwen3: qwen3Engine, command: commandEngine };

export function estimateSeconds(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return words / WORDS_PER_SECOND + 0.3;
}

export function createVoice(voiceConfig = {}, cacheDir) {
  const { provider = "none", ...options } = voiceConfig;
  if (provider === "none") {
    return { name: "none", say: async (text) => ({ file: null, duration: estimateSeconds(text) }) };
  }
  const engine = typeof provider === "object" ? provider : ENGINES[provider]?.(options);
  if (!engine) throw new Error(`Unknown voice provider "${provider}". Use none, qwen3, command or an engine object.`);

  const dir = path.join(cacheDir, "voice");
  mkdirSync(dir, { recursive: true });

  return {
    name: engine.name,
    async say(text, overrides = {}) {
      const settings = { ...options, ...overrides };
      const key = createHash("sha1")
        .update(JSON.stringify([engine.name, settings.model, settings.voice, settings.lang, settings.speed, text]))
        .digest("hex")
        .slice(0, 16);
      const out = path.join(dir, `${key}.${engine.ext ?? "mp3"}`);
      if (!existsSync(out)) await engine.synth({ text, out, cacheDir, ...settings });
      return { file: out, duration: await audioDuration(out) };
    },
  };
}
