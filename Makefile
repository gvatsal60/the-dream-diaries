.DEFAULT_GOAL := help

.PHONY: all help serve docker-serve docker-clean test test-setup test-python docker-test clean

# Falls back to the current folder outside a git checkout (e.g. in Docker).
TOP_DIR := $(shell git rev-parse --show-toplevel 2>/dev/null || pwd)
SRC_PATH := $(TOP_DIR)/src

HOST ?= 0.0.0.0
PORT ?= 0

all: serve ## Serve the site

help: ## List targets
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | sed 's/:.*## /\t/'

serve: ## Serve the site with live-reload
	@HOST=$(HOST) PORT=$(PORT) python3 $(SRC_PATH)/serve.py

DOCKER_NAME := the-dream-diaries
DOCKER_IMAGE := python:3.12-alpine
DOCKER_RUN := docker run --name $(DOCKER_NAME) --rm -d -p 8080 \
	-e HOST=$(HOST) -e PORT=8080 -v "$(SRC_PATH):/app" -w /app \
	$(DOCKER_IMAGE) python3 serve.py

docker-serve: docker-clean ## Serve the site in Docker
	@$(DOCKER_RUN)
	@sleep 1
	@echo "Site: http://localhost:$$(docker port $(DOCKER_NAME) 8080 | head -1 | sed 's/.*://')"

docker-clean: ## Clean up Docker container
	@docker rm -f $(DOCKER_NAME) 2>/dev/null || true

# Installs once, and again only when package-lock.json changes.
TEST_STAMP := node_modules/.test-setup

$(TEST_STAMP): package-lock.json
	@npm ci
	@npx playwright install --with-deps chromium
	@touch $@

test-setup: $(TEST_STAMP) ## Install the test tools (Node.js packages, Chromium and, on Linux, its system libraries)

test: test-setup ## Run the end-to-end tests (includes the Python tests)
	@npx playwright test

test-python: ## Run only the Python tests for src/serve.py
	@python3 -m unittest discover -s tests -p '*_test.py' -v

TEST_IMAGE := the-dream-diaries-test
TEST_CONTAINER := the-dream-diaries-test-run

docker-test: ## Run all tests in Docker (report copied to tests/report)
	@docker build -f tests/Dockerfile -t $(TEST_IMAGE) $(TOP_DIR)
	@docker rm -f $(TEST_CONTAINER) >/dev/null 2>&1 || true
	@docker run --name $(TEST_CONTAINER) $(TEST_IMAGE); status=$$?; \
		docker cp $(TEST_CONTAINER):/app/tests/report $(TOP_DIR)/tests/ >/dev/null 2>&1; \
		docker rm $(TEST_CONTAINER) >/dev/null; exit $$status

clean: ## Clean up generated files
	@echo "Cleaning up..."
	@rm -rf .jekyll-cache .jekyll-metadata .sass-cache .DS_Store Gemfile.lock
	@echo "Clean complete."
