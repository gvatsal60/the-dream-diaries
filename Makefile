# Sapno Ki Rani - static site tasks. No dependencies beyond make (and node/zip if present).
DIST    := dist
FILES   := index.html style.css script.js
VERSION ?= $(shell git describe --tags --always 2>/dev/null || echo dev)
PORT    ?= 8000

.PHONY: all build check test serve zip clean help

all: build

help: ## List targets
	@grep -E '^[a-z]+:.*##' $(MAKEFILE_LIST) | sed 's/:.*## /\t/'

check: ## Syntax-check the JavaScript (skipped if node is missing)
	@if command -v node >/dev/null; then node --check script.js && echo "script.js OK"; else echo "node not found, skipping check"; fi

test: check ## Alias for check (run by CI and checkmake)

build: check ## Copy the site into dist/ (what GitHub Pages publishes)
	@rm -rf $(DIST) && mkdir -p $(DIST)
	@cp $(FILES) $(DIST)/
	@touch $(DIST)/.nojekyll
	@echo "Built into $(DIST)/"

serve: build ## Preview locally at http://localhost:$(PORT)
	@cd $(DIST) && python3 -m http.server $(PORT)

zip: build ## Package dist/ as sapno-ki-rani-<version>.zip
	@cd $(DIST) && zip -qr ../sapno-ki-rani-$(VERSION).zip .
	@echo "Created sapno-ki-rani-$(VERSION).zip"

clean: ## Remove build output
	@rm -rf $(DIST) sapno-ki-rani-*.zip
