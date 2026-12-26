# Sapno Ki Rani 👑

A small, dreamy, static appreciation page. Plain HTML, CSS and vanilla JavaScript. No build step, backend or API keys.

## Files

- `index.html` – structure and content
- `style.css` – styling, animations, responsive layout
- `script.js` – stars, sparkles, reveals, parallax, replay, optional music

Fonts (Poppins, Playfair Display) load from Google Fonts. If offline, system fonts are used.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Deploy on GitHub Pages

1. Create a GitHub repository and push these files to the `main` branch (at the repository root, so `index.html` is at the top level).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to "Deploy from a branch". Choose branch `main` and folder `/ (root)`, then save.
4. After a minute the site is live at `https://<your-username>.github.io/<repository-name>/`.

All asset paths are relative, so it works under a repository sub-path.

## Notes

- Music is off by default. The ♪ button starts a soft ambient pad generated in the browser (Web Audio), so there are no audio files or licensing concerns.
- Animations respect `prefers-reduced-motion`.
- Edit the text directly in `index.html`.
