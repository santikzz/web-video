// Turn a recording (mp4 + timeline) into a finished video with Remotion: device frame, step panel,
// narration track, optional captions and zoom. The Remotion project lives in ../remotion.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REMOTION_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "remotion");
const COMPOSITIONS = { portrait: "Portrait", landscape: "Landscape" };

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`))));
  });
}

export async function ensureRemotion() {
  if (existsSync(path.join(REMOTION_DIR, "node_modules", "remotion"))) return;
  console.log("Installing the Remotion project dependencies (first run only)...");
  await run("npm", ["install", "--no-audit", "--no-fund"], REMOTION_DIR);
}

/**
 * @param {object} cfg       Loaded config.
 * @param {string} name      Recording name (videos/<name>.mp4 and <name>.timeline.json).
 * @param {object} options   {layout, frame, out, captions, zoom, title, subtitle, theme, studio}
 */
export async function compose(cfg, name, options = {}) {
  const timeline = JSON.parse(readFileSync(path.join(cfg.outDir, `${name}.timeline.json`), "utf8"));
  const settings = { layout: "landscape", captions: false, zoom: false, ...cfg.compose, ...options };
  const composition = COMPOSITIONS[settings.layout];
  if (!composition) throw new Error(`Unknown layout "${settings.layout}". Use portrait or landscape.`);

  await ensureRemotion();
  const job = `jobs/${name}`;
  const jobDir = path.join(REMOTION_DIR, "public", job);
  rmSync(jobDir, { recursive: true, force: true });
  mkdirSync(jobDir, { recursive: true });
  copyFileSync(path.join(cfg.outDir, timeline.video), path.join(jobDir, "video.mp4"));

  const audio = timeline.scenes
    .filter((s) => s.audio)
    .map((s, i) => {
      const file = `${String(i).padStart(3, "0")}${path.extname(s.audio)}`;
      copyFileSync(s.audio, path.join(jobDir, file));
      return { src: `${job}/${file}`, start: s.start };
    });

  const props = {
    video: `${job}/video.mp4`,
    duration: timeline.duration,
    viewport: timeline.viewport,
    frame: settings.frame ?? timeline.frame ?? "iphone",
    scenes: timeline.scenes.map(({ id, title, say, start, end }) => ({ id, title, say, start, end: end ?? start })),
    events: settings.zoom ? timeline.events : [],
    zoomScale: typeof settings.zoom === "number" ? settings.zoom : 1.3,
    audio,
    title: settings.title ?? "",
    subtitle: settings.subtitle ?? "",
    captions: Boolean(settings.captions),
    statusTime: settings.statusTime ?? "9:41",
    theme: {
      background: "#0f172a",
      panel: "#ffffff",
      text: "#0f172a",
      muted: "#64748b",
      accent: "#2563eb",
      font: "Inter, system-ui, Segoe UI, Roboto, sans-serif",
      ...settings.theme,
    },
  };
  const propsFile = path.join(jobDir, "props.json");
  writeFileSync(propsFile, JSON.stringify(props, null, 2));

  if (settings.studio) {
    await run("npx", ["remotion", "studio", "src/index.ts", `--props=${propsFile}`], REMOTION_DIR);
    return null;
  }
  const out = path.resolve(settings.out ?? path.join(cfg.outDir, `${name}.${settings.layout}.mp4`));
  await run("npx", ["remotion", "render", "src/index.ts", composition, out, `--props=${propsFile}`, "--codec=h264", "--crf=18"], REMOTION_DIR);
  return out;
}
