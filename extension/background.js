importScripts("lib/jsQR.js");

const FAST = 800; // longest side for the quick passes

function run(bitmap, w, h, mode) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const code = jsQR(img.data, w, h, { inversionAttempts: mode });
  return code && code.data ? code.data : null;
}

// Quick passes first (small size, no invert). Slower passes run only if needed.
async function decodeBlob(blob) {
  const bitmap = await createImageBitmap(blob);
  const big = Math.max(bitmap.width, bitmap.height);
  const k = big > FAST ? FAST / big : 1;
  const w = Math.max(21, Math.round(bitmap.width * k));
  const h = Math.max(21, Math.round(bitmap.height * k));
  let out = run(bitmap, w, h, "dontInvert");
  if (!out) out = run(bitmap, w, h, "attemptBoth");
  if (!out && k < 1 && big <= 2500) {
    out = run(bitmap, bitmap.width, bitmap.height, "attemptBoth");
  }
  if (!out && big < 250) {
    out = run(bitmap, bitmap.width * 2, bitmap.height * 2, "attemptBoth");
  }
  bitmap.close();
  return out;
}

// Reply: { ok: true, data: string|null } or { ok: false } when the image cannot be read.
async function handle(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return { ok: false };
    const blob = await res.blob();
    // The worker cannot draw SVG. Check for SVG first (type or content), and return it
    // as a data URL, so the page can draw it.
    const head = await blob.slice(0, 512).text();
    const isSvg = /svg/i.test(blob.type) || /<svg[\s>]/i.test(head);
    if (isSvg) {
      if (blob.size > 2000000) return { ok: false };
      const svgBlob = new Blob([blob], { type: "image/svg+xml" });
      const dataUrl = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => resolve(null);
        r.readAsDataURL(svgBlob);
      });
      return { ok: false, dataUrl };
    }
    return { ok: true, data: await decodeBlob(blob) };
  } catch (_) {
    return { ok: false };
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "scan" && typeof msg.url === "string") {
    handle(msg.url).then(sendResponse);
    return true; // async response
  }
});
