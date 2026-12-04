import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { cues, writeSubtitles } from "../src/subtitles.mjs";
import { estimateSeconds, createVoice } from "../src/voice/index.mjs";
import { resolveDevice } from "../src/devices.mjs";

const timeline = {
  name: "demo",
  scenes: [
    { id: "a", title: "First", say: "Hello there.", start: 0.5, end: 3.2, audioDuration: 2.1 },
    { id: "b", title: "Silent", say: "", start: 3.2, end: 4 },
    { id: "c", title: "Last", say: "Bye.", start: 61.25, end: 63.5, audioDuration: 0.8 },
  ],
};

test("cues skip silent scenes and keep a minimum length", () => {
  const list = cues(timeline);
  assert.equal(list.length, 2);
  assert.equal(list[1].end, 62.75);
});

test("srt and vtt use the right time formats", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "wv-"));
  writeSubtitles(timeline, dir);
  const srt = readFileSync(path.join(dir, "demo.srt"), "utf8");
  const vtt = readFileSync(path.join(dir, "demo.vtt"), "utf8");
  assert.match(srt, /00:01:01,250 --> 00:01:02,750\nBye\./);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:00\.500 --> 00:00:02\.600/);
});

test("the none engine estimates length from the words", async () => {
  const voice = createVoice({ provider: "none" }, os.tmpdir());
  const out = await voice.say("one two three four five six seven eight nine ten eleven twelve thirteen");
  assert.equal(out.file, null);
  assert.equal(out.duration, estimateSeconds("one two three four five six seven eight nine ten eleven twelve thirteen"));
  assert.ok(out.duration > 5 && out.duration < 5.5);
});

test("devices resolve presets and reject unknown names", () => {
  assert.equal(resolveDevice("iphone").frame, "iphone");
  assert.equal(resolveDevice({ viewport: { width: 360, height: 800 } }).scale, 3);
  assert.throws(() => resolveDevice("fridge"), /Unknown device/);
});
