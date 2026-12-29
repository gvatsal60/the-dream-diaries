# Runs the end-to-end and Python tests in the official Playwright image, so
# no Node.js, browser or system libraries are needed on the host.
# Used by `make docker-test`; the version matches @playwright/test in
# package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble

# make and python3 are used by the dev-server tests (`make serve`, serve.py).
RUN apt-get update \
    && apt-get install -y --no-install-recommends make python3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown pwuser:pwuser /app
USER pwuser

COPY --chown=pwuser:pwuser package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY --chown=pwuser:pwuser . .

ENV CI=1
CMD ["npx", "playwright", "test"]
