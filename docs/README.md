# Website (served from `docs/`)

Static site for Hover QR Link Preview. Plain HTML, CSS and a little JavaScript. No build step.

## Files

- `index.html`: landing page with a hover demo.
- `privacy.html`: privacy policy. Use its address in the Chrome Web Store form.
- `style.css`, `script.js`: styles and the demo.
- `img/`: screenshots, icons, banner.
- `test/`: the manual test page (static copy of `test-page/`). Open `/test/`.

## Before you publish

1. Replace `[your contact email]` in `index.html` and `privacy.html`.
2. After the extension is live in the Chrome Web Store, set the `href` of the **Add to Chrome** buttons to the store address. Replace the "coming soon" box in the `#install` section with a button.
3. Add a canonical address and an absolute `og:image` address if you use a custom domain.

## Run on your computer

```bash
cd docs && python3 -m http.server 5195
```

Open `http://127.0.0.1:5195/`.

## Host it for free (GitHub Pages)

1. Put this project in a GitHub repository.
2. Open **Settings**, then **Pages**.
3. Set the source to the `main` branch and the `/docs` folder.
4. Use the page address, for example `https://<user>.github.io/<repo>/privacy.html`, as the privacy policy URL in the store.

Netlify, Cloudflare Pages and Vercel also work. Set the publish folder to `docs`.
