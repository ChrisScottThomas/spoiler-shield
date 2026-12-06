import { expect, test } from './fixtures';
import { openWatch, scrollThroughPage } from './youtube';

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} Description`, () => {
    test.use({ youtubeTheme: theme });

    for (const width of [1280, 600]) {
      test(`one native Description box stays protected and keeps its layout at width ${width}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        await openWatch(page);
        const description = page.locator('ytd-watch-metadata #description');
        const show = description.getByRole('button', { name: 'Show description', exact: true });
        await expect(description).toBeAttached();
        await expect(description).toBeHidden();
        await expect(show).toBeVisible();
        await expect(page.getByText('Description hidden by Spoiler Shield', { exact: true })).toBeVisible();
        await scrollThroughPage(page, 4);
        await show.scrollIntoViewIfNeeded();
        await page.screenshot({ path: testInfo.outputPath('description-hidden.png') });

        await page.evaluate(() => {
          Object.assign(window, { __ssDescriptionRevealedFor: new URLSearchParams(location.search).get('v'), __ssDescriptionRevealSeen: false });
        });
        await show.click();
        const hide = description.getByRole('button', { name: 'Hide description', exact: true });
        await expect(description).toBeVisible();
        await expect(hide).toBeVisible();
        await expect(page.getByText('Description shown for this video', { exact: true })).toHaveCount(0);
        // Compare with native presentation synchronously, before any frame paints.
        // Removing only our control must not change YouTube's available text width.
        const widths = await hide.evaluate((button) => {
          const control = button.parentElement!;
          const container = control.parentElement!;
          const content = container.querySelector('#description-inner')!;
          const integrated = content.getBoundingClientRect().width;
          control.remove();
          const native = content.getBoundingClientRect().width;
          container.append(control);
          return { integrated, native };
        });
        expect(widths.integrated).toBeCloseTo(widths.native, 0);
        await description.scrollIntoViewIfNeeded();
        await page.screenshot({ path: testInfo.outputPath('description-revealed.png') });
        await description.locator('#expand').click();
        await expect(description.locator('#collapse')).toBeVisible();
        await hide.scrollIntoViewIfNeeded();
        await page.screenshot({ path: testInfo.outputPath('description-expanded.png') });
        await description.locator('#collapse').click();
        await expect(description.locator('#expand')).toBeVisible();
        await expect(page.locator('ytd-comments#comments')).toBeHidden();
        await hide.click();
        await expect(description).toBeHidden();
        await expect(show).toBeVisible();
      });
    }
  });
}
