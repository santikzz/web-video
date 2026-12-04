import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { Landscape, Portrait } from "./Layouts";
import { defaultProps, type Props } from "./types";

const FPS = 30;

// The video lasts as long as the recording, plus a short hold on the last frame.
const fitToRecording: CalculateMetadataFunction<Props> = async ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil((props.duration + 0.5) * FPS)),
});

export const Root: React.FC = () => (
  <>
    <Composition
      id="Landscape"
      component={Landscape}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={300}
      defaultProps={defaultProps}
      calculateMetadata={fitToRecording}
    />
    <Composition
      id="Portrait"
      component={Portrait}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={defaultProps}
      calculateMetadata={fitToRecording}
    />
  </>
);
