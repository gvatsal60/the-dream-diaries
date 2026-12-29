// Layout at common phone, tablet and desktop sizes.
const {test, expect} = require('./support/fixtures');
const {openSite, enterDream, showSection} = require('./support/helpers');

const SIZES = [
  [ 320, 568 ], [ 360, 780 ], [ 390, 844 ], [ 414, 896 ], [ 768, 1024 ],
  [ 1024, 768 ], [ 1366, 768 ], [ 1920, 1080 ], [ 844, 390 ]
];
const SECTIONS =
    [ 'welcome', 'queen', 'appreciations', 'secret', 'meet', 'note' ];

for (const [width, height] of SIZES) {
  test.describe(`${width}x${height}`, () => {
    // Tablet-and-up sizes run as a desktop browser (no phone emulation or
    // touch); phone sizes, including landscape, keep the Pixel 7 settings.
    const desktop = width >= 1024 && width > height;
    test.use(desktop ? {
      viewport : {width, height},
      isMobile : false,
      hasTouch : false,
      deviceScaleFactor : 1
    }
                     : {viewport : {width, height}});

    test('no section overflows sideways and every button fits on screen',
         async ({page}) => {
           expect(await page.evaluate(
                      () => matchMedia('(pointer: coarse)').matches))
               .toBe(!desktop);
           await openSite(page);
           await enterDream(page);
           for (const id of SECTIONS) {
             await showSection(page, id);
             const overflow = await page.evaluate(
                 () => document.documentElement.scrollWidth - innerWidth);
             expect(overflow, `${id} overflows by ${overflow}px`)
                 .toBeLessThanOrEqual(0);
           }
           for (const sel of ['#enterBtn', '#secretBtn', '#meetWhatsApp',
                              '#waHello', '#replayBtn2']) {
             await page.locator(sel).scrollIntoViewIfNeeded();
             const box = await page.locator(sel).boundingBox();
             expect(box.x, sel).toBeGreaterThanOrEqual(0);
             expect(box.x + box.width, sel).toBeLessThanOrEqual(width);
           }
         });
  });
}
