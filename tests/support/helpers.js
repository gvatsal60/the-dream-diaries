// Helpers shared by the specs.
const {expect} = require('@playwright/test');

/**
 * Open the site. `transform` can rewrite the served index.html, for example to
 * configure a WhatsApp number or to simulate an older cached page.
 */
async function openSite(page, {transform} = {}) {
  if (transform) {
    await page.route((url) => url.pathname === '/' ||
                              url.pathname.endsWith('/index.html'),
                     async (route) => {
                       const response = await route.fetch();
                       const body = transform(await response.text());
                       await route.fulfill({response, body});
                     });
  }
  await page.goto('/');
  // The script has run once the stars exist.
  await expect(page.locator('#stars .star').first()).toBeAttached();
}

/**
 * Tap "Enter the Dream" and wait until the page is unlocked. On short screens
 * the button starts below the fold and only fades in once scrolled to, as it
 * would when a visitor scrolls down.
 */
async function enterDream(page) {
  const btn = page.locator('#enterBtn');
  await btn.evaluate((el) => el.scrollIntoView({block : 'center'}));
  await expect(btn).toHaveClass(/\bin\b/);
  await btn.click();
  await expect(page.locator('body')).not.toHaveClass(/locked/);
}

/** Jump to a section and wait for its first reveal animation to start. */
async function showSection(page, id) {
  await page.evaluate((sectionId) =>
                          document.getElementById(sectionId).scrollIntoView(
                              {behavior : 'instant', block : 'start'}),
                      id);
  const firstReveal = page.locator(`#${id} .reveal`).first();
  if (await firstReveal.count()) {
    await expect(firstReveal).toHaveClass(/\bin\b/);
  }
}

/** Fill the meetup form. Only the given fields are touched. */
async function fillMeet(page, {place, time, note} = {}) {
  if (place !== undefined) {
    await page.locator('#meetPlace').fill(place);
  }
  if (time !== undefined) {
    await page.locator('#meetTime').fill(time);
  }
  if (note !== undefined) {
    await page.locator('#meetNote').fill(note);
  }
}

/** Parse a recorded WhatsApp URL into its parts. */
function parseWhatsApp(url) {
  const u = new URL(url);
  return {
    host : u.host,
    path : u.pathname,
    phone : u.searchParams.get('phone'),
    text : u.searchParams.get('text'),
    raw : url,
  };
}

/** Wait until at least `count` WhatsApp links have been opened. */
async function waitForWhatsApp(opened, count = 1) {
  await expect.poll(() => opened.length).toBeGreaterThanOrEqual(count);
  return parseWhatsApp(opened[count - 1]);
}

/** The site's HTML with a WhatsApp number configured. */
function withNumber(number) {
  return (html) =>
             html.replace('data-whatsapp=""', `data-whatsapp="${number}"`);
}

module.exports = {
  openSite,
  enterDream,
  showSection,
  fillMeet,
  parseWhatsApp,
  waitForWhatsApp,
  withNumber,
};
