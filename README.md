# Hover QR Link Preview

See the link behind a QR code before you open it.

## Repository layout

- `extension/`: the Chrome extension. Load this folder in Chrome.
- `website/`: the static website and privacy policy page.
- `store-assets/`: Chrome Web Store screenshots, banner, icons, and demo pages.
- `test-page/`: the manual test page, test server, and automated tests.

## Use

1. Hold the pointer on an image that has a QR code.
2. After the hover time, a card shows the decoded link.
3. Click **Open link** to open it in a new tab. Click **Copy** to copy it.

Click the toolbar icon to set the hover time (0.5 to 10 seconds).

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
- Tagline: See the link before you open it
- Colors: indigo `#4F46E5`, deep indigo `#1E1B4B`, amber `#FBBF24`
- Icon source: `extension/icons/icon.svg`. Make the PNG files with `rsvg-convert -w <size> -h <size> extension/icons/icon.svg -o extension/icons/icon<size>.png`.

## Test page and tests

- Manual: run `node test-page/server.js`, open `http://localhost:5180/`, and hover on each case. Each case shows the expected result.
- Automated: in `test-page/tools`, run `pnpm install`, `pnpm exec playwright install chromium`, then `pnpm test` (34 checks) and `pnpm test:settings` (hover time, close button, scroll).
- Make the test images again with `pnpm images`.

## Make the store package

```bash
cd extension && zip -r ../hover-qr-link-preview.zip . -x ".DS_Store" "icons/icon.svg"
```
