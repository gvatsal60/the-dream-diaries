# Sapno Ki Rani - static site tasks. No dependencies beyond make (and node/zip if present).
DIST    := dist
FILES   := index.html style.css script.js
VERSION ?= $(shell git describe --tags --always 2>/dev/null || echo dev)
PORT    ?= 8000
# Formspree (or similar) endpoint for the meet form. Read from the environment in CI.
CONTACT_URL ?=

.PHONY: all build check serve zip clean help

all: build

help: ## List targets
	@grep -E '^[a-z]+:.*##' $(MAKEFILE_LIST) | sed 's/:.*## /\t/'

check: ## Syntax-check the JavaScript (skipped if node is missing)
	@if command -v node >/dev/null; then node --check script.js && echo "script.js OK"; else echo "node not found, skipping check"; fi

build: check ## Copy the site into dist/ (what GitHub Pages publishes)
	@rm -rf $(DIST) && mkdir -p $(DIST)
	@cp $(FILES) $(DIST)/
	@touch $(DIST)/.nojekyll
	@if [ -n "$(CONTACT_URL)" ]; then \
		case "$(CONTACT_URL)" in https://*) ;; *) echo "CONTACT_URL must start with https://"; exit 1;; esac; \
		sed -i.bak 's|__CONTACT_URL__|$(subst &,\&,$(subst |,\|,$(CONTACT_URL)))|' $(DIST)/index.html && rm -f $(DIST)/index.html.bak; \
		echo "Meet form endpoint injected"; \
	else echo "CONTACT_URL not set: meet form runs in preview mode (nothing is sent)"; fi
	@echo "Built into $(DIST)/"

serve: build ## Preview locally at http://localhost:$(PORT)
	@cd $(DIST) && python3 -m http.server $(PORT)

zip: build ## Package dist/ as sapno-ki-rani-<version>.zip
	@cd $(DIST) && zip -qr ../sapno-ki-rani-$(VERSION).zip .
	@echo "Created sapno-ki-rani-$(VERSION).zip"

clean: ## Remove build output
	@rm -rf $(DIST) sapno-ki-rani-*.zip
