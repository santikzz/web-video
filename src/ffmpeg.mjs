import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export async function ffmpeg(args) {
  try {
    await run("ffmpeg", ["-y", "-loglevel", "error", ...args], { maxBuffer: 1 << 26 });
  } catch (e) {
    if (e.code === "ENOENT") throw new Error("ffmpeg not found. Install it and add it to PATH.");
    throw new Error(`ffmpeg failed: ${(e.stderr || e.message).slice(-500)}`);
  }
}

export async function mediaDuration(file) {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(stdout.trim());
}

export const audioDuration = mediaDuration;

// frames: [{ file, t }] with t in video seconds. Each frame lasts until the next one.
export async function encodeFrames(frames, end, out, { width = 1080, fps = 30 } = {}) {
  if (!frames.length) throw new Error("No frames were captured.");
  const dir = path.dirname(frames[0].file);
  const lines = ["ffconcat version 1.0"];
  frames.forEach((f, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(end, f.t + 0.5);
    lines.push(`file '${f.file.replace(/\\/g, "/")}'`, `duration ${Math.max(0.001, next - f.t).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1).file.replace(/\\/g, "/")}'`);
  const list = path.join(dir, "frames.txt");
  writeFileSync(list, lines.join("\n") + "\n");
  mkdirSync(path.dirname(out), { recursive: true });
  await ffmpeg([
    "-f", "concat", "-safe", "0", "-i", list,
    // the closing concat entry repeats the last frame's duration; cut at the real end
    "-t", Math.max(end, frames.at(-1).t + 0.5).toFixed(3),
    "-vf", `scale=${width}:-2:flags=lanczos,fps=${fps}`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    out,
  ]);
}

// One image with a thumbnail every `every` seconds, for a quick visual review.
export async function contactSheet(video, out, { every = 2, columns = 8, width = 220 } = {}) {
  const duration = await mediaDuration(video);
  const count = Math.max(1, Math.floor(duration / every));
  const rows = Math.ceil(count / columns);
  await ffmpeg(["-i", video, "-vf", `fps=1/${every},scale=${width}:-1,tile=${columns}x${rows}:padding=4:color=white`, "-frames:v", "1", out]);
  return { count, every };
}
