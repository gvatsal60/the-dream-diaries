// Page load: metadata, assets, favicons and console health.
const {test, expect} = require('./support/fixtures');
const {openSite, enterDream, showSection} = require('./support/helpers');

test.describe('page load', () => {
  test('has the right title, language and meta tags', async ({page}) => {
    await openSite(page);
    await expect(page).toHaveTitle('Sapno Ki Rani 👑');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="viewport"]'))
        .toHaveAttribute('content', /width=device-width/);
    await expect(page.locator('meta[name="description"]'))
        .toHaveAttribute('content', /digital fairytale/);
    await expect(page.locator('meta[name="theme-color"]'))
        .toHaveAttribute('content', '#0b0b2b');
  });

  test('renders in standards mode (no quirks mode)', async ({page}) => {
    await openSite(page);
    expect(await page.evaluate(() => document.compatMode)).toBe('CSS1Compat');
  });

  test('every local asset loads without errors', async ({page}) => {
    const failures = [];
    page.on('response', (r) => {
      if (r.url().startsWith('http://127.0.0.1') && r.status() >= 400) {
        failures.push(`${r.status()} ${r.url()}`);
      }
    });
    page.on('requestfailed', (r) => {
      if (r.url().startsWith('http://127.0.0.1')) {
        failures.push(`failed ${r.url()}`);
      }
    });
    await openSite(page);
    await enterDream(page);
    for (const id of ['queen', 'appreciations', 'secret', 'meet', 'note']) {
      await showSection(page, id);
    }
    expect(failures).toEqual([]);
  });

  test('every favicon link points to a real image', async ({page, request}) => {
    await openSite(page);
    const links = await page.$$eval(
        'link[rel~="icon"], link[rel="apple-touch-icon"]',
        (els) => els.map((l) => ({rel : l.rel, href : l.href, type : l.type})));
    expect(links.map((l) => l.rel)).toEqual([
      'icon', 'icon', 'icon', 'apple-touch-icon'
    ]);
    const expectedType = {
      svg : 'image/svg+xml',
      png : 'image/png',
      ico : 'image/x-icon'
    };
    for (const link of links) {
      const response = await request.get(link.href);
      expect(response.status(), link.href).toBe(200);
      const ext = link.href.split('.').pop();
      expect(response.headers()['content-type'], link.href)
          .toContain(expectedType[ext]);
      expect((await response.body()).length, link.href).toBeGreaterThan(100);
    }
  });

  test('stylesheet and script URLs are versioned for cache busting',
       async ({page}) => {
         await openSite(page);
         await expect(page.locator('link[href^="styles/style.css"]'))
             .toHaveAttribute('href', /\?v=\w+/);
         await expect(page.locator('script[src^="scripts/script.js"]'))
             .toHaveAttribute('src', /\?v=\w+/);
       });

  test('never uses wa.me links, which break emoji', async ({page, request}) => {
    await openSite(page);
    expect(await page.content()).not.toContain('wa.me/');
    const script = await request.get('/scripts/script.js');
    // The explanatory comment may mention wa.me; no code may build such a URL.
    expect(await script.text()).not.toMatch(/['"]https:\/\/wa\.me/);
  });

  test('has no console errors through a full visit', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    for (const id of ['queen', 'appreciations', 'secret', 'meet', 'note']) {
      await showSection(page, id);
    }
    // The consoleErrors fixture asserts there were none.
  });
});
