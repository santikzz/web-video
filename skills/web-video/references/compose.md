# Compose with Remotion

`web-video compose <name> [options]` reads `videos/<name>.mp4` and `videos/<name>.timeline.json`,
copies them into the Remotion project (`remotion/public/jobs/<name>/`) and renders
`videos/<name>.<layout>.mp4`. The first run installs the Remotion dependencies.

## Layouts

| Layout | Size | Content |
|---|---|---|
| `landscape` | 1920x1080 | Title and step list on the left; each step slides in when its scene starts and shows its narration as a description. Device on the right. |
| `portrait` | 1080x1920 | Device centered, optional title on top and captions at the bottom. |

## Options (CLI flags or `compose` in the config)

| Option | Values |
|---|---|
| `layout` | `landscape`, `portrait` |
| `frame` | `iphone`, `android`, `browser`, `none` (default: from the recording device) |
| `title`, `subtitle` | Text for the step panel or the portrait header |
| `captions` | Burn the narration in as captions |
| `zoom` | `true` or a scale (default 1.3): the camera zooms in on taps and pans between taps that are close in time |
| `theme` | `{ background, panel, text, muted, accent, font }` |
| `statusTime` | Time on the phone status bar (default `9:41`) |
| `studio` | Open Remotion Studio with the props instead of rendering |

The frames are drawn with CSS: they suggest a phone or a browser without using any vendor's artwork.

## Changing the design

The compositions are plain React in `remotion/src/` (`Layouts.tsx`, `components/`). Edit them like any
Remotion project; `npm run studio` inside `remotion/` opens the preview. Keep animations driven by
`useCurrentFrame()` and `interpolate()`; CSS transitions do not render.

## Licensing

Remotion is free for individuals and for companies of up to 3 people. Larger companies need a
Remotion company license (remotion.dev/license). The recording part of this tool does not use Remotion.
