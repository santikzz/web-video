import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { activeSceneIndex, type Scene, type Theme } from "../types";

// Burned-in captions: the narration of the current scene in a solid box.
export const Captions: React.FC<{ scenes: Scene[]; theme: Theme; fontSize: number; maxWidth: number }> = ({ scenes, theme, fontSize, maxWidth }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = activeSceneIndex(scenes, frame / fps);
  const scene = scenes[i];
  if (!scene?.say) return null;
  const opacity = interpolate(frame, [scene.start * fps, (scene.start + 0.3) * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  return (
    <div
      style={{
        maxWidth,
        opacity,
        background: theme.text,
        color: theme.panel,
        fontFamily: theme.font,
        fontSize,
        lineHeight: 1.3,
        padding: "18px 28px",
        borderRadius: 18,
        textAlign: "center",
      }}
    >
      {scene.say}
    </div>
  );
};
