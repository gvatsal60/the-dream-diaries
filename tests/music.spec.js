// Optional music: never autoplays, toggles, pauses with the tab, and degrades
// gracefully when Web Audio is missing or broken.
const {test, expect} = require('./support/fixtures');
const {openSite, enterDream, showSection} = require('./support/helpers');

/** Count AudioContext constructions and keep the instances for inspection. */
function instrumentAudio() {
  const Real = window.AudioContext;
  window.__audio = [];
  window.AudioContext = function(...args) {
    const ctx = new Real(...args);
    window.__audio.push(ctx);
    return ctx;
  };
  window.AudioContext.prototype = Real.prototype;
}

const contexts = (page) => page.evaluate(() => window.__audio.length);
const state = (page) => page.evaluate(() => window.__audio[0].state);

test.describe('music', () => {
  test(
      'does not create audio or play anything until tapped', async ({page}) => {
        await page.addInitScript(instrumentAudio);
        await openSite(page);
        await enterDream(page);
        for (const id of ['queen', 'appreciations', 'secret', 'meet', 'note']) {
          await showSection(page, id);
        }
        expect(await contexts(page)).toBe(0);
        await expect(page.locator('#musicBtn'))
            .toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('#musicBtn'))
            .toHaveAttribute('title', 'Soft music (off)');
      });

  test('tapping starts the music, tapping again stops it', async ({page}) => {
    await page.addInitScript(instrumentAudio);
    await openSite(page);
    const btn = page.locator('#musicBtn');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(btn).toHaveAttribute('title', 'Soft music (on)');
    expect(await contexts(page)).toBe(1);
    await expect.poll(() => state(page)).toBe('running');

    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
    await expect(btn).toHaveAttribute('title', 'Soft music (off)');
    await expect.poll(() => state(page), {timeout : 5000}).toBe('suspended');
  });

  test('turning it back on reuses the same audio context', async ({page}) => {
    await page.addInitScript(instrumentAudio);
    await openSite(page);
    const btn = page.locator('#musicBtn');
    await btn.click();
    await btn.click();
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(await contexts(page)).toBe(1);
    await expect.poll(() => state(page)).toBe('running');
  });

  test('pauses while the tab is hidden and resumes when visible',
       async ({page}) => {
         await page.addInitScript(instrumentAudio);
         await openSite(page);
         await page.locator('#musicBtn').click();
         await expect.poll(() => state(page)).toBe('running');
         const setHidden = (hidden) => page.evaluate((h) => {
           Object.defineProperty(document, 'hidden',
                                 {configurable : true, get : () => h});
           document.dispatchEvent(new Event('visibilitychange'));
         }, hidden);
         await setHidden(true);
         await expect.poll(() => state(page)).toBe('suspended');
         await setHidden(false);
         await expect.poll(() => state(page)).toBe('running');
       });

  test('is disabled when the browser has no Web Audio', async ({page}) => {
    await page.addInitScript(() => {
      delete window.AudioContext;
      delete window.webkitAudioContext;
    });
    await openSite(page);
    const btn = page.locator('#musicBtn');
    await btn.click();
    await expect(btn).toBeDisabled();
    await expect(btn).toHaveAttribute('title', 'Audio not supported');
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
  });

  test('is disabled when creating the audio context fails', async ({page}) => {
    await page.addInitScript(() => {
      window.AudioContext = function() { throw new Error('blocked'); };
    });
    await openSite(page);
    const btn = page.locator('#musicBtn');
    await btn.click();
    await expect(btn).toBeDisabled();
    await expect(btn).toHaveAttribute('title', 'Audio not supported');
  });

  test('falls back to webkitAudioContext', async ({page}) => {
    await page.addInitScript(() => {
      window.webkitAudioContext = window.AudioContext;
      delete window.AudioContext;
    });
    await openSite(page);
    const btn = page.locator('#musicBtn');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(btn).toBeEnabled();
  });
});
