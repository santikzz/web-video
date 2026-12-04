import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "./components/Captions";
import { DeviceFrame, frameSize } from "./components/DeviceFrame";
import { Screen } from "./components/Screen";
import { StepPanel } from "./components/StepPanel";
import type { Props } from "./types";

const Narration: React.FC<{ audio: Props["audio"] }> = ({ audio }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {audio.map((a) => (
        <Sequence key={a.src} from={Math.round(a.start * fps)} layout="none">
          <Audio src={staticFile(a.src)} />
        </Sequence>
      ))}
    </>
  );
};

const Device: React.FC<{ props: Props; height: number; maxWidth: number }> = ({ props, height, maxWidth }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = frameSize(props.frame, props.viewport);
  const scale = Math.min(height / size.height, maxWidth / size.width);
  const enter = interpolate(frame, [0, 0.8 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <div style={{ opacity: enter, translate: `0 ${(1 - enter) * 60}px` }}>
      <DeviceFrame kind={props.frame} screen={props.viewport} scale={scale} statusTime={props.statusTime}>
        <Screen src={props.video} width={props.viewport.width} height={props.viewport.height} events={props.events} zoom={props.zoomScale} />
      </DeviceFrame>
    </div>
  );
};

// 1920x1080: steps on the left, the device on the right.
export const Landscape: React.FC<Props> = (props) => {
  const { width, height } = useVideoConfig();
  const desktop = props.frame === "browser";
  const panelWidth = desktop ? width * 0.3 : width * 0.46;
  return (
    <AbsoluteFill style={{ background: props.theme.background, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: desktop ? 60 : 120 }}>
      <StepPanel scenes={props.scenes} title={props.title} subtitle={props.subtitle} theme={props.theme} width={panelWidth} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <Device props={props} height={height * (props.captions ? 0.78 : 0.9)} maxWidth={desktop ? width * 0.58 : width * 0.36} />
        {props.captions ? <Captions scenes={props.scenes} theme={props.theme} fontSize={30} maxWidth={desktop ? width * 0.56 : 700} /> : null}
      </div>
      <Narration audio={props.audio} />
    </AbsoluteFill>
  );
};

// 1080x1920: the device fills the frame; title on top and captions at the bottom when set.
export const Portrait: React.FC<Props> = (props) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const titleIn = interpolate(frame, [0, 0.6 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const reserved = (props.title ? 170 : 60) + (props.captions ? 230 : 60);
  return (
    <AbsoluteFill style={{ background: props.theme.background, alignItems: "center", justifyContent: "center", gap: 36, fontFamily: props.theme.font }}>
      {props.title ? (
        <div style={{ color: props.theme.panel, fontSize: 64, fontWeight: 800, textAlign: "center", opacity: titleIn, maxWidth: width - 160 }}>{props.title}</div>
      ) : null}
      <Device props={props} height={height - reserved} maxWidth={width - 120} />
      {props.captions ? <Captions scenes={props.scenes} theme={props.theme} fontSize={38} maxWidth={width - 160} /> : null}
      <Narration audio={props.audio} />
    </AbsoluteFill>
  );
};
