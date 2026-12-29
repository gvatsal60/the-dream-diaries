// "Ek Chai Pe Milein?" form: validation and the WhatsApp message.
// "Now" is fixed to Fri 1 Jan 2027, 10:00 IST (see support/fixtures.js).
const {test, expect} = require('./support/fixtures');
const {
  openSite,
  enterDream,
  showSection,
  fillMeet,
  waitForWhatsApp,
  withNumber,
} = require('./support/helpers');

const CLOCK = '\uD83D\uDD70'; // 🕰 as used in the message
const ERROR_TEXT = 'Bas jagah aur waqt choose kar lo. 🙂';

async function openMeet(page, options) {
  await openSite(page, options);
  await enterDream(page);
  await showSection(page, 'meet');
  await expect(page.locator('#meetForm')).toHaveClass(/\bin\b/);
}

const submit = (page) => page.locator('#meetWhatsApp').click();

test.describe('meetup form: content', () => {
  test('shows the ask, the fields and one WhatsApp button', async ({page}) => {
    await openMeet(page);
    await expect(page.locator('#meet .section-title'))
        .toHaveText('Ek Chai Pe Milein? ☕');
    await expect(page.locator('#meet .meet-hint'))
        .toHaveText("Tum choose karo, jagah aur waqt. I'll be there.");
    await expect(page.locator('#meet button')).toHaveCount(1);
    await expect(page.locator('#meetWhatsApp'))
        .toHaveText('Haan, WhatsApp karo ☕');
    await expect(page.locator('#meetWhatsApp'))
        .toHaveAttribute('type', 'submit');
    await expect(page.locator('#meetWhatsApp'))
        .toHaveAccessibleName('Haan, chalo! Send the plan on WhatsApp');
  });

  test('has no email or form-service leftovers', async ({page}) => {
    await openMeet(page);
    const form = page.locator('#meetForm');
    expect(await form.getAttribute('action')).toBeNull();
    await expect(page.locator('[name="_gotcha"], [name="_subject"]'))
        .toHaveCount(0);
    expect(await page.content()).not.toContain('formspree');
  });

  test('offers four place ideas', async ({page}) => {
    await openMeet(page);
    await expect(page.locator('#meetPlace'))
        .toHaveAttribute('list', 'placeIdeas');
    const ideas = await page.$$eval('#placeIdeas option',
                                    (els) => els.map((o) => o.value));
    expect(ideas).toEqual([
      'Your favourite café', 'A cozy chai tapri', 'A quiet bookstore café',
      'Ice cream place'
    ]);
  });

  test('limits the place to 80 and the note to 200 characters', async (
                                                                    {page}) => {
    await openMeet(page);
    await page.locator('#meetPlace').pressSequentially('p'.repeat(85));
    await expect(page.locator('#meetPlace')).toHaveValue('p'.repeat(80));
    await page.locator('#meetNote').fill('');
    await expect(page.locator('#meetNote')).toHaveAttribute('maxlength', '200');
  });

  test('blocks dates before now', async ({page}) => {
    await openMeet(page);
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('min', '2027-01-01T10:00');
  });
});

test.describe('meetup form: validation', () => {
  test('an empty form shows the hint and opens nothing',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await submit(page);
         await expect(page.locator('#meetError')).toBeVisible();
         await expect(page.locator('#meetError')).toHaveText(ERROR_TEXT);
         await expect(page.locator('#meetError'))
             .toHaveAttribute('role', 'alert');
         await expect(page.locator('#meetPlace'))
             .toHaveAttribute('aria-invalid', 'true');
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('aria-invalid', 'true');
         await expect(page.locator('#meetPlace')).toBeFocused();
         await page.waitForTimeout(500);
         expect(whatsapp).toEqual([]);
       });

  test('a place without a time asks for the time', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await expect(page.locator('#meetPlace'))
        .toHaveAttribute('aria-invalid', 'false');
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#meetTime')).toBeFocused();
    expect(whatsapp).toEqual([]);
  });

  test('a time without a place asks for the place',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await fillMeet(page, {time : '2027-01-09T17:30'});
         await submit(page);
         await expect(page.locator('#meetError')).toBeVisible();
         await expect(page.locator('#meetPlace'))
             .toHaveAttribute('aria-invalid', 'true');
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('aria-invalid', 'false');
         await expect(page.locator('#meetPlace')).toBeFocused();
         expect(whatsapp).toEqual([]);
       });

  test('a place made only of spaces is rejected', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : '    ', time : '2027-01-09T17:30'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await expect(page.locator('#meetPlace'))
        .toHaveAttribute('aria-invalid', 'true');
    expect(whatsapp).toEqual([]);
  });

  test('a time in the past is rejected', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2026-12-31T18:00'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('aria-invalid', 'true');
    expect(whatsapp).toEqual([]);
  });

  test('exactly "now" is accepted', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-01T10:00'});
    await submit(page);
    const wa = await waitForWhatsApp(whatsapp);
    expect(wa.text).toContain('When: Fri, 1 Jan, 10:00 am');
  });

  test('the hint and red underline clear as soon as she types',
       async ({page}) => {
         await openMeet(page);
         await submit(page);
         await expect(page.locator('#meetError')).toBeVisible();
         await page.locator('#meetPlace').pressSequentially('C');
         await expect(page.locator('#meetError')).toBeHidden();
         await expect(page.locator('#meetPlace'))
             .toHaveAttribute('aria-invalid', 'false');
         // The time field is still empty, so it keeps its marker.
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('aria-invalid', 'true');
       });
});

test.describe('meetup form: time zones and long visits', () => {
  test.describe('in another time zone', () => {
    test.use({timezoneId : 'America/New_York'});

    test('blocks dates before the visitor\'s local now', async ({page}) => {
      // 1 Jan 2027, 10:00 IST is 31 Dec 2026, 23:30 in New York.
      await openMeet(page);
      await expect(page.locator('#meetTime'))
          .toHaveAttribute('min', '2026-12-31T23:30');
    });
  });

  test('a time that passed while the page was open is rejected',
       async ({page, whatsapp}) => {
         await openMeet(page);
         // At 10:00 she picks 11:00 today (still in the future)...
         await fillMeet(page, {place : 'Cafe', time : '2027-01-01T11:00'});
         // ...then leaves the page open until 12:00 and taps the button
         // without touching the time field again, so only the submit-time
         // check can catch it.
         await page.clock.setFixedTime(new Date('2027-01-01T12:00:00+05:30'));
         await submit(page);
         await expect(page.locator('#meetError')).toBeVisible();
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('aria-invalid', 'true');
         await page.waitForTimeout(500);
         expect(whatsapp).toEqual([]);
       });
});

test.describe('meetup form: bad time values', () => {
  for (const bad of ['garbage', '2027-13-45T99:99', '2027-01-09', '17:30',
                     '2027-01-09T17:30Z']) {
    test(`rejects the malformed value "${bad}" and sends nothing`,
         async ({page, whatsapp}) => {
           await openMeet(page);
           await fillMeet(page, {place : 'Cafe'});
           // Set the value directly, as a script or an odd browser might.
           const stored = await page.locator('#meetTime').evaluate((el, v) => {
             el.value = v;
             return el.value;
           }, bad);
           await submit(page);
           await expect(page.locator('#meetError')).toBeVisible();
           await expect(page.locator('#meetTime'))
               .toHaveAttribute('aria-invalid', 'true');
           await page.waitForTimeout(400);
           expect(whatsapp, `stored value was "${stored}"`).toEqual([]);
         });
  }

  test('a date far in the past is rejected', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '1999-01-01T10:00'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await page.waitForTimeout(400);
    expect(whatsapp).toEqual([]);
  });

  test('one minute in the past is rejected', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-01T09:59'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await page.waitForTimeout(400);
    expect(whatsapp).toEqual([]);
  });

  test('a date far in the future is still accepted',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await fillMeet(page, {place : 'Cafe', time : '2099-12-31T23:59'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('📍 Place: Cafe');
       });
});

test.describe('meetup form: time zone changes while the page is open', () => {
  // 1 Jan 2027, 10:00 IST is 31 Dec 2026, 23:30 in New York.
  // Chromium cannot change a time zone that Playwright fixed for the
  // context, so these tests open their own context with no fixed zone and
  // drive the zone through CDP (India first, then New York). They set up the
  // WhatsApp stub, the clock and the error check themselves.
  test.use({timezoneId : undefined});

  let context;
  let page;
  let cdp;
  let opened;
  let errors;

  test.beforeEach(async ({browser, baseURL, fixedNow}) => {
    context = await browser.newContext(
        {baseURL, locale : 'en-IN', timezoneId : undefined});
    opened = [];
    errors = [];
    await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
                        async (route) =>
                            route.fulfill({status : 200, body : ''}));
    await context.route(/^https:\/\/api\.whatsapp\.com\//, async (route) => {
      const url = route.request().url();
      await route.fulfill(
          {status : 200, contentType : 'text/html', body : 'ok'});
      opened.push(url);
    });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setTimezoneOverride',
                   {timezoneId : 'Asia/Kolkata'});
    await page.clock.setFixedTime(new Date(fixedNow));
    await openMeet(page);
  });

  test.afterEach(async () => {
    expect(errors).toEqual([]);
    await context.close();
  });

  const moveToNewYork = async () => {
    await cdp.send('Emulation.setTimezoneOverride', {timezoneId : ''});
    await cdp.send('Emulation.setTimezoneOverride',
                   {timezoneId : 'America/New_York'});
  };

  test('the earliest time follows the new time zone', async () => {
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('min', '2027-01-01T10:00');
    await moveToNewYork();
    await page.locator('#meetTime').focus();
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('min', '2026-12-31T23:30');
  });

  test('a time past in the new zone is rejected', async () => {
    await moveToNewYork();
    await fillMeet(page, {place : 'Cafe', time : '2026-12-31T23:00'});
    await submit(page);
    await expect(page.locator('#meetError')).toBeVisible();
    await page.waitForTimeout(400);
    expect(opened).toEqual([]);
  });

  test('a time future in the new zone is accepted, even though it was ' +
           'before the old "min"',
       async () => {
         await moveToNewYork();
         await fillMeet(page, {place : 'Cafe'});
         // Set without focusing the field, so only the submit-time refresh
         // can update the stale India "min".
         await page.locator('#meetTime')
             .evaluate((el) => { el.value = '2027-01-01T05:00'; });
         await submit(page);
         await expect.poll(() => opened.length).toBe(1);
         const text = new URL(opened[0]).searchParams.get('text');
         expect(text).toContain('When: Fri, 1 Jan, 5:00 am');
       });
});

test.describe('meetup form: earliest time stays current', () => {
  test('the picker\'s earliest time updates when she focuses it',
       async ({page}) => {
         await openMeet(page);
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('min', '2027-01-01T10:00');
         await page.clock.setFixedTime(new Date('2027-01-01T12:30:00+05:30'));
         await page.locator('#meetTime').focus();
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('min', '2027-01-01T12:30');
       });

  test('a time still in the future after a long visit is accepted',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await page.clock.setFixedTime(new Date('2027-01-01T12:00:00+05:30'));
         await fillMeet(page, {place : 'Cafe', time : '2027-01-01T13:00'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('When: Fri, 1 Jan, 1:00 pm');
       });

  test(
      'reopening the picker while it stays focused refreshes the earliest time',
      async ({page}) => {
        await openMeet(page);
        await page.locator('#meetTime').focus();
        await page.clock.setFixedTime(new Date('2027-01-01T11:15:00+05:30'));
        // Still focused: a tap or a key press opens the picker again.
        await page.locator('#meetTime').dispatchEvent('pointerdown');
        await expect(page.locator('#meetTime'))
            .toHaveAttribute('min', '2027-01-01T11:15');
        await page.clock.setFixedTime(new Date('2027-01-01T11:45:00+05:30'));
        await page.locator('#meetTime').press('ArrowUp');
        await expect(page.locator('#meetTime'))
            .toHaveAttribute('min', '2027-01-01T11:45');
      });

  test('the current minute is rejected once it has begun',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await page.clock.setFixedTime(new Date('2027-01-01T10:00:30+05:30'));
         await fillMeet(page, {place : 'Cafe', time : '2027-01-01T10:00'});
         await submit(page);
         await expect(page.locator('#meetError')).toBeVisible();
         await page.waitForTimeout(500);
         expect(whatsapp).toEqual([]);
         await fillMeet(page, {time : '2027-01-01T10:01'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('When: Fri, 1 Jan, 10:01 am');
       });

  test('if the clock moves back, a time valid again is accepted',
       async ({page, whatsapp}) => {
         // Opened at 12:00, so "min" starts at 12:00.
         await page.clock.setFixedTime(new Date('2027-01-01T12:00:00+05:30'));
         await openMeet(page);
         await expect(page.locator('#meetTime'))
             .toHaveAttribute('min', '2027-01-01T12:00');
         // The clock (or time zone) moves back to 10:00. Set 11:00 without
         // focusing the field, so only the submit handler can refresh "min".
         await page.clock.setFixedTime(new Date('2027-01-01T10:00:00+05:30'));
         await fillMeet(page, {place : 'Cafe'});
         await page.locator('#meetTime')
             .evaluate((el) => { el.value = '2027-01-01T11:00'; });
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('When: Fri, 1 Jan, 11:00 am');
       });

  test('replay refreshes the earliest time', async ({page}) => {
    await openMeet(page);
    await page.clock.setFixedTime(new Date('2027-01-01T15:00:00+05:30'));
    await page.locator('#replayBtn').click();
    await expect(page.locator('body')).toHaveClass(/locked/, {timeout : 10000});
    await expect(page.locator('#meetTime'))
        .toHaveAttribute('min', '2027-01-01T15:00');
  });
});

test.describe('meetup form: WhatsApp message', () => {
  test('sends place and time, without a note line when there is no note',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await fillMeet(
             page, {place : 'A cozy chai tapri', time : '2027-01-09T17:30'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.host).toBe('api.whatsapp.com');
         expect(wa.path).toBe('/send');
         expect(wa.phone).toBeNull();
         expect(wa.text).toBe(
             'Haan, chalo! ☕\n\n📍 Place: A cozy chai tapri\n' + CLOCK +
             ' When: Sat, 9 Jan, 5:30 pm');
         expect(whatsapp).toHaveLength(1);
       });

  test('adds the note on its own line', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {
      place : 'A cozy chai tapri',
      time : '2027-01-09T17:30',
      note : 'Pakka?'
    });
    await submit(page);
    const wa = await waitForWhatsApp(whatsapp);
    expect(wa.text).toBe('Haan, chalo! ☕\n\n📍 Place: A cozy chai tapri\n' +
                         CLOCK + ' When: Sat, 9 Jan, 5:30 pm\n💌 Pakka?');
  });

  test('trims spaces and drops a note made only of spaces',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await fillMeet(
             page,
             {place : '   Cafe   ', time : '2027-01-09T17:30', note : '     '});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('📍 Place: Cafe\n');
         expect(wa.text).not.toContain('💌');
       });

  test('keeps emoji, Hindi and URL-special characters intact',
       async ({page, whatsapp}) => {
         const place = 'Chai & Co #1 ?100% / चाय ☕';
         const note = 'a+b=c & see you 😊';
         await openMeet(page);
         await fillMeet(page, {place, time : '2027-01-09T17:30', note});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.text).toContain('📍 Place: ' + place);
         expect(wa.text).toContain('💌 ' + note);
         expect(wa.text).not.toContain('\uFFFD');
         // Nothing leaked into other query parameters.
         expect([...new URL(wa.raw).searchParams.keys() ]).toEqual([ 'text' ]);
       });

  test('formats midnight and noon correctly', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-10T00:05'});
    await submit(page);
    expect((await waitForWhatsApp(whatsapp, 1)).text)
        .toContain('When: Sun, 10 Jan, 12:05 am');
    await fillMeet(page, {time : '2027-01-10T12:00'});
    await submit(page);
    expect((await waitForWhatsApp(whatsapp, 2)).text)
        .toContain('When: Sun, 10 Jan, 12:00 pm');
  });

  test('pressing Enter in a field sends the form', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
    await page.locator('#meetPlace').press('Enter');
    await waitForWhatsApp(whatsapp);
  });

  test('after opening WhatsApp, asks her to tap Send and keeps the form',
       async ({page, whatsapp}) => {
         await openMeet(page);
         await fillMeet(
             page, {place : 'A cozy chai tapri', time : '2027-01-09T17:30'});
         await submit(page);
         await waitForWhatsApp(whatsapp);
         const reply = page.locator('#meetReply');
         await expect(reply).toHaveClass(/\bshow\b/);
         await expect(reply).toHaveAttribute('aria-hidden', 'false');
         await expect(page.locator('#meetReplyText'))
             .toHaveText('WhatsApp khul gaya ✨ Bas Send dabana, phir milte ' +
                         'hain A cozy chai tapri, Sat, 9 Jan, 5:30 pm.');
         await expect(page.locator('#meetForm')).toBeVisible();
         await expect(page.locator('#meetPlace')).toBeEditable();
         await expect(page.locator('#meetWhatsApp'))
             .toHaveText('WhatsApp phir se kholo ☕');
       });

  test('can be sent again with an edited plan', async ({page, whatsapp}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
    await submit(page);
    await waitForWhatsApp(whatsapp, 1);
    await fillMeet(page, {place : 'Ice cream place'});
    await submit(page);
    const second = await waitForWhatsApp(whatsapp, 2);
    expect(second.text).toContain('📍 Place: Ice cream place');
    await expect(page.locator('#meetReplyText'))
        .toContainText('Ice cream place');
  });

  test('if the popup is blocked, opens WhatsApp in the same tab',
       async ({page, whatsapp}) => {
         await page.addInitScript(() => { window.open = () => null; });
         await openMeet(page);
         await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         await expect(page).toHaveURL(/^https:\/\/api\.whatsapp\.com\/send\?/);
         expect(wa.text).toContain('📍 Place: Cafe');
       });

  test('the WhatsApp tab cannot reach back into the site', async ({page}) => {
    await openMeet(page);
    await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      submit(page),
    ]);
    await popup.waitForLoadState();
    expect(await popup.evaluate(() => window.opener)).toBeNull();
  });
});

test.describe('meetup form: with a WhatsApp number configured', () => {
  test('sends to that number, keeping only its digits',
       async ({page, whatsapp}) => {
         await openMeet(page, {transform : withNumber('+91 98765-43210')});
         await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
         await submit(page);
         const wa = await waitForWhatsApp(whatsapp);
         expect(wa.phone).toBe('919876543210');
         expect(wa.text).toContain('📍 Place: Cafe');
       });

  test('ignores a value without any digits', async ({page, whatsapp}) => {
    await openMeet(page, {transform : withNumber('not-a-number')});
    await fillMeet(page, {place : 'Cafe', time : '2027-01-09T17:30'});
    await submit(page);
    const wa = await waitForWhatsApp(whatsapp);
    expect(wa.phone).toBeNull();
  });
});
