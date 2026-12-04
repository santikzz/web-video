export type Scene = { id: string; title: string; say: string; start: number; end: number };

export type TapEvent = {
  t: number;
  type: "tap" | "type";
  x: number;
  y: number;
  box?: { x: number; y: number; width: number; height: number };
};

export type Theme = {
  background: string;
  panel: string;
  text: string;
  muted: string;
  accent: string;
  font: string;
};

export type FrameKind = "iphone" | "android" | "browser" | "none";

export type Props = {
  video: string;
  duration: number;
  viewport: { width: number; height: number };
  frame: FrameKind;
  scenes: Scene[];
  events: TapEvent[];
  zoomScale: number;
  audio: { src: string; start: number }[];
  title: string;
  subtitle: string;
  captions: boolean;
  statusTime: string;
  theme: Theme;
};

export const defaultProps: Props = {
  video: "",
  duration: 10,
  viewport: { width: 390, height: 844 },
  frame: "iphone",
  scenes: [],
  events: [],
  zoomScale: 1.3,
  audio: [],
  title: "",
  subtitle: "",
  captions: false,
  statusTime: "9:41",
  theme: {
    background: "#0f172a",
    panel: "#ffffff",
    text: "#0f172a",
    muted: "#64748b",
    accent: "#2563eb",
    font: "Inter, system-ui, Segoe UI, Roboto, sans-serif",
  },
};

export const activeSceneIndex = (scenes: Scene[], time: number) => {
  let index = -1;
  scenes.forEach((s, i) => {
    if (time >= s.start) index = i;
  });
  return index;
};
