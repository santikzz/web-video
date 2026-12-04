// Runs inside every page before the app loads. Self-contained: no imports, no closures.
// - draws a ring where each tap or click lands
// - forces one repaint after the ring goes away (the screencast only sends frames on change,
//   so without it the last frame keeps a half-faded ring)
// - replaces getUserMedia with a canvas that shows test images (documents, faces, QR codes)
export function pageInit({ tap, cameraImages }) {
  const style = document.createElement("style");
  style.textContent = `
    @keyframes wv-tap { from { transform: translate(-50%,-50%) scale(.5); opacity: .9 } to { transform: translate(-50%,-50%) scale(1.5); opacity: 0 } }
    .wv-tap { position: fixed; width: ${tap.size}px; height: ${tap.size}px; border-radius: 50%; pointer-events: none;
      z-index: 2147483647; background: ${tap.fill}; border: 2px solid ${tap.border}; animation: wv-tap 520ms ease-out forwards }`;
  const nudge = document.createElement("div");
  nudge.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;z-index:2147483647;pointer-events:none;opacity:.01";
  const mount = () => {
    if (document.head && !style.isConnected) document.head.appendChild(style);
    if (document.body && !nudge.isConnected) document.body.appendChild(nudge);
  };
  document.addEventListener("DOMContentLoaded", mount);
  mount();

  if (tap.enabled) {
    window.addEventListener(
      "pointerdown",
      (e) => {
        const dot = document.createElement("div");
        dot.className = "wv-tap";
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
        document.body.appendChild(dot);
        setTimeout(() => {
          dot.remove();
          nudge.style.background = nudge.style.background === "rgb(1, 1, 1)" ? "rgb(2, 2, 2)" : "rgb(1, 1, 1)";
        }, 600);
      },
      true
    );
  }

  const keys = Object.keys(cameraImages);
  if (!keys.length) return;
  // Plain-http staging hosts are not secure contexts, so the camera API is missing there.
  if (!navigator.mediaDevices) {
    Object.defineProperty(navigator, "mediaDevices", { value: {}, configurable: true });
    Object.defineProperty(window, "isSecureContext", { get: () => true, configurable: true });
  }
  const images = {};
  for (const k of keys) {
    const img = new Image();
    img.src = cameraImages[k].src;
    images[k] = { img, mode: cameraImages[k].mode };
  }
  window.__wvCamera = keys[0];
  const devices = [
    { deviceId: "back", kind: "videoinput", label: "Back camera", groupId: "g1" },
    { deviceId: "front", kind: "videoinput", label: "Front camera", groupId: "g2" },
  ];
  navigator.mediaDevices.enumerateDevices = async () => devices.map((d) => ({ ...d, toJSON: () => d }));
  navigator.mediaDevices.getUserMedia = async () => {
    const cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1920;
    const ctx = cv.getContext("2d");
    const t0 = performance.now();
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      const current = images[window.__wvCamera];
      ctx.fillStyle = "#4f4337";
      ctx.fillRect(0, 0, cv.width, cv.height);
      if (current?.img.complete) {
        const { img, mode } = current;
        ctx.save();
        if (mode === "cover") {
          const s = Math.max(cv.width / img.width, cv.height / img.height) * (1.02 + Math.sin(t * 0.8) * 0.01);
          ctx.translate(cv.width / 2 + Math.sin(t * 1.2) * 6, cv.height / 2 + Math.cos(t) * 5);
          ctx.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s);
        } else {
          // "document": a card held over a desk, settling into place
          const settle = Math.max(0, 1 - t / 1.6);
          const w = 860 * (1 - 0.12 * settle);
          const h = w * (img.height / img.width);
          ctx.translate(540 + Math.sin(t * 1.3) * 8 + settle * 90, 960 + Math.cos(t * 1.1) * 6 + settle * 140);
          ctx.rotate(Math.sin(t * 0.9) * 0.012 + settle * 0.12);
          ctx.shadowColor = "#00000088";
          ctx.shadowBlur = 30;
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
        ctx.restore();
      }
      requestAnimationFrame(draw);
    };
    draw();
    return cv.captureStream(30);
  };
}
