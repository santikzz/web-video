// Fake backend for the example: serves the demo app and its API. No network is used.
import { readFileSync } from "node:fs";

export const CODE = "482915";
const html = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");

export default function createHandler() {
  return ({ method, path, body }) => {
    if (method === "GET" && (path === "/" || path === "/index.html")) return { contentType: "text/html", body: html };
    if (path === "/api/start") return [200, { sent: true }];
    if (path === "/api/verify") return [200, { ok: body.code === CODE }];
    if (path === "/api/face") return [200, { match: true }];
    if (path === "/api/submit") return [200, { id: "APP-1042" }];
    return null;
  };
}
