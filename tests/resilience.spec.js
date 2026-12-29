// The page keeps working when browser features are missing, motion is reduced,
// the tab is hidden, or an older cached HTML page meets the new script.
const {test, expect} = require('./support/fixtures');
const {
  openSite,
  enterDream,
  showSection,
  fillMeet,
  waitForWhatsApp,
} = require('./support/helpers');

/** Count how many pixels of the sparkles canvas have been painted. */
const paintedPixels = (page) => page.evaluate(() => {
  const c = document.getElementById('sparkles');
  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 0) {
      n += 1;
    }
  }
  return n;
});

test.describe('sparkles canvas', () => {
  test('draws floating sparkles with normal motion', async ({page}) => {
    await openSite(page);
    await expect.poll(() => paintedPixels(page), {timeout : 15000})
        .toBeGreaterThan(0);
  });

  test('the page still works without a 2D canvas', async ({page, whatsapp}) => {
    await page.addInitScript(
        () => { HTMLCanvasElement.prototype.getContext = () => null; });
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'secret');
    await page.locator('#secretBtn').click();
    await expect(page.locator('#secretMsg')).toHaveClass(/\bshow\b/);
    await showSection(page, 'meet');
    await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
    await page.locator('#meetWhatsApp').click();
    await waitForWhatsApp(whatsapp);
  });

  test('does not stack animation loops when the tab is hidden and shown',
       async ({page}) => {
         await page.addInitScript(() => {
           const real = window.requestAnimationFrame.bind(window);
           window.__raf = 0;
           window.requestAnimationFrame = (cb) => {
             window.__raf += 1;
             return real(cb);
           };
         });
         await openSite(page);
         const rate = async () => {
           const before = await page.evaluate(() => window.__raf);
           await page.waitForTimeout(1000);
           return (await page.evaluate(() => window.__raf)) - before;
         };
         const baseline = await rate();
         for (let i = 0; i < 3; i += 1) {
           await page.evaluate(() => {
             Object.defineProperty(document, 'hidden',
                                   {configurable : true, get : () => true});
             document.dispatchEvent(new Event('visibilitychange'));
             Object.defineProperty(document, 'hidden',
                                   {configurable : true, get : () => false});
             document.dispatchEvent(new Event('visibilitychange'));
           });
         }
         const after = await rate();
         expect(after).toBeLessThan(baseline * 1.5 + 5);
       });
});

test.describe('without IntersectionObserver', () => {
  test.beforeEach(async ({page}) => {
    await page.addInitScript(() => { delete window.IntersectionObserver; });
  });

  test('shows all content straight away', async ({page}) => {
    await openSite(page);
    const notRevealed = await page.$$eval(
        '.reveal',
        (els) => els.filter((e) => !e.classList.contains('in')).length);
    expect(notRevealed).toBe(0);
  });

  test('content stays visible after a replay', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'note');
    await page.locator('#replayBtn2').click();
    await expect(page.locator('body')).toHaveClass(/locked/, {timeout : 10000});
    const notRevealed = await page.$$eval(
        '.reveal',
        (els) => els.filter((e) => !e.classList.contains('in')).length);
    expect(notRevealed).toBe(0);
  });
});

test.describe('reduced motion', () => {
  test.use({reducedMotion : 'reduce'});

  test('turns off smooth scrolling, clouds and parallax', async ({page}) => {
    await openSite(page);
    expect(await page.evaluate(
               () => getComputedStyle(document.documentElement).scrollBehavior))
        .toBe('auto');
    await expect(page.locator('.cloud').first()).toBeHidden();
    await enterDream(page);
    await showSection(page, 'note');
    const moved = await page.locator('#welcome .moon')
                      .evaluate((el) => el.style.translate);
    expect(moved).toBe('');
  });

  test('draws no sparkles, even when the secret is revealed',
       async ({page}) => {
         await openSite(page);
         await enterDream(page);
         await showSection(page, 'secret');
         await page.locator('#secretBtn').click();
         await page.waitForTimeout(1500);
         expect(await paintedPixels(page)).toBe(0);
       });

  test('still reveals content and runs the replay', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'note');
    await expect(page.locator('#note .note')).toBeVisible();
    await page.locator('#replayBtn2').click();
    await expect(page.locator('body')).toHaveClass(/locked/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test.describe('an older cached page with the new script', () => {
  // Simulates a browser that cached the page from before the WhatsApp
  // update: no closing WhatsApp button and no label span on the main button.
  const oldPage = (html) =>
      html.replace(/<a [^>]*id="waHello"[\s\S]*?<\/a>/, '')
          .replace(/<span id="meetWaLabel">([\s\S]*?)<\/span>/, '$1');

  test('loads without errors and keeps the rest of the page working',
       async ({page, whatsapp}) => {
         await openSite(page, {transform : oldPage});
         await expect(page.locator('#waHello')).toHaveCount(0);
         await enterDream(page);
         await showSection(page, 'secret');
         await page.locator('#secretBtn').click();
         await expect(page.locator('#secretMsg')).toHaveClass(/\bshow\b/);
         await page.locator('#musicBtn').click();
         await expect(page.locator('#musicBtn'))
             .toHaveAttribute('aria-pressed', 'true');
         await showSection(page, 'meet');
         await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
         await page.locator('#meetWhatsApp').click();
         await waitForWhatsApp(whatsapp);
         await page.locator('#replayBtn').click();
         await expect(page.locator('body')).toHaveClass(/locked/, {
           timeout : 10000
         });
       });
});

test.describe('without JavaScript', () => {
  test.use({javaScriptEnabled : false});

  test('the welcome text can still be read', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('#welcome h1')).toBeVisible();
  });

  test('every section and its text is visible', async ({page}) => {
    await page.goto('/');
    for (const id of ['welcome', 'queen', 'appreciations', 'secret', 'meet',
                      'note']) {
      await expect(page.locator('#' + id)).toBeVisible();
    }
    const hidden = await page.$$eval(
        '.reveal', (els) => els.filter((e) => {
                                 const st = getComputedStyle(e);
                                 return st.visibility === 'hidden' ||
                                        st.opacity === '0';
                               })
                                .length);
    expect(hidden).toBe(0);
  });

  test('the page can be scrolled to the closing note', async ({page}) => {
    await page.goto('/');
    await page.locator('#note .note').scrollIntoViewIfNeeded();
    await expect(page.locator('#note .note')).toBeInViewport();
  });

  test('the secret stays hidden', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('#secretMsg')).toBeHidden();
  });
});

test.describe('with JavaScript', () => {
  test('marks the page with the js class before the first paint',
       async ({page}) => {
         await page.goto('/');
         await expect(page.locator('html')).toHaveClass(/\bjs\b/);
       });
});
