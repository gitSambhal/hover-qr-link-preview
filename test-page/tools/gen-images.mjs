import QRCode from "qrcode";
import { PNG } from "pngjs";
import fs from "node:fs";
import { execSync } from "node:child_process";

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const w = (name, buf) => fs.writeFileSync(`${OUT}/${name}`, buf);

const png = (text, opts = {}) =>
  QRCode.toBuffer(text, { type: "png", errorCorrectionLevel: "M", margin: 4, width: 300, ...opts });

w("basic.png", await png("https://example.com/basic"));
w("www.png", await png("www.example.com/www"));
w("text.png", await png("Hello, this is plain text and not a link"));
w("jsurl.png", await png("javascript:alert(document.domain)"));
w("inverted.png", await png("https://example.com/inverted", { color: { dark: "#ffffff", light: "#000000" } }));
w("tiny.png", await png("https://example.com/t", { width: 60, margin: 1 }));
w("large.png", await png("https://example.com/large", { width: 3000 }));
w("lowcontrast.png", await png("https://example.com/lowcontrast", { color: { dark: "#6a6a6a", light: "#9a9a9a" } }));
w("noquiet.png", await png("https://example.com/noquiet", { margin: 0 }));
w("transparent.png", await png("https://example.com/transparent", { color: { dark: "#000000ff", light: "#00000000" } }));
w("colored.png", await png("https://example.com/colored", { color: { dark: "#4f46e5", light: "#fef3c7" } }));
w("secret.png", await png("https://example.com/cookie-protected"));
w("srcset.png", await png("https://example.com/srcset", { width: 600 }));
w("crossorigin.png", await png("https://example.com/cross-origin"));
w("lazy.png", await png("https://example.com/dynamic-added"));
w("iframe.png", await png("https://example.com/in-iframe"));
w("linked.png", await png("https://example.com/inside-anchor"));
w("rotated.png", await png("https://example.com/css-rotated"));
w("shadow.png", await png("https://example.com/shadow-dom"));
w("overlay.png", await png("https://example.com/overlay-blocked"));
w("long.png", await png("https://example.com/long?" + "a=1234567890&".repeat(12), { width: 500, errorCorrectionLevel: "L" }));

// logo in the middle (error correction H)
{
  const buf = await png("https://example.com/with-logo", { errorCorrectionLevel: "H", width: 400 });
  const img = PNG.sync.read(buf);
  const s = 70, x0 = (img.width - s) / 2, y0 = (img.height - s) / 2;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const i = ((y0 + y) * img.width + x0 + x) * 4;
      const edge = x < 6 || y < 6 || x >= s - 6 || y >= s - 6;
      const c = edge ? [255, 255, 255] : [79, 70, 229];
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  w("logo.png", PNG.sync.write(img));
}

// wide banner with noisy background, QR on the right
{
  const qr = PNG.sync.read(await png("https://example.com/banner", { width: 220 }));
  const W = 900, H = 240;
  const img = new PNG({ width: W, height: H });
  // smooth colorful background with soft waves and a few text-like bars
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const wave = 40 * Math.sin(x / 37) + 30 * Math.cos(y / 23 + x / 90);
      img.data[i] = 120 + wave + x / 12;
      img.data[i + 1] = 90 + wave / 2 + y / 3;
      img.data[i + 2] = 170 - wave + x / 20;
      img.data[i + 3] = 255;
      if (x > 30 && x < 520 && ((y > 50 && y < 70) || (y > 100 && y < 112) || (y > 130 && y < 142))) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 245;
      }
    }
  PNG.bitblt(qr, img, 0, 0, qr.width, qr.height, W - qr.width - 30, 10);
  w("banner.png", PNG.sync.write(img));
}

// image with no QR code: random blocks
{
  const N = 30, B = 10;
  const img = new PNG({ width: N * B, height: N * B });
  for (let by = 0; by < N; by++)
    for (let bx = 0; bx < N; bx++) {
      const v = Math.random() < 0.5 ? 0 : 255;
      for (let y = 0; y < B; y++)
        for (let x = 0; x < B; x++) {
          const i = ((by * B + y) * img.width + bx * B + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
        }
    }
  w("noqr.png", PNG.sync.write(img));
}

// svg
w("basic.svg", await QRCode.toString("https://example.com/svg", { type: "svg", margin: 4, width: 300 }));

// jpeg (macOS sips)
execSync(`sips -s format jpeg "${OUT}/basic.png" --out "${OUT}/basic.jpg"`, { stdio: "ignore" });

// data URL helper for the page
w("basic.dataurl.txt", "data:image/png;base64," + fs.readFileSync(`${OUT}/basic.png`).toString("base64"));
console.log(fs.readdirSync(OUT).join("\n"));
