// Landing screen: locked state, stars, "Enter the Dream" and keyboard access.
const {test, expect} = require('./support/fixtures');
const {openSite, enterDream} = require('./support/helpers');

test.describe('landing', () => {
  test('shows the welcome copy', async ({page}) => {
    await openSite(page);
    const hero = page.locator('#welcome');
    await expect(hero.locator('.eyebrow'))
        .toHaveText('Welcome to a little dream');
    await expect(hero.locator('h1')).toHaveText('Kabhi Kabhi Kuch Log...');
    await expect(hero.locator('.lead'))
        .toHaveText('Bina kisi wajah ke din ko aur khoobsurat bana dete hain.');
    await expect(page.locator('#enterBtn')).toHaveText('Enter the Dream ✨');
  });

  test(
      'starts locked: later sections are hidden and the page cannot scroll',
      async ({page}) => {
        await openSite(page);
        await expect(page.locator('body')).toHaveClass(/locked/);
        for (const id of ['queen', 'appreciations', 'secret', 'meet', 'note']) {
          await expect(page.locator('#' + id)).toBeHidden();
        }
        const scrollable = await page.evaluate(
            () => document.documentElement.scrollHeight > innerHeight + 1);
        expect(scrollable).toBe(false);
      });

  test('Enter the Dream unlocks the page and scrolls to Sapno Ki Rani',
       async ({page}) => {
         await openSite(page);
         await enterDream(page);
         await expect(page.locator('#queen')).toBeVisible();
         await expect
             .poll(() => page.evaluate(
                       () => Math.abs(document.getElementById('queen')
                                          .getBoundingClientRect()
                                          .top)))
             .toBeLessThan(5);
       });

  test.describe('on a short screen', () => {
    test.use({viewport : {width : 320, height : 300}});

    test('the Enter button can be scrolled to and tapped', async ({page}) => {
      await openSite(page);
      const scrollable = await page.evaluate(
          () => document.documentElement.scrollHeight > innerHeight);
      expect(scrollable).toBe(true);
      await enterDream(page);
    });
  });

  test.describe('stars', () => {
    test('creates 70 stars on a phone', async ({page}) => {
      await openSite(page);
      await expect(page.locator('#stars .star')).toHaveCount(70);
    });

    test.describe('on a wide screen', () => {
      test.use({
        viewport : {width : 1366, height : 768},
        isMobile : false,
        hasTouch : false
      });
      test('creates 140 stars', async ({page}) => {
        await openSite(page);
        await expect(page.locator('#stars .star')).toHaveCount(140);
      });
    });

    test('places every star inside the sky', async ({page}) => {
      await openSite(page);
      const positions = await page.$$eval(
          '#stars .star',
          (els) => els.map(
              (s) => [parseFloat(s.style.left), parseFloat(s.style.top)]));
      for (const [left, top] of positions) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left).toBeLessThanOrEqual(100);
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top).toBeLessThanOrEqual(100);
      }
    });
  });

  test.describe('keyboard', () => {
    test.use({hasTouch : false, isMobile : false});

    test('before entering, Tab only reaches the controls and Enter button',
         async ({page}) => {
           await openSite(page);
           const reached = new Set();
           for (let i = 0; i < 8; i += 1) {
             await page.keyboard.press('Tab');
             reached.add(
                 await page.evaluate(() => document.activeElement.id ||
                                           document.activeElement.tagName));
           }
           reached.delete('BODY');
           expect([...reached ].sort()).toEqual([
             'enterBtn', 'musicBtn', 'replayBtn'
           ]);
         });

    test('every icon button has an accessible name', async ({page}) => {
      await openSite(page);
      await expect(page.locator('#musicBtn'))
          .toHaveAccessibleName('Toggle soft music');
      await expect(page.locator('#replayBtn'))
          .toHaveAccessibleName('Replay the experience');
    });
  });
});
