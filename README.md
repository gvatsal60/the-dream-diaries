# Sapno Ki Rani 👑

A small, dreamy, static appreciation page. Plain HTML, CSS and vanilla JavaScript. No build step, backend or API keys.

## Files

- `index.html` – structure and content
- `style.css` – styling, animations, responsive layout
- `script.js` – stars, sparkles, reveals, parallax, replay, optional music

Fonts (Poppins, Playfair Display) load from Google Fonts. If offline, system fonts are used.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit <http://localhost:8000>.

## Build

```sh
make build   # copies the site into dist/
make serve   # build and preview at http://localhost:8000
make zip     # dist/ packaged as sapno-ki-rani-<version>.zip
make clean
```

## Deploy on GitHub Pages

Deployment is automated by `.github/workflows/pages.yml`.

1. In the repository, open **Settings -> Pages** and set **Source** to **GitHub Actions** (one-time).
2. Push to `master`. The workflow builds and publishes the site at `https://<your-username>.github.io/<repository-name>/`.

All asset paths are relative, so it works under a repository sub-path.

## Releases

Tag a version and push it. `.github/workflows/release.yml` creates a GitHub Release with the zip attached:

```sh
git tag v1.0.0 && git push origin v1.0.0
```

## The small ask (this branch)

This version adds an "Ek Chai Pe Milein? ☕" section before the closing note. She picks a place and a date/time (plus an optional note) and taps "Haan, chalo! ☕". The answer is sent to [Formspree](https://formspree.io), which emails you, the same way the contact form in [gvatsal60/portfolio](https://github.com/gvatsal60/portfolio) works.

### Notifications

Submissions go to the Formspree form `https://formspree.io/f/mljnaloj` (the `action` of `#meetForm` in `index.html`). Formspree emails the form owner. For instant alerts, use the Formspree mobile app or connect Slack/Telegram in Formspree.

To use a different form, change that `action` URL. Formspree endpoints are public by design, so it is fine to keep it in the code.

Each submission includes `place`, `datetime` and `message`, with the subject "Sapno Ki Rani: chai plan ☕". A hidden `_gotcha` field filters bots.

### Test locally

Run `make serve` and submit the form at <http://localhost:8000>. This sends a real submission.

## Notes

- Music is off by default. The ♪ button plays a short original lullaby (pad, bass and music-box melody) generated in the browser (Web Audio), so there are no audio files or licensing concerns.
- Animations respect `prefers-reduced-motion`.
- Edit the text directly in `index.html`.
