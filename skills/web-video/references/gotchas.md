# Gotchas

Problems seen in real recordings, with the fix.

| Symptom | Cause | Fix |
|---|---|---|
| The dev server breaks while you record | Two `next dev` (or similar) processes share one build folder | Build a separate worktree, serve it on another port |
| `navigator.mediaDevices` is undefined | Plain-http hosts are not secure contexts | Use https, or set `meta.camera` (the fake camera adds the API) |
| A link opens a new tab and the video stays on the old one | `target="_blank"` | `h.follow(locator)` |
| `filechooser` never fires | The input is triggered in a way Playwright does not see | `h.upload` falls back to `setInputFiles` on the input |
| Text appears twice in a field | A lookup (ID, postcode, company) fills the field while the flow types | Wait for the lookup, then `h.fillIfEmpty` |
| A button is "not enabled" | The app is still validating, or a required field is empty | Probe the page; read the error text the app shows |
| A generated document fails the app's sharpness check | Generated images are too clean | Add texture to the image, or an init script that relaxes the check |
| The face check needs a cloud service and a live face | Liveness SDKs cannot run in a recording | `h.faceScan` as a visual stand-in; tell the user it is simulated |
| A half-faded tap ring stays on screen | The screencast only sends frames when something changes | Already handled (forced repaint after each ring) |
| The video ends with a long still frame | ffmpeg's concat demuxer repeats the last frame's duration | Already handled (output cut at the real end) |
| The first seconds are a still frame | The first screencast frame carries an old paint time | Already handled (frame times clamped) |
| Content looks tiny on a phone | The site has no responsive layout | Record with `device: "desktop"` and the `browser` frame |
| Every run shows a different date or time | Real clock | `clock` in the config |
| Clicks land under a sticky footer or a chat bubble | The element is covered | Scroll it to the center first (`h.tap` does) or close the overlay |
