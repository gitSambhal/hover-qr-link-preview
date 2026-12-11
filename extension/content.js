(() => {
  const DWELL_MS = 1000; // how long the pointer must rest on an image
  const MIN_SIZE = 40;
  const HIDE_MS = 400;

  const results = new WeakMap(); // img -> { src, text } (text is null when no QR code)
  let current = null; // img under the pointer
  let dwellTimer = null;
  let hideTimer = null;
  let card = null; // { host, outline, img }

  function isWebLink(t) {
    return /^(https?:\/\/|www\.)/i.test(t.trim());
  }

  function toUrl(t) {
    const s = t.trim();
    return /^www\./i.test(s) ? "https://" + s : s;
  }

  function removeCard() {
    if (card) {
      card.host.remove();
      card.outline.remove();
    }
    card = null;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(removeCard, HIDE_MS);
  }

  function cancelHide() {
    clearTimeout(hideTimer);
  }

  // Split a web address into the parts a person must read:
  // the registered domain decides where the link goes, so it gets the highlight.
  const SECOND_LEVEL = ["co", "com", "org", "net", "gov", "edu", "ac", "or", "ne", "go"];
  function addressParts(text) {
    let u;
    try {
      u = new URL(toUrl(text));
    } catch (_) {
      return null;
    }
    const host = u.hostname;
    let sub = "";
    let domain = host;
    const isIp = /^\[.*\]$/.test(host) || /^\d+(\.\d+){3}$/.test(host);
    const labels = host.split(".");
    if (!isIp && labels.length > 2) {
      let n = 2;
      if (labels[labels.length - 1].length === 2 && SECOND_LEVEL.includes(labels[labels.length - 2])) n = 3;
      if (labels.length > n) {
        domain = labels.slice(-n).join(".");
        sub = labels.slice(0, -n).join(".") + ".";
      }
    }
    let rest = u.pathname + u.search + u.hash;
    if (rest === "/") rest = "";
    return {
      scheme: u.protocol + "//",
      user: u.username ? u.username + (u.password ? ":" + u.password : "") + "@" : "",
      sub,
      domain,
      port: u.port ? ":" + u.port : "",
      rest,
    };
  }

  function showCard(img, text) {
    removeCard();
    const web = isWebLink(text);
    const r = img.getBoundingClientRect();

    // Outline: black line with a white ring, 5 px outside the image. The QR pattern stays visible.
    const outline = document.createElement("div");
    outline.id = "qr-peek-outline";
    outline.style.cssText =
      "position:fixed;z-index:2147483646;pointer-events:none;" +
      `left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;`;
    const oroot = outline.attachShadow({ mode: "closed" });
    const ostyle = document.createElement("style");
    ostyle.textContent =
      ".o{box-sizing:border-box;width:100%;height:100%;border:2px solid #000;border-radius:4px;" +
      "box-shadow:0 0 0 2px #fff,inset 0 0 0 2px #fff}";
    const obox = document.createElement("div");
    obox.className = "o";
    oroot.append(ostyle, obox);

    // Bar: the address, then Open, Copy and Dismiss.
    const host = document.createElement("div");
    host.id = "qr-peek-card";
    host.dataset.kind = web ? "link" : "text"; // read by the test runner
    host.dataset.text = text;
    host.style.cssText = "position:fixed;z-index:2147483647;visibility:hidden;left:0;top:0;";
    const root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      .bar{display:flex;align-items:center;gap:10px;box-sizing:border-box;min-width:300px;max-width:480px;
        padding:9px 10px 9px 12px;background:#000;color:#fff;border:1px solid #3f3f46;border-radius:4px;
        box-shadow:0 8px 24px rgba(0,0,0,.35);font:13px/1.4 system-ui,-apple-system,"Helvetica Neue",sans-serif}
      .link{flex:1;min-width:0;word-break:break-all;color:#a1a1aa;
        font:12.5px/1.5 ui-monospace,"SF Mono",Menlo,Consolas,monospace}
      .link .d{display:inline-block;word-break:keep-all;background:#ffe14d;color:#000;font-weight:700;padding:1px 3px;border-radius:2px}
      .link .u{text-decoration:line-through}
      .tag{display:inline-block;margin-right:7px;padding:0 5px;border:1px solid #52525b;border-radius:2px;
        color:#d4d4d8;font:11px/1.5 system-ui,sans-serif}
      .plain{color:#fff}
      .btns{display:flex;gap:6px;flex:none}
      button{font:inherit;font-weight:600;height:28px;padding:0;cursor:pointer;border-radius:4px;border:1px solid #52525b;
        background:transparent;color:#fff}
      button:hover{border-color:#fff}
      button:focus-visible{outline:2px solid #ffe14d;outline-offset:1px}
      .open{width:56px;background:#fff;color:#000;border-color:#fff}
      .open:hover{background:#ffe14d;border-color:#ffe14d}
      .copy{width:52px}
      .x{width:30px;font-size:18px;line-height:1;border-color:transparent;color:#a1a1aa}
      .x:hover{color:#fff;border-color:transparent}
    `;
    const bar = document.createElement("div");
    bar.className = "bar";
    const link = document.createElement("div");
    link.className = "link";
    const parts = web ? addressParts(text) : null;
    if (parts) {
      const add = (cls, t) => {
        if (!t) return;
        const el = document.createElement("span");
        if (cls) el.className = cls;
        el.textContent = t;
        link.append(el);
      };
      add("", parts.scheme);
      add("u", parts.user);
      add("", parts.sub);
      add("d", parts.domain);
      add("", parts.port);
      add("", parts.rest);
    } else {
      if (!web) {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = "text";
        link.append(tag);
      }
      const t = document.createElement("span");
      t.className = "plain";
      t.textContent = text;
      link.append(t);
    }
    const btns = document.createElement("div");
    btns.className = "btns";
    if (web) {
      const open = document.createElement("button");
      open.className = "open";
      open.textContent = "Open";
      open.title = "Open link in a new tab";
      open.onclick = () => {
        window.open(toUrl(text), "_blank", "noopener,noreferrer");
        removeCard();
      };
      btns.append(open);
    }
    const copy = document.createElement("button");
    copy.className = "copy";
    copy.textContent = "Copy";
    copy.onclick = () => {
      navigator.clipboard.writeText(text).then(() => (copy.textContent = "Copied"));
    };
    const x = document.createElement("button");
    x.className = "x";
    x.textContent = "×";
    x.title = "Dismiss";
    x.setAttribute("aria-label", "Dismiss");
    x.onclick = removeCard;
    btns.append(copy, x);
    bar.append(link, btns);
    root.append(style, bar);

    host.addEventListener("mouseenter", cancelHide);
    host.addEventListener("mouseleave", scheduleHide);

    document.documentElement.append(outline, host);
    card = { host, outline, img };

    // Place the bar inside the viewport: below the outline, else above it,
    // else over the bottom of the image.
    const cw = host.offsetWidth;
    const ch = host.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const gap = 8;
    let top;
    if (r.bottom + 5 + gap + ch <= vh) top = r.bottom + 5 + gap;
    else if (r.top - 5 - gap - ch >= 0) top = r.top - 5 - gap - ch;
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
    dwellTimer = setTimeout(() => scan(img), DWELL_MS);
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
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && card) removeCard();
  });
})();
