<!-- markdownlint-disable-next-line MD041 -->
<p align="center">
  <a href="https://gvatsal60.github.io/the-dream-diaries/">
    <img src="docs/assets/banner.svg" alt="Sapno Ki Rani: a starry midnight sky with a glowing crescent moon" width="100%">
  </a>
</p>

<p align="center">
  <b>A tiny digital fairytale for someone who makes ordinary days feel a little more magical.</b><br>
  <sub>Starry skies, a glowing moon, a hidden message and one small ask. Mobile first, zero dependencies.</sub>
</p>

<p align="center">
  <a href="https://gvatsal60.github.io/the-dream-diaries/"><img src="https://img.shields.io/badge/%E2%9C%A8_Enter_the_Dream-Live_Demo-c9b8ff?style=for-the-badge&labelColor=1a1446" alt="Live demo"></a>
</p>

<p align="center">
  <a href="https://github.com/gvatsal60/the-dream-diaries/actions/workflows/jekyll-gh-pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/gvatsal60/the-dream-diaries/jekyll-gh-pages.yml?branch=master&label=pages&logo=github" alt="GitHub Pages deploy"></a>
  <a href="https://results.pre-commit.ci/latest/github/gvatsal60/the-dream-diaries/master"><img src="https://results.pre-commit.ci/badge/github/gvatsal60/the-dream-diaries/master.svg" alt="pre-commit.ci status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-blue.svg" alt="License: Apache 2.0"></a>
  <img src="https://img.shields.io/github/last-commit/gvatsal60/the-dream-diaries" alt="Last commit">
  <img src="https://img.shields.io/github/repo-size/gvatsal60/the-dream-diaries" alt="Repo size">
  <img src="https://img.shields.io/github/stars/gvatsal60/the-dream-diaries" alt="GitHub stars">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black" alt="Vanilla JavaScript">
  <img src="https://img.shields.io/badge/Web_Audio-original_music-f6c1d9" alt="Web Audio">
  <img src="https://img.shields.io/badge/dependencies-0-success" alt="Zero dependencies">
</p>

<p align="center">
  <a href="#-preview">Preview</a> ·
  <a href="#-the-journey">The journey</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-make-it-yours">Make it yours</a> ·
  <a href="#-deployment">Deployment</a>
</p>

---

## 🌙 About

**Sapno Ki Rani** (*"Queen of Dreams"*) is a small, cinematic appreciation page. It mixes a modern night-sky look with a touch of Bollywood nostalgia. The goal is simple: make someone smile and think *"that's actually really sweet"*, with no pressure attached.

> [!NOTE]
> This is an appreciation page, not a proposal. The tone is warm, playful and a little mysterious by design.

## 📸 Preview

<p align="center">
  <img src="docs/assets/preview-1.jpg" alt="Welcome screen, Sapno Ki Rani title and the three appreciation cards on a phone" width="100%">
</p>
<p align="center">
  <img src="docs/assets/preview-2.jpg" alt="The hidden message reveal, the chai meetup form and the closing note on a phone" width="100%">
</p>

## 🗺️ The journey

| # | Scene | What happens |
| :-: | --- | --- |
| 1 | **Welcome to a Little Dream** | A starry sky and a glowing crescent moon. *"Kabhi Kabhi Kuch Log..."* and an **Enter the Dream ✨** button. |
| 2 | **Sapno Ki Rani 👑** | A shimmering title with a bobbing crown and floating sparkles. |
| 3 | **Three Little Appreciations** | Glass cards for *Your Smile ☀️*, *Your Vibe ✨* and *Your Presence 🌸* that lift on hover or tap. |
| 4 | **A Little Secret** | **Ek Secret Bataun? 🤫** reveals a message with a sparkle burst. |
| 5 | **Ek Chai Pe Milein? ☕** | She picks a place and a date and time, then sends it to you on WhatsApp with one tap. |
| 6 | **A Little Note** | A closing note under the moon, and a button to replay the whole dream. |

## ✨ Features

- 🌌 **Cinematic night sky:** CSS-generated twinkling stars, drifting clouds, a CSS crescent moon and canvas sparkles. No image files.
- 📱 **Mobile first:** built for a phone screen first, then scales up to tablets and desktops. Uses safe-area insets and `svh` units.
- 🎬 **Smooth motion:** scroll-triggered reveals, light parallax and micro-interactions. The animation loop pauses when the tab is hidden.
- 🎵 **Original music:** a soft music-box lullaby generated live with the Web Audio API. It only plays after a tap, so nothing autoplays and there's no licensing to worry about.
- 💬 **WhatsApp in one tap:** place (with suggestions), date and time (past dates blocked) and an optional note open WhatsApp as a pre-filled message. No backend, no email service and no phone number in the code.
- 🔁 **Replay:** relive the whole experience from the start with one tap.
- ♿ **Accessible:** respects `prefers-reduced-motion`, keeps not-yet-revealed content out of the tab order and screen readers (when JavaScript runs; without it, everything is shown and readable), and has visible focus styles and ARIA labels.
- 🪶 **Lightweight:** plain HTML, CSS and JavaScript. No framework and no build step.

## 🚀 Quick start

```sh
git clone https://github.com/gvatsal60/the-dream-diaries.git
cd the-dream-diaries
make serve          # prints the local URL (random free port)
```

Other ways to run it:

```sh
PORT=8000 make serve   # fixed port
make docker-serve      # serve from a python:3.12-alpine container
make help              # list all targets
```

> [!TIP]
> Open the page on your phone to see it the way it was designed: connect to the same Wi-Fi, run `PORT=8000 make serve`, then visit `http://<your-computer-ip>:8000`.

A [Dev Container](.devcontainer/devcontainer.json) is included if you prefer VS Code or Codespaces.

## 🎨 Make it yours

| What | Where |
| --- | --- |
| Text in every section | [`src/index.html`](src/index.html) |
| Colors, fonts and spacing (CSS custom properties in `:root`) | [`src/styles/style.css`](src/styles/style.css) |
| Animations, form handling and music | [`src/scripts/script.js`](src/scripts/script.js) |
| Optional WhatsApp number | `data-whatsapp` on `<section id="meet">` in [`src/index.html`](src/index.html) |
| Place suggestions | the `<datalist id="placeIdeas">` in [`src/index.html`](src/index.html) |

### 💬 WhatsApp replies

Replies go through WhatsApp with a pre-filled message, using official [click-to-chat](https://faq.whatsapp.com/5913398998672934) links (`api.whatsapp.com/send`). The shorter `wa.me` form isn't used because its redirect turns emoji into `�`. There's no backend, no email service and no phone number in the code.

- **Haan, WhatsApp karo ☕** (meetup form) checks that a place and time are filled in, then opens WhatsApp (the app on phones, WhatsApp Web on desktop) with this message:

  ```text
  Haan, chalo! ☕

  📍 Place: A cozy chai tapri
  🕰 When: Sat, 9 Jan, 5:30 pm
  💌 Pakka?
  ```

- **Kuch kehna hai? 💬** (closing note) opens WhatsApp with just "Hi ✨", so she can write whatever she likes. (WhatsApp rejects a link with no number and no text, so this greeting is always included, with or without a number.)

Because no number is set, WhatsApp asks her which chat to send the message to. She picks yours, and the message only goes out when she taps **Send**.

> [!TIP]
> To skip the chat picker, put a number in `data-whatsapp` on `<section id="meet">` in [`src/index.html`](src/index.html): country code followed by the number, digits only (for example `919876543210`). The repository is public, so that number would be visible to anyone.

## 🌐 Deployment

The site is deployed to **GitHub Pages** by [`jekyll-gh-pages.yml`](.github/workflows/jekyll-gh-pages.yml). The workflow runs on pushes to `master` or `main` (or manually), builds `src/` with Jekyll, and publishes it only when the run is on the repository's **default branch**. Builds on other branches are not deployed.

To deploy your own copy:

1. Fork the repository.
2. Open the fork's **Actions** tab and click **I understand my workflows, go ahead and enable them**. GitHub disables workflows on new forks until you do this.
3. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Push to your fork's default branch (`master` unless you changed it), or run the workflow from the **Actions** tab. Your site appears at `https://<your-username>.github.io/the-dream-diaries/`.

All asset paths are relative, so the site works under a repository sub-path.

## 📁 Project structure

```text
the-dream-diaries/
├── src/                      # Everything that gets published
│   ├── index.html            # Content and structure of all six scenes
│   ├── styles/style.css      # Visual design, animations, responsive layout
│   ├── scripts/script.js     # Stars, sparkles, reveals, form, music, replay
│   ├── images/               # Favicon (SVG + PNG) and Apple touch icon
│   └── serve.py              # Tiny local static server used by `make serve`
├── docs/assets/              # README banner and previews
├── .github/
│   ├── workflows/            # Pages deploy, Trivy scan, bot PR automation
│   └── dependabot.yaml       # Dependency updates
├── .devcontainer/            # Ready-to-code dev environment
├── .pre-commit-config.yaml   # Linters and formatters (pre-commit.ci)
├── tests/                    # Playwright end-to-end tests
├── playwright.config.js      # Test configuration
├── package.json              # Test dependencies (Playwright)
├── Makefile                  # serve, docker-serve, test, test-python, docker-test, clean
└── Gemfile                   # GitHub Pages / Jekyll
```

## 🛡️ Quality

- [pre-commit](https://pre-commit.com) hooks (ESLint, JSHint, markdownlint, actionlint, codespell, gitleaks and more) run on every PR through **pre-commit.ci**.
- **Trivy** scans the repository for vulnerabilities and **Dependabot** keeps dependencies current.
- Run the hooks locally:

  ```sh
  pip install pre-commit
  pre-commit run --all-files
  ```

## 🧪 Tests

End-to-end tests in [`tests/`](tests) use [Playwright](https://playwright.dev) to drive the real page in Chromium, on a phone-sized screen by default. They run on every pull request through [`e2e-tests.yaml`](.github/workflows/e2e-tests.yaml).

```sh
make test             # installs the test tools on first run, then runs everything
make test-python      # only the Python tests for src/serve.py
make docker-test      # everything inside Docker (no Node.js or browser needed)
npm run test:report   # opens the HTML report of the last run
```

`make test` runs `make test-setup` first. That installs the npm packages and Chromium (plus Chromium's system libraries on Debian/Ubuntu, which may ask for sudo) only when something is missing: on the first run, after `package.json` or `package-lock.json` changes, or when Chromium has been removed. Setup runs that start together wait for each other. CI uses the same `make test`. `make docker-test` builds [`tests/Dockerfile`](tests/Dockerfile) from the official Playwright image, copies in only the files the tests need, and copies the HTML report to `tests/report`. It fails if the tests fail or the report cannot be copied, and parallel runs use separate containers.

The Python unit tests ([`tests/serve_test.py`](tests/serve_test.py), for `make serve`) also run as part of the Playwright suite, from `tests/dev-server.spec.js`, so `make test`, `make docker-test` and CI all include them.

| Spec | What it checks |
| --- | --- |
| `load` | Title and meta tags, standards mode, every asset and favicon loads, versioned CSS/JS, no `wa.me` links, no console errors |
| `landing` | Locked start, star count per screen size, Enter the Dream, short screens, keyboard focus |
| `sections` | Scroll reveals, card copy, layout and hover/focus lift, the secret, parallax |
| `meet` | Every validation case, the exact WhatsApp message (emoji, Hindi, special characters, trimming, notes), resending, blocked popups, configured numbers, time zones |
| `closing` | The "Kuch kehna hai?" link with and without a number and without JavaScript |
| `replay` | Both replay buttons reset everything, replaying twice, cancelling a replay |
| `music` | No autoplay, on/off, reusing the audio context, tab hidden, missing or broken Web Audio |
| `resilience` | No 2D canvas, no IntersectionObserver, reduced motion, hidden tabs, an older cached page, no JavaScript |
| `responsive` | No sideways overflow and buttons on screen from 320px phones to 1920px desktops, plus landscape |
| `dev-server` | `make serve` (started through make, on a free port) serves the page the same way GitHub Pages does |
| `test-server` | The test server only serves files from `src/`: encoded `..`, backslashes, NUL bytes, nested paths, sibling folders like `src-x/` and symlinks leading out of `src/` are refused; malformed encoding gets a 400 |

Each run starts its own server on a free port and writes to its own `tests/results/run-<port>/` folder, so runs never share a server. WhatsApp links are intercepted, so the tests never open WhatsApp, and any test that opens a `wa.me` link fails. The clock is fixed to 1 Jan 2027, 10:00 IST so date checks are repeatable.

Tests for known bugs are marked with `knownBug(<issue>)`. They are expected to fail and link to their GitHub issue. When a bug is fixed, Playwright reports the test as unexpectedly passing, so the marker can be removed.

## 🤝 Contributing

Ideas, fixes and new little touches are welcome. Please read the [contribution guidelines](https://github.com/gvatsal60/.github/blob/HEAD/CONTRIBUTING.md) before opening a pull request.

## 📄 License

Licensed under the [Apache License 2.0](LICENSE).

## 💫 Acknowledgments

- Fonts: [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) and [Poppins](https://fonts.google.com/specimen/Poppins) from Google Fonts.
- Replies through [WhatsApp click-to-chat](https://faq.whatsapp.com/5913398998672934).
- Badges by [Shields.io](https://shields.io).

---

<p align="center">
  <sub>Made with a little imagination &amp; a lot of stardust. ✨</sub>
</p>
