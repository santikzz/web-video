# web-video

Record scripted demo and tutorial videos of any web app, then turn them into finished videos.

- **Record** a real flow with Playwright, on a phone, tablet or desktop browser. A screencast captures
  sharp frames (up to 3x device scale) and ffmpeg encodes an H.264 mp4.
- **Mock** what cannot run in a recording: the backend (handler module or recorded HAR), the camera,
  a face or liveness check, a mail with a code or an invite link, file pickers, signatures, the clock.
- **Pace** each scene to its narration. Voices run locally: a natural narrator voice designed from a
  description (Qwen3-TTS on Apple Silicon), the macOS voice, any command-line program, or your own function.
- **Compose** with Remotion: landscape with a step panel and a phone or browser frame, or portrait;
  optional captions, tap-zoom camera and voice track.
- **Ship** an agent skill (`skills/web-video/`) so Claude Code (or another agent) can write and record the flows.

| Landscape (steps + phone) | Portrait (Android frame + captions) |
|---|---|
| <img src="docs/landscape.png" width="560"> | <img src="docs/portrait.png" width="200"> |

```
flow (Playwright) ──► videos/<name>.mp4 + timeline.json + .srt/.vtt + script.md
                                   │
                                   └──► Remotion ──► <name>.landscape.mp4 / <name>.portrait.mp4
```

## Install

Requirements: Node.js 20+ and ffmpeg. On macOS: `brew install node ffmpeg uv` (`uv` only for the
natural voice).

```bash
git clone https://github.com/santikzz/web-video-skill.git
cd web-video-skill
./install.sh
```

`install.sh` installs the dependencies, makes `web-video` a global command (`npm link`) and links
`skills/web-video` into `~/.claude/skills/`. Both point to this folder, so a `git pull` updates the CLI
and the skill. To remove: `npm unlink -g web-video && rm ~/.claude/skills/web-video`.

## Quick start

```bash
mkdir my-demo && cd my-demo
web-video init                       # config, an example flow and a mock handler
# edit web-video.config.mjs (baseURL, device) and flows/example.mjs
web-video probe flows/example.mjs    # run, print what is on screen, save a screenshot
web-video record flows/example.mjs   # videos/example.mp4 + timeline, subtitles, script
web-video review example             # contact sheet to check the recording
web-video compose example --layout landscape --frame iphone --zoom
```

Try the examples:

```bash
cd examples/signup && web-video make flows/signup.mjs   # offline mobile sign-up, mail code, ID photo, face check
cd examples/todomvc && web-video make flows/todos.mjs   # public TodoMVC on a desktop browser
cd examples/signup && web-video make flows/signup.mjs --name signup-voice --config qwen3.config.mjs   # narrated, Mac with Apple Silicon
```

## A flow

```js
export const meta = { name: "signup", camera: { card: "assets/id-card.svg" } };

export default async function flow(h) {
  await h.goto("/");
  await h.scene("email", { title: "Enter your email", say: "Enter your email and tap Continue." }, async () => {
    await h.type(h.page.getByLabel("Email"), "ana@example.com");
    await h.tap(h.page.getByRole("button", { name: "Continue" }));
  });
  await h.scene("code", { title: "Confirm the code", say: "Open the email and type the code." }, async () => {
    await h.showMail({ from: "Northwind Bank", to: "ana@example.com", subject: "Your code", html: "<p>482915</p>" });
    await h.type(h.page.getByLabel("Digit 1"), "482915");
  });
}
```

Full API: [skills/web-video/references/flow-api.md](skills/web-video/references/flow-api.md).

## Commands

| Command | Output |
|---|---|
| `web-video init` | `web-video.config.mjs`, `flows/example.mjs`, `mocks/api.mjs` |
| `web-video probe <flow> [--until <scene>]` | Controls on screen, `.web-video/probe.png`, unhandled mock calls |
| `web-video record <flow> [--headed] [--har-update]` | `videos/<name>.mp4`, `.timeline.json`, `.srt`, `.vtt`, `.script.md` |
| `web-video review <name> [--every 2]` | `.web-video/review/<name>.png` contact sheet |
| `web-video compose <name> [--layout] [--frame] [--captions] [--zoom] [--title] [--studio]` | `videos/<name>.<layout>.mp4` |
| `web-video make <flow>` | record + compose |
| `web-video say "<text>"` | Test the voice engine |

## Voice

Off by default (`provider: "none"`): scenes are paced from the text length and the script is written
for a voice actor or a TTS tool. For a natural narrator on a Mac with Apple Silicon, describe the voice:

```js
voice: {
  provider: "qwen3",
  voice: "Male narrator from Buenos Aires, about 35, warm and clear voice, calm pace, friendly guide tone",
  lang: "spanish",
}
```

[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) runs locally through mlx-audio; the first run
downloads about 9 GB of models. The voice is designed from the description, not copied from a person.
Other engines (macOS `say`, any CLI, your own function):
[skills/web-video/references/voice.md](skills/web-video/references/voice.md).

## Prior art

Ideas taken from these projects; thanks to their authors:

- [argo](https://github.com/shreyaskarnik/argo): narration-first timing, pluggable TTS engines, subtitles from scene marks.
- [AiEmcee](https://github.com/mrigankad/AiEmcee): "audio is the metronome", CDP screencast at real timestamps.
- [showpilot](https://github.com/vijaykumargowdakk/showpilot): timeline of events, grouping taps into camera shots.
- [programatic-demo](https://github.com/lukeharwood11/programatic-demo): Screen Studio-style zoom easing in Remotion.

## Licenses

MIT for this repository. Remotion has its own license: free for individuals and companies of up to
3 people, a company license for larger teams (https://www.remotion.dev/license). The recording part does
not use Remotion. Qwen3-TTS and mlx-audio are Apache 2.0 and MIT.

The example face and ID card are drawings made for this repository. Do not record real people's data.
