.DEFAULT_GOAL := help

.PHONY: all build test serve clean help

TOP_DIR := $(shell git rev-parse --show-toplevel)
SRC_PATH := $(TOP_DIR)/src

HOST ?= 0.0.0.0
PORT ?= 0

help: ## List targets
	@grep -E '^[a-z]+:.*##' $(MAKEFILE_LIST) | sed 's/:.*## /\t/'

serve: ## Serve the site with live-reload
	@HOST=$(HOST) PORT=$(PORT) python3 $(SRC_PATH)/serve.py

docker-serve: docker-clean ## Serve the site in Docker
	@docker run --name the-dream-diaries --rm -d \
		-p 8080 \
		-e HOST=$(HOST) \
		-e PORT=8080 \
		-v "$(SRC_PATH):/app" \
		-w /app \
		python:3.12-alpine python3 serve.py
	@sleep 1
	@echo "Site: http://localhost:$$(docker port the-dream-diaries 8080 | head -1 | sed 's/.*://')"

docker-clean: ## Clean up Docker container
	@docker rm -f the-dream-diaries 2>/dev/null || true

test: ## Run tests
	@echo "Running tests..."
	@echo "No tests implemented yet."
	@echo "Tests complete."

clean: ## Clean up generated files
	@echo "Cleaning up..."
	@rm -rf .jekyll-cache
	@rm -rf .jekyll-metadata
	@rm -rf .sass-cache
	@rm -rf .DS_Store
	@rm -rf Gemfile.lock
	@echo "Clean complete."
