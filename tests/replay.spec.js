// Replay: both buttons, full reset, and cancelling a replay with Enter.
const {test, expect} = require('./support/fixtures');
const {
  openSite,
  enterDream,
  showSection,
  fillMeet,
  waitForWhatsApp,
} = require('./support/helpers');

/** Go through the whole experience so there is state to reset. */
async function playThrough(page, whatsapp) {
  await openSite(page);
  await enterDream(page);
  await showSection(page, 'secret');
  await page.locator('#secretBtn').click();
  await expect(page.locator('#secretMsg')).toHaveClass(/\bshow\b/);
  await showSection(page, 'meet');
  await fillMeet(page,
                 {place : 'Cafe', time : '2027-01-09T17:30', note : 'Pakka?'});
  await page.locator('#meetWhatsApp').click();
  await waitForWhatsApp(whatsapp);
  await expect(page.locator('#meetReply')).toHaveClass(/\bshow\b/);
  await showSection(page, 'note');
}

async function expectFreshStart(page) {
  await expect(page.locator('body')).toHaveClass(/locked/, {timeout : 10000});
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Secret is closed again.
  await expect(page.locator('#secretMsg')).not.toHaveClass(/\bshow\b/);
  await expect(page.locator('#secretMsg'))
      .toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#secretBtn')).toBeEnabled();
  await expect(page.locator('#secretBtn'))
      .toHaveAttribute('aria-expanded', 'false');
  // Meetup form is empty and back to its first state.
  await expect(page.locator('#meetPlace')).toHaveValue('');
  await expect(page.locator('#meetTime')).toHaveValue('');
  await expect(page.locator('#meetNote')).toHaveValue('');
  await expect(page.locator('#meetReply')).not.toHaveClass(/\bshow\b/);
  await expect(page.locator('#meetReply'))
      .toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#meetError')).toBeHidden();
  await expect(page.locator('#meetWhatsApp'))
      .toHaveText('Haan, WhatsApp karo ☕');
  await expect(page.locator('#meetForm [aria-invalid]')).toHaveCount(0);
  // Later sections are hidden and will reveal again.
  await expect(page.locator('#queen')).toBeHidden();
  await expect(page.locator('#note .note')).not.toHaveClass(/\bin\b/);
}

test.describe('replay', () => {
  test('"Replay the dream" resets everything', async ({page, whatsapp}) => {
    await playThrough(page, whatsapp);
    await page.locator('#replayBtn2').click();
    await expectFreshStart(page);
  });

  test('the top replay button resets everything', async ({page, whatsapp}) => {
    await playThrough(page, whatsapp);
    await page.locator('#replayBtn').click();
    await expectFreshStart(page);
  });

  test('the experience works again after a replay', async (
                                                        {page, whatsapp}) => {
    await playThrough(page, whatsapp);
    await page.locator('#replayBtn2').click();
    await expectFreshStart(page);
    await enterDream(page);
    await showSection(page, 'secret');
    await page.locator('#secretBtn').click();
    await expect(page.locator('#secretMsg')).toHaveClass(/\bshow\b/);
    await showSection(page, 'meet');
    await fillMeet(page, {place : 'Second time', time : '2027-01-09T17:30'});
    await page.locator('#meetWhatsApp').click();
    const wa = await waitForWhatsApp(whatsapp, 2);
    expect(wa.text).toContain('📍 Place: Second time');
    await showSection(page, 'note');
    await expect(page.locator('#note .note')).toHaveClass(/\bin\b/);
  });

  test('replaying before entering keeps the page usable', async ({page}) => {
    await openSite(page);
    await page.locator('#replayBtn').click();
    await expect(page.locator('body')).toHaveClass(/locked/);
    await enterDream(page);
    await expect(page.locator('#queen')).toBeVisible();
  });

  test('tapping Enter while a replay is scrolling up cancels the replay',
       async ({page}) => {
         await openSite(page);
         await enterDream(page);
         await showSection(page, 'note');
         await page.locator('#replayBtn2').click();
         await page.evaluate(() => document.getElementById('enterBtn').click());
         await page.waitForTimeout(5000);
         await expect(page.locator('body')).not.toHaveClass(/locked/);
         await expect(page.locator('#queen')).toBeVisible();
       });
});
