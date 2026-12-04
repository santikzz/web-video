# Flow API

A flow is an ES module. The default export receives `h`, the recording session.

```js
export const meta = {
  name: "signup",                                   // output name (default: file name)
  camera: {                                         // images for the fake camera
    card: "assets/id-card.svg",                     // "document" mode: a card held over a desk
    face: { file: "assets/face.svg", mode: "cover" } // "cover" mode: fills the frame
  },
};

export default async function flow(h) {
  await h.goto("/");                                // first navigation starts the recording
  await h.scene("email", { title: "Enter your email", say: "Enter your email and tap Continue." }, async () => {
    await h.type(h.page.getByLabel("Email"), "ana@example.com");
    await h.tap(h.page.getByRole("button", { name: "Continue" }));
  });
}
```

Use `h.page` (a getter) every time: it changes after `h.follow()` and `h.switchTo()`.

## Scenes

`await h.scene(id, { title, say, voice, tail }, fn)`

- The narration (`say`) is synthesized off camera, then the scene runs `fn`.
- The scene lasts at least as long as its audio plus `tail` (0.35 s). Long actions run past the audio.
- `title` feeds the step panel of the landscape layout. `id` is the probe stop point.
- A scene without `fn` only holds the screen while the narration plays (good for the last screen).

## Actions

| Call | What it does |
|---|---|
| `h.goto(path)` | Navigate relative to `baseURL`, wait for network idle. |
| `h.tap(locator, { after })` | Scroll into view, tap (shows a ring), wait `after` ms (650). Logs the tap for the zoom camera. |
| `h.type(locator, text, { delay })` | Tap the field and type key by key. |
| `h.fillIfEmpty(locator, text)` | Type only if the field is empty (lookups fill fields late). |
| `h.pick(trigger, option, { search, role })` | Open a dropdown or sheet and tap an option by accessible name. |
| `h.press(key)` | Keyboard key, for example `"Enter"`. |
| `h.scrollBy(dy)` / `h.scrollTo(locator)` | Smooth scroll. |
| `h.scrollInside(locator, { swipes })` | Read a scrollable box (terms, long lists) to the end. |
| `h.upload(zone, files)` | Tap a drop zone and choose files; falls back to the file input. |
| `h.sign(canvasLocator)` | Draw a handwritten-looking signature. |
| `h.camera(key)` | Switch the fake camera to another image from `meta.camera`. |
| `h.follow(locator)` | Tap something that opens a new tab and record that tab. |
| `h.switchTo(index)` | Go back to an earlier tab. |
| `h.blank()` | Start on an empty page (for flows that begin in a mail app). |
| `h.wait(ms)` | Plain wait. Prefer waiting for a visible state. |
| `h.offCamera(fn)` | Run slow setup without it showing as dead time. |

## Overlays

`await h.showMail({ from, to, subject, preview, html, cta, read, texts })`
A neutral mail app slides in, opens the message (`html`), and either slides away (`cta` unset) or taps
the element `cta` (a CSS selector inside `html`), for invite or magic-link flows. Use the app's real
email template as `html` when you have it.

`await h.faceScan({ image, texts, during })`
A simulated face check: oval, "move closer", colour flashes, "verifying", "check complete". `during`
runs underneath while the overlay covers the screen (for example: upload a selfie and confirm). The
result shows only after `during` finishes. Translate `texts` to the app's language.

## Probe

`web-video probe <flow> --until <scene id or number>` runs the flow, stops before that scene, prints
every visible control with its role, id, value and text, saves `.web-video/probe.png`, and lists mock
calls that no handler answered. Use it after every new scene.
