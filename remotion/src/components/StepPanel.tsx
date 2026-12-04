import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { activeSceneIndex, type Scene, type Theme } from "../types";

// Left panel of the landscape layout: the title, then one line per step. Each step slides in when
// its scene starts; the current step shows its narration as a description. Older steps scroll up
// when the list gets long.

const VISIBLE = 5;
const ITEM = 96;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const fade = (frame: number, from: number, fps: number) =>
  interpolate(frame, [from, from + 0.5 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

export const StepPanel: React.FC<{ scenes: Scene[]; title: string; subtitle: string; theme: Theme; width: number }> = ({
  scenes,
  title,
  subtitle,
  theme,
  width,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const active = activeSceneIndex(scenes, time);
  const steps = scenes.filter((s) => s.title);

  const offsetFor = (i: number) => Math.max(0, i - (VISIBLE - 1)) * ITEM;
  const prev = active > 0 ? offsetFor(active - 1) : 0;
  const offset = active >= 0 ? prev + (offsetFor(active) - prev) * fade(frame, scenes[active].start * fps, fps) : 0;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 40, fontFamily: theme.font, color: theme.panel }}>
      {title ? (
        <div style={{ opacity: fade(frame, 0, fps), translate: `0 ${(1 - fade(frame, 0, fps)) * 24}px` }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1.5 }}>{title}</div>
          {subtitle ? <div style={{ fontSize: 34, marginTop: 18, opacity: 0.7 }}>{subtitle}</div> : null}
        </div>
      ) : null}
      <div style={{ height: VISIBLE * ITEM + 150, overflow: "hidden", position: "relative" }}>
        <div style={{ translate: `0 ${-offset}px` }}>
          {steps.map((s, i) => {
            const shown = fade(frame, s.start * fps, fps);
            const isActive = i === active;
            const done = i < active;
            return (
              <div
                key={s.id}
                style={{
                  minHeight: ITEM,
                  display: "flex",
                  gap: 24,
                  alignItems: "flex-start",
                  opacity: shown * (isActive ? 1 : 0.55),
                  translate: `${(1 - shown) * -40}px 0`,
                }}
              >
                <div
                  style={{
                    flex: "none",
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 28,
                    fontWeight: 700,
                    background: isActive ? theme.accent : "transparent",
                    border: isActive ? "none" : `3px solid ${theme.panel}`,
                    color: theme.panel,
                  }}
                >
                  {done ? "✓" : i + 1}
                </div>
                <div style={{ paddingTop: 6 }}>
                  <div style={{ fontSize: 40, fontWeight: isActive ? 750 : 500, lineHeight: 1.15 }}>{s.title}</div>
                  {isActive && s.say ? (
                    <div
                      style={{
                        fontSize: 30,
                        lineHeight: 1.35,
                        marginTop: 12,
                        maxWidth: width - 90,
                        opacity: fade(frame, (s.start + 0.25) * fps, fps) * 0.8,
                      }}
                    >
                      {s.say}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
