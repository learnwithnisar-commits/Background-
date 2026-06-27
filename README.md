# Backdrop

A background remover with a custom-color "backdrop roll" picker. Everything
runs client-side in the browser (WASM via @imgly/background-removal) —
there's no backend, no upload to a server, and no API costs.

## Run locally

Just open `index.html` in a browser, or serve the folder with any static
server, e.g.:

```
npx serve .
```

## Deploy to Vercel (free tier is enough)

This is a static site with no build step, so deployment is the simplest
possible case for Vercel's free Hobby plan:

1. Push this folder to a GitHub repo.
2. Go to vercel.com → New Project → import the repo.
3. Framework preset: "Other" (no build command, no output directory needed
   — root contains `index.html` directly).
4. Deploy.

No serverless functions, no timeouts to worry about, no server costs —
the free tier comfortably covers this site indefinitely under normal
traffic, since it's just static files plus a model that downloads and runs
in the visitor's own browser.

## Notes

- First image processed in a session will take a few seconds longer, since
  the segmentation model (~40-80MB) downloads once and is cached by the
  browser afterward.
- Works best on modern Chrome/Edge/Firefox/Safari (WASM + OffscreenCanvas).
- Photos never leave the visitor's device.
