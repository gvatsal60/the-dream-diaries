// Closing note: copy, the "Kuch kehna hai?" WhatsApp button and the footer.
const {test, expect} = require('./support/fixtures');
const {
  openSite,
  enterDream,
  showSection,
  parseWhatsApp,
  withNumber,
} = require('./support/helpers');

test.describe('a little note', () => {
  test('shows the closing copy and footer', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'note');
    await expect(page.locator('#note .eyebrow')).toHaveText('A little note');
    await expect(page.locator('#note .note'))
        .toHaveText('Bas itna hi... Kuch log special hote hain, aur unhe ' +
                    'batana bhi kabhi kabhi achha lagta hai.');
    await expect(page.locator('#note .sign'))
        .toHaveText('Stay magical. Stay you. ✨');
    await expect(page.locator('footer'))
        .toHaveText('Made with a little imagination & a lot of stardust.');
    await expect(page.locator('#replayBtn2')).toHaveText('Replay the dream');
  });
});

test.describe('"Kuch kehna hai?" button', () => {
  test('opens WhatsApp with "Hi ✨" (never an empty, invalid link)',
       async ({page}) => {
         await openSite(page);
         await enterDream(page);
         await showSection(page, 'note');
         const link = page.locator('#waHello');
         await expect(link).toHaveText('Kuch kehna hai? 💬');
         await expect(link).toHaveAttribute('target', '_blank');
         await expect(link).toHaveAttribute('rel', /noopener/);
         const wa = parseWhatsApp(await link.getAttribute('href'));
         expect(wa.host).toBe('api.whatsapp.com');
         expect(wa.path).toBe('/send');
         expect(wa.phone).toBeNull();
         expect(wa.text).toBe('Hi ✨');
       });

  test('clicking it opens the WhatsApp link in a new tab', async ({page}) => {
    await openSite(page);
    await enterDream(page);
    await showSection(page, 'note');
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.locator('#waHello').click(),
    ]);
    await popup.waitForLoadState();
    expect(parseWhatsApp(popup.url()).text).toBe('Hi ✨');
  });

  test('keeps the greeting when a number is configured', async ({page}) => {
    await openSite(page, {transform : withNumber('919876543210')});
    const wa =
        parseWhatsApp(await page.locator('#waHello').getAttribute('href'));
    expect(wa.phone).toBe('919876543210');
    expect(wa.text).toBe('Hi ✨');
  });

  test.describe('without JavaScript', () => {
    test.use({javaScriptEnabled : false});

    test('the static link is still a valid WhatsApp link', async ({page}) => {
      await page.goto('/');
      const href = await page.locator('#waHello').getAttribute('href');
      const wa = parseWhatsApp(href);
      expect(wa.host).toBe('api.whatsapp.com');
      expect(wa.text).toBe('Hi ✨');
    });
  });
});
