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
  // Paint timing entries are not recorded while Playwright's fake clock is
  // installed, so these tests use the real clock.
  test.use({fixedNow : null});

  test('marks the page with the js class before the first paint',
       async ({page}) => {
         await page.addInitScript(() => {
           window.__jsMarkedAt = null;
           new MutationObserver(() => {
             const root = document.documentElement;
             if (window.__jsMarkedAt === null && root &&
                 root.classList.contains('js')) {
               window.__jsMarkedAt = performance.now();
             }
           }).observe(document, {
             attributes : true,
             subtree : true,
             attributeFilter : [ 'class' ]
           });
         });
         await page.goto('/');
         await expect(page.locator('html')).toHaveClass(/\bjs\b/);
         const paint = await page.evaluate(
             () => new Promise((resolve) => {
               const find = () => performance.getEntriesByType('paint').find(
                   (e) => e.name === 'first-paint');
               const entry = find();
               if (entry) {
                 resolve(entry.startTime);
                 return;
               }
               new PerformanceObserver(() =>
                                           find() && resolve(find().startTime))
                   .observe({type : 'paint', buffered : true});
             }));
         const markedAt = await page.evaluate(() => window.__jsMarkedAt);
         expect(markedAt).not.toBeNull();
         expect(markedAt).toBeLessThan(paint);
         // And structurally: the marker script sits in <head>, before the
         // stylesheet.
         const order = await page.evaluate(() => {
           const kinds = [];
           for (const el of document.head.children) {
             if (el.tagName === 'SCRIPT') {
               kinds.push('script');
             } else if (el.rel === 'stylesheet' &&
                        el.href.includes('style.css')) {
               kinds.push('style');
             }
           }
           return kinds;
         });
         expect(order[0]).toBe('script');
         expect(order).toContain('style');
       });

  test('keeps the marker once start-up has finished', async ({page}) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    expect(await page.evaluate(() => window.__dreamReady)).toBe(true);
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    await expect(page.locator('#queen')).toBeHidden();
  });
});

test.describe('when script.js cannot start', () => {
  test.use({allowConsoleErrors : true});

  const expectReadable = async (page) => {
    await page.waitForLoadState('load');
    await expect(page.locator('html')).not.toHaveClass(/\bjs\b/);
    for (const id of ['welcome', 'queen', 'appreciations', 'secret', 'meet',
                      'note']) {
      await expect(page.locator('#' + id)).toBeVisible();
    }
    // Content fades in (1s transition) once the marker is removed.
    await expect
        .poll(() => page.$$eval(
                  '.reveal', (els) => els.filter((e) => {
                                           const st = getComputedStyle(e);
                                           return st.visibility === 'hidden' ||
                                                  st.opacity !== '1';
                                         })
                                          .length))
        .toBe(0);
  };

  test('falls back to a readable page if it fails to load', async ({page}) => {
    await page.route(/\/scripts\/script\.js/,
                     (route) => route.fulfill({status : 404, body : ''}));
    await page.goto('/');
    await expectReadable(page);
  });

  test('falls back to a readable page if it throws while starting',
       async ({page}) => {
         await page.route(/\/scripts\/script\.js/, (route) => route.fulfill({
           status : 200,
           contentType : 'application/javascript',
           body : 'throw new Error("broken start-up");'
         }));
         await page.goto('/');
         await expectReadable(page);
       });
});

test.describe('sparkles canvas with the stylesheet', () => {
  test('covers the screen without taking space in the page', async ({page}) => {
    await openSite(page);
    const box = await page.evaluate(() => {
      const c = document.getElementById('sparkles');
      const r = c.getBoundingClientRect();
      return {
        hidden : c.hidden,
        position : getComputedStyle(c).position,
        w : Math.round(r.width),
        h : Math.round(r.height),
        vw : innerWidth,
        vh : innerHeight,
        scrollWidth : document.documentElement.scrollWidth,
      };
    });
    expect(box.hidden).toBe(false);
    expect(box.position).toBe('absolute');
    expect(box.w).toBe(box.vw);
    expect(box.h).toBe(box.vh);
    expect(box.scrollWidth).toBeLessThanOrEqual(box.vw);
  });
});

test.describe('more failure cases', () => {
  test.use({allowConsoleErrors : true});

  test('a crash late in start-up (after reveals were set up) still falls ' +
           'back to a readable page',
       async ({page}) => {
         await page.route(/\/scripts\/script\.js/, async (route) => {
           const res = await route.fetch();
           const code = (await res.text())
                            .replace('window.__dreamReady = true;',
                                     'throw new Error("late crash");');
           await route.fulfill({response : res, body : code});
         });
         await page.goto('/');
         await page.waitForLoadState('load');
         await expect(page.locator('html')).not.toHaveClass(/\bjs\b/);
         await expect(page.locator('#note')).toBeVisible();
         await expect
             .poll(() => page.locator('#note .note')
                             .evaluate((el) => getComputedStyle(el).opacity))
             .toBe('1');
       });

  test('an error after start-up does not undo the page', async ({page}) => {
    await openSite(page);
    await page.waitForLoadState('load');
    await page.evaluate(
        () => setTimeout(() => { throw new Error('later error'); }, 0));
    await page.waitForTimeout(500);
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    await expect(page.locator('#queen')).toBeHidden();
    await enterDream(page);
    await showSection(page, 'note');
    await expect(page.locator('#note .note')).toBeVisible();
  });

  test('a slow script.js keeps the marker and the normal flow',
       async ({page}) => {
         await page.route(/\/scripts\/script\.js/, async (route) => {
           await new Promise((r) => setTimeout(r, 1500));
           await route.continue();
         });
         await page.goto('/');
         await page.waitForLoadState('load');
         expect(await page.evaluate(() => window.__dreamReady)).toBe(true);
         await expect(page.locator('html')).toHaveClass(/\bjs\b/);
         await expect(page.locator('#queen')).toBeHidden();
         await enterDream(page);
         await expect(page.locator('#queen')).toBeVisible();
       });

  test('if the stylesheet fails to load, the text is still readable and ' +
           'the page still works',
       async ({page}) => {
         await page.route(/\/styles\/style\.css/,
                          (route) => route.fulfill({status : 404, body : ''}));
         await page.goto('/');
         await page.waitForLoadState('load');
         await expect(page.locator('#welcome h1')).toBeVisible();
         await expect(page.locator('#note .note')).toBeVisible();
         expect(await page.evaluate(() => window.__dreamReady)).toBe(true);
         // The sparkles are skipped, so nothing widens or zooms the page
         // (issue #20).
         await expect(page.locator('#sparkles')).toBeHidden();
         const layout = await page.evaluate(
             () => ({
               width : innerWidth,
               scrollWidth : document.documentElement.scrollWidth,
             }));
         expect(layout.width).toBe(412); // Pixel 7 width, not zoomed out
         expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width + 16);
         // And the buttons can be tapped on a phone.
         await page.locator('#enterBtn').click();
         await expect(page.locator('body')).not.toHaveClass(/locked/);
         await page.locator('#secretBtn').click();
         await expect(page.locator('#secretMsg')).toHaveClass(/\bshow\b/);
       });

  test('without the stylesheet and without a 2D canvas, the canvas still ' +
           'takes no space',
       async ({page}) => {
         await page.addInitScript(
             () => { HTMLCanvasElement.prototype.getContext = () => null; });
         await page.route(/\/styles\/style\.css/,
                          (route) => route.fulfill({status : 404, body : ''}));
         await page.goto('/');
         await page.waitForLoadState('load');
         await expect(page.locator('#sparkles')).toBeHidden();
         const box = await page.locator('#sparkles')
                         .evaluate((el) => el.getBoundingClientRect().height);
         expect(box).toBe(0);
         await expect(page.locator('#welcome h1')).toBeVisible();
       });

  test.describe('without the stylesheet on a desktop', () => {
    test.use({
      viewport : {width : 1280, height : 800},
      isMobile : false,
      hasTouch : false,
      deviceScaleFactor : 1
    });

    test('the sparkles are skipped and the page fits the window',
         async ({page}) => {
           await page.route(/\/styles\/style\.css/,
                            (route) =>
                                route.fulfill({status : 404, body : ''}));
           await page.goto('/');
           await page.waitForLoadState('load');
           await expect(page.locator('#sparkles')).toBeHidden();
           await page.locator('#enterBtn').click();
           await expect(page.locator('body')).not.toHaveClass(/locked/);
         });
  });

  test('a script that never ran leaves no WhatsApp or music controls broken',
       async ({page}) => {
         await page.route(/\/scripts\/script\.js/,
                          (route) => route.fulfill({status : 404, body : ''}));
         await page.goto('/');
         await page.waitForLoadState('load');
         // The closing link still has a valid static WhatsApp URL.
         const href = await page.locator('#waHello').getAttribute('href');
         expect(new URL(href).searchParams.get('text')).toBe('Hi ✨');
         // Tapping buttons without the script does nothing harmful.
         await page.locator('#enterBtn').click();
         await page.locator('#musicBtn').click();
         await expect(page.locator('#welcome h1')).toBeVisible();
       });
});

test.describe('a page cached from before the head marker', () => {
  // Pre-change HTML has no inline marker script; the new stylesheet and
  // script must still give the normal locked, reveal-on-scroll flow.
  const legacy = (html) =>
      html.replace(/<!-- Marks that JavaScript runs[\s\S]*?<\/script>\n/, '');

  test('keeps the locked start and reveals', async ({page}) => {
    await openSite(page, {transform : legacy});
    expect(await page.evaluate(
               () => [...document.head.querySelectorAll('script')].length))
        .toBe(0);
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    await expect(page.locator('#queen')).toBeHidden();
    await expect(page.locator('#note .note')).not.toHaveClass(/\bin\b/);
    await enterDream(page);
    await showSection(page, 'note');
    await expect(page.locator('#note .note')).toBeVisible();
  });
});
