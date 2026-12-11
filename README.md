# Hover QR Link Preview

See the link behind a QR code before you open it.

## Repository layout

- `extension/`: the Chrome extension. Load this folder in Chrome.
- `docs/`: the static website and privacy policy page. GitHub Pages serves this folder.
- `store-assets/`: Chrome Web Store screenshots, banner, icons, and demo pages.
- `test-page/`: the manual test page, test server, and automated tests.

## Use

1. Hold the pointer on an image that has a QR code.
2. After about 1 second, a card shows the decoded link.
3. Click **Open link** to open it in a new tab. Click **Copy** to copy it.

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.

## Notes

- Only the image under the pointer is scanned. Pages are not scanned in the background.
- The extension reads `<img>` elements. It does not read CSS background images or `<canvas>`.
- The decoder is [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), in `extension/lib/jsQR.js`.

## Brand

- Name: Hover QR Link Preview
- Tagline: Read the address before you open it
- Colors: black `#000000`, white `#FFFFFF`, gray `#A1A1AA`, highlighter yellow `#FFE14D`
- Type: system sans for text, system monospace for web addresses. One corner radius, 4 px.
- Idea: the registered domain in an address gets a highlighter mark. Everything else stays gray.
- Icon source: `extension/icons/icon.svg`. Make the PNG files with `rsvg-convert -w <size> -h <size> extension/icons/icon.svg -o extension/icons/icon<size>.png`.

## Test page and tests

- Manual: run `node test-page/server.js`, open `http://localhost:5180/`, and hover on each case. Each case shows the expected result.
- Automated: in `test-page/tools`, run `pnpm install`, `pnpm exec playwright install chromium`, then `pnpm test` (35 checks) and `pnpm test:behavior` (wait time, close button, scroll).
- Make the test images again with `pnpm images`.

## Make the store package

```bash
cd extension && zip -r ../hover-qr-link-preview.zip . -x ".DS_Store" "icons/icon.svg"
```
