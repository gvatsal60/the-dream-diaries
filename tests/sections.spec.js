// Sapno Ki Rani title, scroll reveals, appreciation cards, the secret and
// parallax.
const {test, expect} = require('./support/fixtures');
const {openSite, enterDream, showSection} = require('./support/helpers');

test.describe('Sapno Ki Rani section', () => {
  test('shows the title and subtitle', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'queen');
    await expect(page.locator('#queen .title')).toHaveText('Sapno Ki Rani 👑');
    await expect(page.locator('#queen .lead'))
        .toHaveText(
            'Not every queen needs a kingdom. Some just make ordinary ' +
            'moments feel magical.');
  });
});

test.describe('scroll reveals', () => {
  test(
      'content stays hidden until scrolled into view, then appears',
      async ({page}) => {
        await openSite(page);
        await enterDream(page);
        const noteText = page.locator('#note .note');
        await expect(noteText).not.toHaveClass(/\bin\b/);
        expect(await noteText.evaluate((el) => getComputedStyle(el).visibility))
            .toBe('hidden');
        await showSection(page, 'note');
        await expect(noteText).toHaveClass(/\bin\b/);
        await expect(noteText).toBeVisible();
        await expect
            .poll(() => noteText.evaluate((el) => getComputedStyle(el).opacity))
            .toBe('1');
      });
});

test.describe('appreciation cards', () => {
  const CARDS = [
    [
      'Your Smile \u2600\uFE0F',
      'Kuch smiles bina kisi reason ke mood achha kar deti hain.'
    ],
    [ 'Your Vibe ✨', 'Some people just have that effortlessly good energy.' ],
    [
      'Your Presence 🌸',
      'Kuch log jahan hote hain, wahan ka mahaul apne aap behtar ho jaata hai.'
    ],
  ];

  test('shows three cards with the right copy', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'appreciations');
    await expect(page.locator('#appreciations .section-title'))
        .toHaveText('Three Little Appreciations');
    const cards = page.locator('.card');
    await expect(cards).toHaveCount(3);
    for (let i = 0; i < CARDS.length; i += 1) {
      await expect(cards.nth(i).locator('h3')).toHaveText(CARDS[i][0]);
      await expect(cards.nth(i).locator('p')).toHaveText(CARDS[i][1]);
      await expect(cards.nth(i).locator('.card-icon')).toBeVisible();
      await expect(cards.nth(i)).toHaveAttribute('tabindex', '0');
    }
  });

  test('stacks the cards in one column on a phone', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'appreciations');
    const boxes = await page.$$eval(
        '.card', (els) => els.map((e) => e.getBoundingClientRect().left));
    expect(new Set(boxes.map(Math.round)).size).toBe(1);
  });

  test.describe('on a desktop', () => {
    test.use({
      viewport : {width : 1280, height : 800},
      hasTouch : false,
      isMobile : false
    });

    test('lays the cards out in three columns', async ({page}) => {
      await openSite(page);
      await enterDream(page);
      await showSection(page, 'appreciations');
      const boxes = await page.$$eval('.card', (els) => els.map((e) => {
        const r = e.getBoundingClientRect();
        return {left : Math.round(r.left), top : Math.round(r.top)};
      }));
      expect(new Set(boxes.map((b) => b.left)).size).toBe(3);
      expect(new Set(boxes.map((b) => b.top)).size).toBe(1);
    });

    test('lifts a card on hover', async ({page}) => {
      await openSite(page);
      await enterDream(page);
      await showSection(page, 'appreciations');
      const card = page.locator('.card').nth(1);
      await expect
          .poll(() => card.evaluate((el) => getComputedStyle(el).opacity))
          .toBe('1');
      await card.hover();
      await expect
          .poll(() => card.evaluate((el) => getComputedStyle(el).transform))
          .toBe('matrix(1, 0, 0, 1, 0, -8)');
    });

    test('lifts a card when it gets keyboard focus', async ({page}) => {
      await openSite(page);
      await enterDream(page);
      await showSection(page, 'appreciations');
      const second = page.locator('.card').nth(1);
      await page.locator('.card').first().focus();
      await page.keyboard.press('Tab');
      await expect(second).toBeFocused();
      await expect
          .poll(() => second.evaluate((el) => getComputedStyle(el).transform))
          .toBe('matrix(1, 0, 0, 1, 0, -8)');
    });
  });
});

test.describe('a little secret', () => {
  test('starts closed and hidden from screen readers', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'secret');
    const btn = page.locator('#secretBtn');
    const msg = page.locator('#secretMsg');
    await expect(btn).toHaveText('Ek Secret Bataun? 🤫');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toHaveAttribute('aria-controls', 'secretMsg');
    await expect(btn).toBeEnabled();
    await expect(msg).toHaveAttribute('aria-hidden', 'true');
    await expect(msg).toBeHidden();
  });

  test('reveals the message once and then disables the button',
       async ({page}) => {
         await openSite(page);
         await enterDream(page);
         await showSection(page, 'secret');
         const btn = page.locator('#secretBtn');
         const msg = page.locator('#secretMsg');
         await btn.click();
         await expect(msg).toHaveClass(/\bshow\b/);
         await expect(msg).toBeVisible();
         await expect(msg).toHaveText(
             "You might not know it, but you're someone's favourite " +
             'notification. :)');
         await expect(msg).toHaveAttribute('aria-hidden', 'false');
         await expect(btn).toHaveAttribute('aria-expanded', 'true');
         await expect(btn).toBeDisabled();
       });
});

test.describe('parallax', () => {
  test('moves the moon as the page scrolls', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    const moon = page.locator('#welcome .moon');
    await expect
        .poll(() => moon.evaluate(
                  (el) => parseFloat(
                      (el.style.translate || '0 0px').split(' ')[1])))
        .toBeLessThan(-10);
  });
});
