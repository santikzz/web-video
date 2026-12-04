import { Video } from "@remotion/media";
import React from "react";
import { Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { TapEvent } from "../types";

// The recording, with an optional "camera": it zooms in where the user taps and eases back out.
// Taps close in time form one shot (idea from showpilot / programatic-demo), so the camera pans
// between them instead of bouncing in and out.

const GROUP_GAP = 1.6;
const LEAD = 0.45;
const HOLD = 1.4;
const MOVE = 0.55;

type Key = { t: number; s: number; x: number; y: number };

function cameraKeys(events: TapEvent[], w: number, h: number, zoom: number): Key[] {
  const base = (t: number): Key => ({ t, s: 1, x: w / 2, y: h / 2 });
  const keys: Key[] = [base(0)];
  let i = 0;
  while (i < events.length) {
    let j = i;
    while (j + 1 < events.length && events[j + 1].t - events[j].t < GROUP_GAP) j += 1;
    const group = events.slice(i, j + 1);
    const start = Math.max(keys[keys.length - 1].t + 0.05, group[0].t - LEAD - MOVE);
    keys.push(base(start));
    for (const e of group) keys.push({ t: Math.max(start + MOVE, e.t - LEAD), s: zoom, x: e.x, y: e.y });
    const end = group[group.length - 1].t + HOLD;
    keys.push({ ...keys[keys.length - 1], t: end });
    keys.push(base(end + MOVE));
    i = j + 1;
  }
  return keys;
}

function poseAt(keys: Key[], t: number, w: number, h: number) {
  const ease = Easing.bezier(0.2, 0.2, 0.15, 1);
  for (let k = keys.length - 1; k >= 0; k -= 1) {
    if (t < keys[k].t) continue;
    const a = keys[k];
    const b = keys[k + 1];
    if (!b) return a;
    const p = interpolate(t, [a.t, b.t], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
    const s = a.s + (b.s - a.s) * p;
    // keep the zoomed screen inside its box
    const clamp = (v: number, size: number) => Math.min(size - size / (2 * s), Math.max(size / (2 * s), v));
    return { t, s, x: clamp(a.x + (b.x - a.x) * p, w), y: clamp(a.y + (b.y - a.y) * p, h) };
  }
  return keys[0];
}

export const Screen: React.FC<{ src: string; width: number; height: number; events: TapEvent[]; zoom: number }> = ({ src, width, height, events, zoom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const keys = React.useMemo(() => cameraKeys(events, width, height, zoom), [events, width, height, zoom]);
  const pose = events.length ? poseAt(keys, frame / fps, width, height) : { s: 1, x: width / 2, y: height / 2 };

  return (
    <div
      style={{
        width,
        height,
        scale: String(pose.s),
        translate: `${(width / 2 - pose.x) * pose.s}px ${(height / 2 - pose.y) * pose.s}px`,
        transformOrigin: "50% 50%",
      }}
    >
      <Video src={staticFile(src)} muted style={{ width, height, objectFit: "fill" }} />
    </div>
  );
};
