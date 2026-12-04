---
name: web-video
description: Record scripted demo, tutorial and walkthrough videos of any web app or mobile web flow with Playwright, mock what cannot run (backend, camera, face check, mail), pace scenes to narration, and compose the result with Remotion (phone or browser frame, step panel, captions, voice). Use when the user asks for a demo video, a product tour, a tutorial or "how to" video, an onboarding guide video, a screen recording of a flow, or a video for a phone mock-up.
---

# web-video

Turn a user flow into a finished video: a Playwright flow records the app, a timeline records every
scene and tap, and Remotion composes the final video. The CLI is `web-video`. If the command is missing, clone
`https://github.com/santikzz/web-video-skill` and run `./install.sh` (needs node and ffmpeg).

Read `references/flow-api.md` before writing a flow. Read the other references when the task needs them.

## Workflow

1. **Understand the flow.** Ask for the app URL, the flow, the audience, the language, and the output
   (portrait phone, landscape with steps, desktop browser). Walk the flow once yourself before writing code.

2. **Choose the backend.** Never record production with real data. In order of preference:
   - a staging app with test data,
   - recorded API responses: `mocks.har` + `web-video record <flow> --har-update` once against staging,
     then replay offline (set `mocks.scrub` to replace real values),
   - a handler module (`mocks.api`) when staging cannot produce the states the video needs.
   See `references/mocks.md`.

3. **Isolate the app build.** If the user runs a dev server, do not start a second one on the same
   build folder. Build into a separate worktree and serve it on another port.

4. **Set up.** `web-video init` in a work folder, then set `baseURL`, `device`, `locale` and `clock`.
   Use fictitious people, emails (`@example.com`) and documents marked SAMPLE.

5. **Write the flow scene by scene.** One `h.scene(id, { title, say }, fn)` per step the viewer must
   understand. Use accessible locators (`getByRole`, `getByLabel`). After each scene, run
   `web-video probe <flow> --until <next scene>` and read the printed controls and `.web-video/probe.png`.

6. **Mock what cannot run in a recording:** camera (`meta.camera` + `h.camera(key)`), face or liveness
   checks (`h.faceScan`), mail codes and invites (`h.showMail`), file pickers (`h.upload`),
   signatures (`h.sign`), new tabs (`h.follow`). See `references/flow-api.md`.

7. **Record and review.** `web-video record <flow>`, then `web-video review <name>` and read the contact
   sheet. Fix wrong states, double-typed text, half-loaded screens and long dead time, then record again.
   Product bugs you find (overlapping text, unreadable colors, wrong copy) are findings for the user.

8. **Narration.** Write `say` lines in the app's language: one idea, short sentences, the words on the
   screen. Pick a voice engine (`references/voice.md`). Without one, `provider: "none"` still paces
   the scenes and writes `.srt`, `.vtt` and a script for a voice actor or a TTS tool.

9. **Compose.** `web-video compose <name> --layout landscape` (steps on the left, device on the right) or
   `--layout portrait`. Options: `--frame iphone|android|browser|none`, `--captions`, `--zoom`,
   `--title`. See `references/compose.md`. Check a few frames before you hand it over.

10. **Hand over:** the raw recording (`videos/<name>.mp4`), the composed videos, `.srt`/`.vtt`, the
    script, and a short list of what was mocked and what product issues you found.

## Rules

- Videos show no real personal data, ever. Faces must be generated or illustrated, documents marked SAMPLE.
- A mocked face check or third-party screen is a stand-in: tell the user which screens are simulated.
- Do not burn titles or captions into the raw recording; overlays belong to the compose step.
- Keep flows deterministic: frozen clock, fixed data, waits on visible states instead of fixed sleeps
  when a step depends on the network.

## References

- `references/flow-api.md`: the `h` object, scenes, actions, overlays, probe.
- `references/mocks.md`: handler mocks, HAR record and replay, init scripts.
- `references/voice.md`: voice engines (none, qwen3 natural voice on Apple Silicon, macOS say, any CLI, custom).
- `references/compose.md`: layouts, frames, theme, captions, zoom, Remotion licensing.
- `references/gotchas.md`: problems seen in real recordings and their fixes.
