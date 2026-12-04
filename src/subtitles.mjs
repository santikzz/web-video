// Subtitles and a narration script from the timeline. Times are exact: they come from the recording.
import { writeFileSync } from "node:fs";
import path from "node:path";

const pad = (n, w = 2) => String(n).padStart(w, "0");

function stamp(sec, sep) {
  const ms = Math.round(sec * 1000);
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}${sep}${pad(ms % 1000, 3)}`;
}

const mmss = (sec) => `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;

export function cues(timeline) {
  return timeline.scenes
    .filter((s) => s.say)
    .map((s) => ({ start: s.start, end: Math.min(s.end ?? s.start + s.audioDuration, s.start + Math.max(s.audioDuration, 1.5)), text: s.say }));
}

export function writeSubtitles(timeline, dir) {
  const list = cues(timeline);
  const srt = list.map((c, i) => `${i + 1}\n${stamp(c.start, ",")} --> ${stamp(c.end, ",")}\n${c.text}\n`).join("\n");
  const vtt = "WEBVTT\n\n" + list.map((c) => `${stamp(c.start, ".")} --> ${stamp(c.end, ".")}\n${c.text}\n`).join("\n");
  const script = [
    `# ${timeline.name}`,
    "",
    "| Time | Scene | Narration |",
    "|---|---|---|",
    ...timeline.scenes.map((s) => `| ${mmss(s.start)}–${mmss(s.end ?? s.start)} | ${s.title} | ${s.say || ""} |`),
    "",
    "Narration only, one scene per paragraph (for a TTS tool or a voice actor):",
    "",
    ...timeline.scenes.filter((s) => s.say).flatMap((s) => [s.say, ""]),
  ].join("\n");
  writeFileSync(path.join(dir, `${timeline.name}.srt`), srt);
  writeFileSync(path.join(dir, `${timeline.name}.vtt`), vtt);
  writeFileSync(path.join(dir, `${timeline.name}.script.md`), script);
}
