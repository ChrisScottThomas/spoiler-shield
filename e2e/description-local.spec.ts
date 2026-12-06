import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function showDescription(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.assign(window, { __ssDescriptionRevealedFor: new URLSearchParams(location.search).get('v'), __ssDescriptionRevealSeen: false });
  });
  await page.getByRole('button', { name: 'Show description', exact: true }).click();
}

async function showComments(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.assign(window, { __ssRevealedFor: new URLSearchParams(location.search).get('v'), __ssRevealSeen: false });
  });
  await page.getByRole('button', { name: 'Show comments', exact: true }).click();
}

// Serve a small Watch Page on YouTube's origin so Chrome runs the real extension,
// including its document_start stylesheet, without depending on YouTube's network.
const WATCH = `<!doctype html><html><body>
  <ytd-watch-flexy><div id="below">
    <ytd-watch-metadata><div id="description">
      <span id="snippet">The home team wins 31–24</span>
      <div id="expanded">The winning touchdown came in overtime</div>
    </div></ytd-watch-metadata>
    <ytd-comments id="comments">A comment gives away the winner</ytd-comments>
  </div></ytd-watch-flexy>
</body></html>`;

test.beforeEach(async ({ context, page }) => {
  await context.route('https://www.youtube.com/**', (route) => route.fulfill({ contentType: 'text/html', body: WATCH }));
  await page.goto('https://www.youtube.com/watch?v=aaaaaaaaaaa');
});

test('descriptions, including the collapsed preview and expanded text, start hidden', async ({ page }) => {
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.locator('#snippet')).toBeHidden();
  await expect(page.locator('#expanded')).toBeHidden();
  await expect(page.getByText('Description hidden by Spoiler Shield', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
  await expect(page.locator('ytd-comments')).toBeHidden();
});

test('description and comment reveal and hide controls are independent', async ({ page }) => {
  await showDescription(page);
  await expect(page.locator('#description')).toBeVisible();
  await expect(page.locator('ytd-comments')).toBeHidden();
  await showComments(page);
  await expect(page.locator('ytd-comments')).toBeVisible();
  await page.getByRole('button', { name: 'Hide description', exact: true }).click();
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.locator('ytd-comments')).toBeVisible();
  await page.getByRole('button', { name: 'Hide comments', exact: true }).click();
  await expect(page.locator('ytd-comments')).toBeHidden();
  await showComments(page);
  await expect(page.locator('#description')).toBeHidden();
  await showDescription(page);
  await page.getByRole('button', { name: 'Hide comments', exact: true }).click();
  await expect(page.locator('#description')).toBeVisible();
});

test('navigation hides a revealed description immediately and only retains it for the same video', async ({ page }) => {
  await showDescription(page);
  await showComments(page);
  await page.evaluate(() => document.dispatchEvent(new Event('yt-navigate-start')));
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.locator('ytd-comments')).toBeHidden();
  // A Reveal attempted while the destination is unknown must be ignored.
  await page.getByRole('button', { name: 'Show description', exact: true }).click();
  await expect(page.locator('#description')).toBeHidden();
  await page.evaluate(() => document.dispatchEvent(new Event('yt-navigate-finish')));
  await expect(page.locator('#description')).toBeVisible();
  await expect(page.locator('ytd-comments')).toBeVisible();

  await page.evaluate(() => {
    document.dispatchEvent(new Event('yt-navigate-start'));
    history.pushState({}, '', '/watch?v=bbbbbbbbbbb');
    document.dispatchEvent(new Event('yt-navigate-finish'));
  });
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
  await expect(page.locator('ytd-comments')).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/v=aaaaaaaaaaa/);
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
});

test('a description Reveal is forgotten on refresh and is not shared with another tab', async ({ page, context }) => {
  await showDescription(page);
  const otherTab = await context.newPage();
  await otherTab.goto(page.url());
  await expect(otherTab.locator('#description')).toBeHidden();
  await expect(otherTab.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
  await otherTab.close();
  await page.reload();
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
});

test('dynamically replaced descriptions and expanded side panels stay hidden before the next frame', async ({ page }) => {
  const visibility = await page.evaluate(() => {
    const replacement = document.createElement('div');
    replacement.id = 'description';
    replacement.textContent = 'Replacement preview gives away the final score';
    document.querySelector('#description')!.replaceWith(replacement);
    const panel = document.createElement('ytd-engagement-panel-section-list-renderer');
    panel.setAttribute('target-id', 'engagement-panel-structured-description');
    panel.textContent = 'Expanded description names the winning team';
    document.body.append(panel);
    return [replacement.checkVisibility(), panel.checkVisibility()];
  });
  expect(visibility).toEqual([false, false]);
  await showDescription(page);
  await expect(page.locator('#description')).toBeVisible();
  await expect(page.locator('[target-id="engagement-panel-structured-description"]')).toBeVisible();
  await page.getByRole('button', { name: 'Hide description', exact: true }).click();
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.locator('[target-id="engagement-panel-structured-description"]')).toBeHidden();
});

test('a late description gets a working Placeholder even after YouTube replaces its parent', async ({ page }) => {
  await page.evaluate(() => document.querySelector('ytd-watch-metadata')!.remove());
  await page.evaluate(() => {
    const metadata = document.createElement('ytd-watch-metadata');
    metadata.innerHTML = '<div id="description">Late description spoils the result</div>';
    document.querySelector('#below')!.prepend(metadata);
    if (metadata.querySelector('#description')!.checkVisibility()) throw new Error('Late description leaked');
  });
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toHaveCount(1);
  await showDescription(page);
  await expect(page.locator('#description')).toBeVisible();
});

test('non-Watch Pages remain unprotected and returning to a video resets its Reveal', async ({ page }) => {
  await showDescription(page);
  await page.evaluate(() => {
    history.pushState({}, '', '/results?search_query=sports');
    document.dispatchEvent(new Event('yt-navigate-finish'));
  });
  await expect(page.getByRole('button', { name: 'Hide description', exact: true })).toBeHidden();
  await expect(page.locator('#description')).toBeVisible();
  await expect(page.locator('ytd-comments')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#description')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show description', exact: true })).toBeVisible();
});
