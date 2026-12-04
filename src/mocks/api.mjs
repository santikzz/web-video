// Fake backend for recordings, so videos never touch real systems or real people's data.
//
// mocks: {
//   api: "./mocks/api.mjs",          module whose default export is createHandler(ctx) -> handle(request)
//   match: ["/api/", "/v1/"],        path prefixes (or a function url => boolean) the handler answers
//   strict: true,                    unmatched calls under `match` get 404 instead of reaching the network
//   har: { file: "mocks/app.har", url: "**/api/**" },   replay recorded responses (record with --har-update)
//   scrub: { "real@mail.com": "ana@example.com" },     text replaced in a HAR after it is recorded
//   initScripts: ["./mocks/extra.js"],                  extra scripts injected in every page
// }
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function installMocks(context, cfg, { harUpdate = false } = {}) {
  const mocks = cfg.mocks ?? {};
  const log = [];

  if (mocks.har?.file) {
    await context.routeFromHAR(path.resolve(cfg.root, mocks.har.file), {
      url: mocks.har.url,
      update: harUpdate,
      updateContent: "embed",
      notFound: "fallback",
    });
  }

  if (mocks.api && !harUpdate) {
    const mod = await import(pathToFileURL(path.resolve(cfg.root, mocks.api)).href);
    const createHandler = mod.default ?? mod.createHandler;
    const handle = createHandler({ baseURL: cfg.baseURL });
    const match = typeof mocks.match === "function" ? mocks.match : prefixMatcher(mocks.match ?? ["/api/"]);
    const strict = mocks.strict ?? true;

    await context.route(
      (url) => match(url),
      async (route) => {
        const req = route.request();
        const url = new URL(req.url());
        let body = {};
        try {
          body = req.postDataJSON() ?? {};
        } catch {
          body = req.postData() ?? {};
        }
        const out = await handle({ method: req.method(), path: url.pathname, query: url.searchParams, body, headers: req.headers(), url });
        log.push({ method: req.method(), path: url.pathname, status: out ? statusOf(out) : "UNHANDLED" });
        if (!out) {
          if (!strict) return route.fallback();
          console.warn(`[mock] no handler for ${req.method()} ${url.pathname}`);
          return route.fulfill({ status: 404, contentType: "application/json", body: '{"message":"no mock"}' });
        }
        return route.fulfill(toResponse(out));
      }
    );
  }

  for (const script of mocks.initScripts ?? []) {
    await context.addInitScript(typeof script === "function" ? script : { path: path.resolve(cfg.root, script) });
  }
  return log;
}

// Replace real values in a recorded HAR with demo values before it is committed or replayed.
export function scrubHar(file, replacements = {}) {
  let text = readFileSync(file, "utf8");
  for (const [from, to] of Object.entries(replacements)) text = text.split(from).join(to);
  writeFileSync(file, text);
}

function prefixMatcher(prefixes) {
  const list = [prefixes].flat();
  return (url) => list.some((p) => url.pathname.startsWith(p));
}

function statusOf(out) {
  return Array.isArray(out) ? out[0] : (out.status ?? 200);
}

// Handlers return [status, json] or {status, json | body, headers, contentType}.
function toResponse(out) {
  if (Array.isArray(out)) {
    const [status, json] = out;
    return { status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(json ?? {}) };
  }
  const { status = 200, json, body, headers = {}, contentType } = out;
  return {
    status,
    headers: { "access-control-allow-origin": "*", ...headers },
    contentType: contentType ?? (json !== undefined ? "application/json" : "text/plain"),
    body: json !== undefined ? JSON.stringify(json) : (body ?? ""),
  };
}
