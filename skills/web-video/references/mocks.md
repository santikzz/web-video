# Mocks

All mocks are set in `web-video.config.mjs` under `mocks`. Playwright answers the requests inside the
browser, so the app never reaches a real backend for the mocked paths.

## Handler module (`mocks.api`)

```js
// web-video.config.mjs
mocks: { api: "./mocks/api.mjs", match: ["/api/"], strict: true }
```

```js
// mocks/api.mjs: state lives in the closure and resets on every recording
export default function createHandler() {
  const sessions = {};
  return ({ method, path, query, body, headers }) => {
    if (method === "POST" && path === "/api/start") return [200, { id: "s1" }];
    if (path === "/") return { contentType: "text/html", body: "<html>...</html>" };
    return null; // not handled
  };
}
```

- `match`: path prefixes, or a function `(url) => boolean` (for example a whole fake host).
- `strict` (default true): unhandled calls get 404 and show in the probe output. Set false to let them
  reach the network.
- Build the handler from real responses: open the app's API client types, or record a HAR once and
  copy shapes from it. Add handlers as the probe reports unhandled calls.
- A handler can serve a whole demo app (see `examples/signup`).

## Recorded responses (`mocks.har`)

```js
mocks: {
  har: { file: "mocks/staging.har", url: "**/api/**" },
  scrub: { "real.person@company.com": "ana@example.com", "30111222": "00001234" },
}
```

1. `web-video record flows/x.mjs --har-update` against staging writes the HAR and applies `scrub`.
2. Later runs replay the HAR offline. Unmatched requests fall through to the network.
3. Read the HAR before committing it: it must not contain real personal data or tokens.

## Init scripts (`mocks.initScripts`)

Files or functions injected in every page before the app runs. Use them for app-specific fixes, for
example to stub an SDK that needs a cloud service, to set feature flags in `localStorage`, or to relax
an image quality check that rejects generated test images.

## Clock

`clock: "2026-01-15T10:30:00"` in the config starts every page at that time, so dates, "sent at"
labels and countdowns look the same in every recording.
