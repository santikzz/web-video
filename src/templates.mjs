// Files written by `web-video init`.

const config = `/** @type {import("web-video").WebVideoConfig} */
export default {
  // The app to record. Use a local or staging build, never production with real data.
  baseURL: "http://localhost:3000",

  // phone | iphone | android | tablet | desktop, or { viewport, scale, mobile, userAgent, frame }
  device: "iphone",
  locale: "en-US",
  // Freeze the clock so dates and times in the video never change between recordings.
  clock: "2026-01-15T10:30:00",

  // Narration. "none" writes no audio and estimates each scene's length from its text.
  // Natural voice, local on a Mac with Apple Silicon (needs uv: brew install uv):
  //   voice: { provider: "qwen3", voice: "Warm, friendly male narrator in his thirties, calm pace", lang: "english" },
  // Built-in macOS voice, no install:
  //   voice: { provider: "command", command: "say -f - -o {out} --file-format=WAVE --data-format=LEI16@22050", ext: "wav" },
  voice: { provider: "none" },

  // Fake backend: answers calls under these paths, so no real data shows up in the video.
  mocks: {
    api: "./mocks/api.mjs",
    match: ["/api/"],
  },

  // Defaults for "web-video compose".
  compose: {
    layout: "landscape",
    title: "How to get started",
    theme: { background: "#0f172a", accent: "#2563eb" },
  },
};
`;

const flow = `// One flow = one video. Each scene has a title (step panel) and a narration line (say).
// The scene lasts at least as long as its narration, so voice and picture stay in sync.

export const meta = {
  name: "example",
  // Images the fake camera can show: h.camera("card") switches to one.
  // camera: { card: "assets/id-card.jpg", face: { file: "assets/face.jpg", mode: "cover" } },
};

export default async function flow(h) {
  await h.goto("/");

  await h.scene("welcome", { title: "Open the app", say: "Open the app and tap Get started." }, async () => {
    // await h.tap(h.page.getByRole("button", { name: "Get started" }));
  });

  await h.scene("form", { title: "Fill in your details", say: "Enter your email. We send you a code." }, async () => {
    // await h.type(h.page.getByLabel("Email"), "ana@example.com");
    // await h.tap(h.page.getByRole("button", { name: "Continue" }));
  });
}
`;

const api = `// Fake backend. Return [status, json], {status, json | body, headers}, or null when not handled.
// State lives in this closure and resets on every recording.

export default function createHandler() {
  const users = {};

  return ({ method, path, body }) => {
    if (method === "POST" && path === "/api/login") {
      users[body.email] = { email: body.email };
      return [200, { ok: true, token: "demo-token" }];
    }
    if (path === "/api/me") return [200, { name: "Ana Example", email: "ana@example.com" }];
    return null;
  };
}
`;

export const TEMPLATES = {
  "web-video.config.mjs": config,
  "flows/example.mjs": flow,
  "mocks/api.mjs": api,
};
