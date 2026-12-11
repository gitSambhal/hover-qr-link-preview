// Test server for Hover QR Link Preview. Run: node server.js
// Port 5180: the test page. Port 5181: a second origin, for cross-origin images.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".js": "text/javascript",
};

function send(res, file, extraHeaders = {}) {
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", ...extraHeaders });
    res.end(buf);
  });
}

function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const rel = decodeURIComponent(url.pathname);
  if (rel === "/" || rel === "/index.html") return send(res, path.join(ROOT, "index.html"));
  if (rel === "/iframe.html") return send(res, path.join(ROOT, "iframe.html"));
  if (rel === "/set-cookie") {
    res.writeHead(200, { "set-cookie": "qrpeek=1; Path=/; SameSite=Lax", "content-type": "text/plain" });
    return res.end("ok");
  }
  if (rel === "/img/secret.png") {
    // Only served with the cookie. The extension background fetch has no page cookie for this.
    if (!(req.headers.cookie || "").includes("qrpeek=1")) {
      res.writeHead(403);
      return res.end("forbidden");
    }
    return send(res, path.join(ROOT, "img", "secret.png"), { "cache-control": "no-store" });
  }
  if (rel.startsWith("/img/")) {
    const file = path.join(ROOT, "img", path.basename(rel));
    return send(res, file, { "cache-control": "no-store" });
  }
  res.writeHead(404);
  res.end("not found");
}

http.createServer(handler).listen(5180, () => console.log("page:  http://localhost:5180/"));
http.createServer(handler).listen(5181, () => console.log("cross: http://127.0.0.1:5181/"));
