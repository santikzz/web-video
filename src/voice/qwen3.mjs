// Qwen3-TTS, local on Apple Silicon. Runs qwen3.py with uv, which installs mlx-audio on first use.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./qwen3.py", import.meta.url));

export function qwen3Engine({ voice, lang = "spanish" } = {}) {
  if (!voice) throw new Error('voice.voice is required for provider "qwen3": describe the narrator, for example "warm male narrator, calm pace".');
  if (process.platform !== "darwin" || process.arch !== "arm64") throw new Error('provider "qwen3" needs a Mac with Apple Silicon.');
  return {
    name: "qwen3",
    ext: "wav",
    synth: ({ text, out, cacheDir }) =>
      new Promise((resolve, reject) => {
        const args = ["run", "--quiet", SCRIPT, "--out", out, "--voice", voice, "--lang", lang, "--refs", path.join(cacheDir, "voice-refs")];
        const child = spawn("uv", args, { stdio: ["pipe", "ignore", "pipe"] });
        let err = "";
        child.stderr.on("data", (d) => (err += d));
        child.on("error", (e) => reject(e.code === "ENOENT" ? new Error("uv is not installed. Run: brew install uv") : e));
        child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`Qwen3-TTS failed (${code}): ${err.slice(-500)}`))));
        child.stdin.end(text);
      }),
  };
}
