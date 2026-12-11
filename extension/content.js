(() => {
  let dwellMs = 3000; // changed from the toolbar popup
  chrome.storage.sync.get({ dwellSec: 3 }, ({ dwellSec }) => {
    dwellMs = dwellSec * 1000;
  });
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.dwellSec) dwellMs = changes.dwellSec.newValue * 1000;
  });
  const MIN_SIZE = 40;
  const HIDE_MS = 400;

  const results = new WeakMap(); // img -> { src, text } (text is null when no QR code)
  let current = null; // img under the pointer
  let dwellTimer = null;
  let hideTimer = null;
  let card = null; // { host, img }

  function isWebLink(t) {
    return /^(https?:\/\/|www\.)/i.test(t.trim());
  }

  function toUrl(t) {
    const s = t.trim();
    return /^www\./i.test(s) ? "https://" + s : s;
  }

  function removeCard() {
    if (card) card.host.remove();
    card = null;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(removeCard, HIDE_MS);
  }

  function cancelHide() {
    clearTimeout(hideTimer);
  }

  function showCard(img, text) {
    removeCard();
    const host = document.createElement("div");
    host.style.cssText = "position:absolute;z-index:2147483647;";
    host.id = "qr-peek-card";
    host.dataset.kind = isWebLink(text) ? "link" : "text"; // read by the test runner
    host.dataset.text = text;
    const root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      .card{font:13px/1.4 system-ui,sans-serif;background:#1e1b4b;color:#fff;
        border-radius:10px;padding:10px 12px;width:300px;
        border-top:3px solid #fbbf24;
        box-shadow:0 4px 16px rgba(0,0,0,.4)}
      .head{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}
      .label{color:#c7d2fe;font-size:11px;font-weight:600;letter-spacing:.3px}
      button.x{background:none;padding:0 4px;font-size:18px;line-height:1;color:#9aa0a6}
      button.x:hover{color:#fff}
      .link{word-break:break-all;margin-bottom:8px}
      .row{display:flex;gap:8px}
      button{font:inherit;border:0;border-radius:6px;padding:5px 11px;cursor:pointer;
        background:#3730a3;color:#fff}
      button:hover{filter:brightness(1.15)}
      button.primary{background:#4f46e5}
    `;
    const box = document.createElement("div");
    box.className = "card";
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = isWebLink(text) ? "LINK PREVIEW" : "QR TEXT (NOT A WEB LINK)";
    const body = document.createElement("div");
    body.className = "link";
    body.textContent = text;
    const row = document.createElement("div");
    row.className = "row";

    if (isWebLink(text)) {
      const open = document.createElement("button");
      open.className = "primary";
      open.textContent = "Open link";
      open.onclick = () => {
        window.open(toUrl(text), "_blank", "noopener,noreferrer");
        removeCard();
      };
      row.append(open);
    }
    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.onclick = () => {
      navigator.clipboard.writeText(text).then(() => (copy.textContent = "Copied"));
    };
    row.append(copy);
    const head = document.createElement("div");
    head.className = "head";
    const x = document.createElement("button");
    x.className = "x";
    x.textContent = "×";
    x.title = "Close";
    x.setAttribute("aria-label", "Close");
    x.onclick = removeCard;
    head.append(label, x);
    box.append(head, body, row);
    root.append(style, box);

    host.addEventListener("mouseenter", cancelHide);
    host.addEventListener("mouseleave", scheduleHide);

    host.style.position = "fixed";
    host.style.visibility = "hidden";
    document.documentElement.appendChild(host);
    card = { host, img };

    // Place the card inside the viewport: below the image, else above it,
    // else over the bottom of the image.
    const r = img.getBoundingClientRect();
    const cw = host.offsetWidth;
    const ch = host.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const gap = 6;
    let top;
    if (r.bottom + gap + ch <= vh) top = r.bottom + gap;
    else if (r.top - gap - ch >= 0) top = r.top - gap - ch;
    else top = Math.min(r.bottom, vh) - ch - 12;
    top = Math.max(8, Math.min(top, vh - ch - 8));
    let left = r.left + r.width / 2 - cw / 2;
    left = Math.max(8, Math.min(left, vw - cw - 8));
    host.style.left = left + "px";
    host.style.top = top + "px";
    host.style.visibility = "visible";
  }

  // Page-side read, for blob: URLs and images that need the page cookies.
  async function readInPage(url) {
    try {
      const blob = await (await fetch(url)).blob();
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => resolve(null);
        r.readAsDataURL(blob);
      });
    } catch (_) {
      return null;
    }
  }

  // Draw an image (for example an SVG) on a canvas and return it as PNG.
  // The background worker cannot decode SVG, so the page does it.
  function rasterize(dataUrl) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        try {
          const w0 = im.naturalWidth || 600;
          const h0 = im.naturalHeight || 600;
          const k = Math.min(1, 1000 / Math.max(w0, h0));
          const c = document.createElement("canvas");
          c.width = Math.max(21, Math.round(w0 * k));
          c.height = Math.max(21, Math.round(h0 * k));
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(im, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/png"));
        } catch (_) {
          resolve(null);
        }
      };
      im.onerror = () => resolve(null);
      im.src = dataUrl;
    });
  }

  async function ask(url) {
    const res = await chrome.runtime.sendMessage({ type: "scan", url });
    if (res && res.ok) return { data: res.data };
    if (res && res.dataUrl) return { svg: res.dataUrl };
    return null;
  }

  async function decode(src) {
    let r = await ask(src);
    if (r && r.svg) {
      // SVG from the worker: draw it in the page, then scan the PNG
      const png = await rasterize(r.svg);
      r = png ? await ask(png) : null;
      return r && !r.svg ? r.data : null;
    }
    if (r) return r.data;
    const dataUrl = await readInPage(src); // blob: URLs, cookie-protected images
    if (!dataUrl) return null;
    r = await ask(dataUrl);
    if (r) return r.data;
    const png = await rasterize(dataUrl); // formats the worker cannot decode (SVG)
    if (!png) return null;
    r = await ask(png);
    return r ? r.data : null;
  }

  async function scan(img) {
    const src = img.currentSrc || img.src;
    if (!src || !img.complete || img.naturalWidth === 0) return;
    let entry = results.get(img);
    if (!entry || entry.src !== src) {
      entry = { src, text: undefined };
      results.set(img, entry);
      try {
        entry.text = await decode(src);
      } catch (_) {
        entry.text = null;
      }
    }
    if (entry.text && current === img) showCard(img, entry.text);
  }

  function startDwell(img) {
    clearTimeout(dwellTimer);
    const r = img.getBoundingClientRect();
    if (r.width < MIN_SIZE || r.height < MIN_SIZE) return;
    // Read the saved value on every hover, so a slider change applies at once.
    chrome.storage.sync.get({ dwellSec: dwellMs / 1000 }, ({ dwellSec }) => {
      if (current !== img) return; // pointer already left
      clearTimeout(dwellTimer);
      dwellTimer = setTimeout(() => scan(img), dwellSec * 1000);
    });
  }

  document.addEventListener(
    "mouseover",
    (ev) => {
      const t = ev.composedPath()[0]; // reaches into open shadow DOM
      if (t instanceof HTMLImageElement) {
        cancelHide();
        if (current !== t) {
          current = t;
          startDwell(t);
        }
      }
    },
    { passive: true, capture: true }
  );

  document.addEventListener(
    "mouseout",
    (ev) => {
      const t = ev.composedPath()[0];
      if (t instanceof HTMLImageElement && t === current) {
        current = null;
        clearTimeout(dwellTimer);
        if (card && card.img === t) scheduleHide();
      }
    },
    { passive: true, capture: true }
  );

  window.addEventListener("scroll", () => card && removeCard(), { passive: true });
})();
