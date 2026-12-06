import { expect, test } from './fixtures';
import { openWatch, scrollThroughPage } from './youtube';

for (const width of [1280, 600]) {
  test(`description previews never flash on a live YouTube Watch Page at width ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openWatch(page);
    const description = page.locator('ytd-watch-metadata #description');
    await expect(description).toBeAttached();
    await expect(description).toBeHidden();
    await expect(page.getByText('Description hidden by Spoiler Shield', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
    await scrollThroughPage(page, 4);
    // The independent frame monitor in fixtures reports any visible description text.
    await expect(description).toBeHidden();
  });
}

test('a live YouTube description can be revealed, expanded, and hidden without revealing comments', async ({ page }, testInfo) => {
  await openWatch(page);
  await page.evaluate(() => {
    Object.assign(window, { __ssDescriptionRevealedFor: new URLSearchParams(location.search).get('v'), __ssDescriptionRevealSeen: false });
  });
  await page.getByRole('button', { name: 'Show description', exact: true }).click();
  const description = page.locator('ytd-watch-metadata #description');
  await expect(description).toBeVisible();
  await expect(description).not.toHaveText('');
  await description.locator('#expand').click();
  await expect(page.locator('ytd-comments#comments')).toBeHidden();
  await page.getByRole('button', { name: 'Hide description', exact: true }).click();
  await expect(description).toBeHidden();
  await page.getByRole('button', { name: 'Show description', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('description-hidden.png') });
});
