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

### Set up notifications

1. Create a form at https://formspree.io (free plan is enough) and copy its endpoint, e.g. `https://formspree.io/f/abcdwxyz`. You can reuse the portfolio's form, but a separate one keeps messages apart.
2. In this repository open **Settings -> Secrets and variables -> Actions** and add a secret named `CONTACT_URL` with that endpoint.
3. Push to `master` (or re-run the Pages workflow). The build replaces `__CONTACT_URL__` in `index.html` with the secret.
4. Optional: in Formspree, turn on push notifications in the mobile app, or connect Slack/Telegram, to be notified instantly.

Each submission includes `place`, `datetime` and `message`, with the subject "Sapno Ki Rani: chai plan ☕". A hidden `_gotcha` field filters bots.

### Test locally

```sh
make serve                                              # preview mode: shows the thank-you, sends nothing
CONTACT_URL=https://formspree.io/f/abcdwxyz make serve  # sends a real submission
```

## Notes

- Music is off by default. The ♪ button plays a short original lullaby (pad, bass and music-box melody) generated in the browser (Web Audio), so there are no audio files or licensing concerns.
- Animations respect `prefers-reduced-motion`.
- Edit the text directly in `index.html`.
