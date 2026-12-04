import React from "react";
import type { FrameKind } from "../types";

// Generic device frames drawn with CSS. They suggest a phone or a browser without copying any
// real product's artwork. `screen` is the size of the recorded viewport in CSS pixels; `scale`
// turns those pixels into composition pixels.

type FrameSpec = { bezel: number; radius: number; statusBar: number; chrome: number };

const SPECS: Record<FrameKind, FrameSpec> = {
  iphone: { bezel: 13, radius: 56, statusBar: 50, chrome: 0 },
  android: { bezel: 10, radius: 36, statusBar: 32, chrome: 0 },
  browser: { bezel: 0, radius: 12, statusBar: 0, chrome: 44 },
  none: { bezel: 0, radius: 28, statusBar: 0, chrome: 0 },
};

export function frameSize(kind: FrameKind, screen: { width: number; height: number }) {
  const s = SPECS[kind];
  return {
    width: screen.width + s.bezel * 2,
    height: screen.height + s.statusBar + s.chrome + s.bezel * 2,
  };
}

const Signal: React.FC<{ color: string }> = ({ color }) => (
  <svg width="18" height="12" viewBox="0 0 18 12">
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={i * 5} y={9 - i * 3} width="3.4" height={3 + i * 3} rx="1" fill={color} />
    ))}
  </svg>
);

const Wifi: React.FC<{ color: string }> = ({ color }) => (
  <svg width="17" height="12" viewBox="0 0 17 12" fill={color}>
    <path d="M8.5 2.5c2.6 0 5 1 6.8 2.7l1.2-1.3C14.4 1.9 11.6.7 8.5.7S2.6 1.9.5 3.9l1.2 1.3C3.5 3.5 5.9 2.5 8.5 2.5z" />
    <path d="M8.5 6c1.6 0 3 .6 4.1 1.6l1.2-1.3C12.4 5 10.5 4.2 8.5 4.2S4.6 5 3.2 6.3l1.2 1.3C5.5 6.6 6.9 6 8.5 6z" />
    <circle cx="8.5" cy="10" r="1.8" />
  </svg>
);

const Battery: React.FC<{ color: string }> = ({ color }) => (
  <svg width="27" height="13" viewBox="0 0 27 13">
    <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke={color} opacity="0.45" />
    <rect x="2.5" y="2.5" width="17" height="8" rx="2" fill={color} />
    <rect x="24.5" y="4.5" width="1.8" height="4" rx="1" fill={color} opacity="0.45" />
  </svg>
);

const StatusBar: React.FC<{ kind: FrameKind; height: number; time: string }> = ({ kind, height, time }) => {
  const color = "#0b0b0f";
  return (
    <div
      style={{
        height,
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: kind === "iphone" ? "6px 30px 0 34px" : "0 18px",
        fontFamily: "system-ui, Segoe UI, Roboto, sans-serif",
        fontWeight: 600,
        fontSize: kind === "iphone" ? 17 : 14,
        color,
        position: "relative",
      }}
    >
      <span>{time}</span>
      {kind === "iphone" ? (
        <div style={{ position: "absolute", left: "50%", top: 11, translate: "-50% 0", width: 122, height: 36, borderRadius: 20, background: "#000" }} />
      ) : (
        <div style={{ position: "absolute", left: "50%", top: 8, translate: "-50% 0", width: 16, height: 16, borderRadius: 8, background: "#000" }} />
      )}
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <Signal color={color} />
        <Wifi color={color} />
        <Battery color={color} />
      </div>
    </div>
  );
};

const BrowserChrome: React.FC<{ height: number }> = ({ height }) => (
  <div style={{ height, background: "#eef1f5", display: "flex", alignItems: "center", gap: 8, padding: "0 16px", borderBottom: "1px solid #dde2e8" }}>
    {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
      <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
    ))}
    <div style={{ marginLeft: 16, flex: 1, height: 26, borderRadius: 13, background: "#ffffff", border: "1px solid #dde2e8" }} />
  </div>
);

export const DeviceFrame: React.FC<{
  kind: FrameKind;
  screen: { width: number; height: number };
  scale: number;
  statusTime: string;
  children: React.ReactNode;
}> = ({ kind, screen, scale, statusTime, children }) => {
  const s = SPECS[kind];
  const outer = frameSize(kind, screen);
  const isPhone = kind === "iphone" || kind === "android";
  const button = (side: "left" | "right", top: number, height: number) => (
    <div style={{ position: "absolute", [side]: -3, top, width: 4, height, borderRadius: 2, background: "#2b2d31" }} />
  );

  return (
    <div style={{ width: outer.width * scale, height: outer.height * scale, position: "relative" }}>
      <div
        style={{
          width: outer.width,
          height: outer.height,
          scale: String(scale),
          transformOrigin: "0 0",
          position: "absolute",
          left: 0,
          top: 0,
          borderRadius: s.radius + s.bezel,
          background: isPhone ? "#111214" : "#ffffff",
          padding: s.bezel,
          boxShadow: isPhone
            ? "0 0 0 2px #3a3c41, 0 40px 80px rgba(0,0,0,.45)"
            : "0 0 0 1px rgba(0,0,0,.08), 0 30px 60px rgba(0,0,0,.35)",
        }}
      >
        {kind === "iphone" ? (
          <>
            {button("left", 150, 32)}
            {button("left", 205, 62)}
            {button("left", 280, 62)}
            {button("right", 230, 96)}
          </>
        ) : null}
        {kind === "android" ? (
          <>
            {button("right", 170, 60)}
            {button("right", 260, 110)}
          </>
        ) : null}
        <div style={{ width: "100%", height: "100%", borderRadius: s.radius, overflow: "hidden", background: "#ffffff", display: "flex", flexDirection: "column" }}>
          {s.statusBar ? <StatusBar kind={kind} height={s.statusBar} time={statusTime} /> : null}
          {s.chrome ? <BrowserChrome height={s.chrome} /> : null}
          <div style={{ width: screen.width, height: screen.height, position: "relative", overflow: "hidden" }}>{children}</div>
        </div>
      </div>
    </div>
  );
};
