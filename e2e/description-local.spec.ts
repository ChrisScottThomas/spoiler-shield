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
  <style>
    ytd-watch-flexy, ytd-watch-metadata, ytd-comments { display: block; }
    #bottom-row { display: flex; }
    #description { flex: 1; background: #eee; border-radius: 12px; }
    #description-inner { margin: 12px; }
  </style>
  <ytd-watch-flexy><div id="below">
    <ytd-watch-metadata><div id="bottom-row"><div id="description"><div id="description-inner">
      <span id="snippet">The home team wins 31–24</span>
      <div id="expanded" hidden>The winning touchdown came in overtime <a href="#details">Game details</a></div>
      <button id="expand" type="button">more</button>
    </div></div></div></ytd-watch-metadata>
    <ytd-comments id="comments">A comment gives away the winner</ytd-comments>
  </div></ytd-watch-flexy>
  <script>
    const description = document.querySelector('#description');
    const toggle = () => {
      const expanded = document.querySelector('#expanded');
      expanded.hidden = !expanded.hidden;
      document.querySelector('#expand').textContent = expanded.hidden ? 'more' : 'less';
    };
    description.addEventListener('click', (event) => {
      if (!event.target.closest('a')) toggle();
    });
    description.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') toggle();
    });
  </script>
</body></html>`;

test.beforeEach(async ({ context, page }) => {
  await context.route('https://www.youtube.com/**', (route) => route.fulfill({ contentType: 'text/html', body: WATCH }));
  await page.goto('https://www.youtube.com/watch?v=aaaaaaaaaaa');
});

test('the Description keeps its native width with one integrated control in both states', async ({ page }) => {
  const description = page.locator('#description');
  const show = description.getByRole('button', { name: 'Show description', exact: true });
  await expect(show).toBeVisible();
  const availableWidth = await page.locator('#bottom-row').evaluate((el) => el.getBoundingClientRect().width);
  expect(await description.evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(availableWidth, 0);
  await showDescription(page);
  await expect(description.getByRole('button', { name: 'Hide description', exact: true })).toBeVisible();
  await expect(page.getByText('Description shown for this video', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Description hidden by Spoiler Shield', { exact: true })).toBeHidden();
  expect(await description.evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(availableWidth, 0);
  const contentWidth = await page.locator('#description-inner').evaluate((el) => el.getBoundingClientRect().width);
  expect(contentWidth).toBeCloseTo(availableWidth - 24, 0);
  const layout = await description.getByRole('button', { name: 'Hide description', exact: true }).evaluate((button) => {
    const box = button.closest('#description')!.getBoundingClientRect();
    const content = button.closest('#description')!.querySelector('#description-inner')!.getBoundingClientRect();
    const control = button.getBoundingClientRect();
    return { inside: control.left >= box.left && control.right <= box.right && control.bottom <= box.bottom, belowContent: control.top >= content.bottom };
  });
  expect(layout).toEqual({ inside: true, belowContent: true });
});

test('keyboard Show and Hide preserve focus and do not activate native expansion', async ({ page }) => {
  await page.evaluate(() => {
    Object.assign(window, { __ssDescriptionRevealedFor: new URLSearchParams(location.search).get('v'), __ssDescriptionRevealSeen: false });
  });
  const show = page.getByRole('button', { name: 'Show description', exact: true });
  await show.focus();
  await page.keyboard.press('Enter');
  const hide = page.getByRole('button', { name: 'Hide description', exact: true });
  await expect(hide).toBeFocused();
  await expect(page.locator('#expanded')).toBeHidden();
  await page.locator('#expand').click();
  await expect(page.locator('#expanded')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Game details' })).toHaveAttribute('href', '#details');
  await page.getByRole('link', { name: 'Game details' }).click();
  await expect(page).toHaveURL(/#details$/);
  await hide.focus();
  await page.keyboard.press('Space');
  await expect(show).toBeFocused();
  await expect(page.locator('#snippet')).toBeHidden();
  await showDescription(page);
  await expect(page.locator('#expanded')).toBeVisible();
  await page.locator('#expand').click();
  await expect(page.locator('#expanded')).toBeHidden();
});

test('repeated Show and Hide and a revealed content replacement keep one working integrated control', async ({ page }) => {
  for (let i = 0; i < 3; i++) {
    await showDescription(page);
    await expect(page.locator('#description').getByRole('button', { name: 'Hide description', exact: true })).toHaveCount(1);
    await page.getByRole('button', { name: 'Hide description', exact: true }).click();
    await expect(page.locator('#snippet')).toBeHidden();
    await expect(page.locator('#description').getByRole('button', { name: 'Show description', exact: true })).toHaveCount(1);
  }
  await showDescription(page);
  await page.evaluate(() => {
    const content = document.createElement('div');
    content.id = 'replacement-content';
    content.textContent = 'YouTube replaced the current Description';
    document.querySelector('#description')!.replaceChildren(content);
  });
  await expect(page.locator('#replacement-content')).toBeVisible();
  await expect(page.locator('#description').getByRole('button', { name: 'Hide description', exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: 'Hide description', exact: true }).click();
  await expect(page.locator('#replacement-content')).toBeHidden();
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
