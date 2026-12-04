import { readFileSync } from "node:fs";
import path from "node:path";

const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml" };

export function imageData(file) {
  const mime = MIME[path.extname(file).slice(1).toLowerCase()] ?? "image/png";
  return `data:${mime};base64,${readFileSync(file).toString("base64")}`;
}
