// A simulated face check (liveness) drawn over the page: oval guide, hints, colour flashes, result.
// Use it when the real check cannot run in a recording (it needs a live face and a cloud service).
// It is a visual stand-in, not the vendor's UI: say so wherever the video is published.
import { imageData } from "../image.mjs";

function faceScanOverlay({ src, texts, colors }) {
  window.__wvFaceDone = false;
  window.__wvFaceRelease = false;
  const root = document.createElement("div");
  root.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:#fff;font-family:system-ui,Roboto,Arial,sans-serif;opacity:0;transition:opacity .35s";
  const cv = document.createElement("canvas");
  const W = innerWidth * 2;
  const H = innerHeight * 2;
  cv.width = W;
  cv.height = H;
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  root.appendChild(cv);
  const top = document.createElement("div");
  top.style.cssText = "position:absolute;top:18px;left:16px;right:16px;display:flex;justify-content:space-between;align-items:center";
  top.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:#fff;color:#0c1b33;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:600"><span style="width:10px;height:10px;border-radius:50%;background:#d92d20"></span>${texts.recording}</div>
    <div style="width:36px;height:36px;border-radius:50%;background:#fff;color:#0c1b33;display:flex;align-items:center;justify-content:center;font-size:20px">&#x2715;</div>`;
  root.appendChild(top);
  const hint = document.createElement("div");
  hint.style.cssText = "position:absolute;left:50%;top:86px;transform:translateX(-50%);background:#0c1b33;color:#fff;border-radius:10px;padding:10px 16px;font-size:17px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:10px";
  root.appendChild(hint);
  const css = document.createElement("style");
  css.textContent = "@keyframes wv-spin{to{transform:rotate(360deg)}}";
  root.appendChild(css);
  document.body.appendChild(root);
  requestAnimationFrame(() => (root.style.opacity = "1"));

  const img = new Image();
  img.src = src;
  const ctx = cv.getContext("2d");
  const ox = W / 2;
  const oy = H * 0.46;
  const rx = W * 0.36;
  const ry = rx * 1.32;
  const t0 = performance.now();
  let released = null;
  let last = "";
  const spinner = '<span style="width:16px;height:16px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;display:inline-block;animation:wv-spin .8s linear infinite"></span>';

  function phase(t) {
    if (t < 1.2) return [texts.position, 0];
    if (t < 3.2) return [texts.closer, Math.min(1, (t - 1.2) / 1.6)];
    if (t < 4.2) return [texts.hold, 1];
    if (t < 6.6) return [texts.hold, 1, Math.floor((t - 4.2) / 0.3)];
    if (!window.__wvFaceRelease || t < 8.2) {
      released = null;
      return [texts.verifying, 1, null, "spin"];
    }
    released ??= t;
    if (t - released < 1.4) return [texts.done, 1, null, "done"];
    return null;
  }

  function frame() {
    const t = (performance.now() - t0) / 1000;
    const p = phase(t);
    if (!p) {
      root.style.opacity = "0";
      setTimeout(() => {
        root.remove();
        window.__wvFaceDone = true;
      }, 400);
      return;
    }
    const [text, progress, flash, icon] = p;
    const html = icon === "spin" ? spinner + text : icon === "done" ? `<span style="color:#4ade80;font-size:20px">&#x2713;</span>${text}` : text;
    if (html !== last) hint.innerHTML = last = html;
    ctx.fillStyle = "#3d342c";
    ctx.fillRect(0, 0, W, H);
    if (img.complete) {
      ctx.save();
      ctx.filter = "blur(24px)";
      ctx.drawImage(img, ox - ry * 1.6, oy - ry * 1.6, ry * 3.2, ry * 3.2);
      ctx.restore();
      const size = ry * 2 * (0.95 + progress * 0.3);
      ctx.save();
      ctx.translate(ox + Math.sin(t * 1.4) * 6, oy + Math.cos(t * 1.1) * 5);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -size / 2, -size * 0.5, size, size);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = flash != null ? colors[flash % colors.length] : "#ffffff";
    ctx.fill("evenodd");
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.lineWidth = 8;
    ctx.strokeStyle = progress >= 1 ? "#1f9d55" : "#0c1b33";
    ctx.stroke();
    requestAnimationFrame(frame);
  }
  frame();
}

const DEFAULT_TEXTS = {
  recording: "Recording",
  position: "Place your face in front of the camera",
  closer: "Move closer",
  hold: "Hold still",
  verifying: "Verifying...",
  done: "Check complete",
};

/**
 * Play the face check. `during` runs while the overlay covers the screen, for the real steps
 * underneath (upload a selfie, confirm). The overlay waits for `during` before it shows the result.
 */
export async function faceScan(h, { image, texts, during } = {}) {
  const src = imageData(image);
  await h.page.evaluate(faceScanOverlay, {
    src,
    texts: { ...DEFAULT_TEXTS, ...texts },
    colors: ["#e0181a", "#f5d40f", "#1f9d55", "#1d4ed8", "#ffffff", "#d946ef", "#06b6d4", "#f97316"],
  });
  const done = h.page.waitForFunction(() => window.__wvFaceDone === true, null, { timeout: 60000 }).catch((e) => e);
  await h.wait(2600);
  if (during) await during();
  await h.page.evaluate(() => (window.__wvFaceRelease = true));
  await done;
  await h.wait(400);
}
