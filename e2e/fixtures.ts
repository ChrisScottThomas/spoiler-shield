import path from 'node:path';
import { test as base, chromium, expect, type BrowserContext } from '@playwright/test';
import { ATTR, DESCRIPTION_ATTR, DESCRIPTION_PLACEHOLDER_ID, PLACEHOLDER_ID } from '../src/core/constants';

export interface Leak {
  tag: string;
  mode: string | null;
  url: string;
  text: string;
}

// Runs in the page before YouTube's scripts. Reports any visible element that
// shows comment or description text while that section should be Hidden. It does not trust the
// extension's own mode: 'revealed' is exempt only on the video the test revealed
// (window.__ssRevealedFor, set by the test before clicking), and 'inactive' only
// off the Watch Page. Like the extension, the monitor decides which video is
// showing from location. The exemption ends when the video changes (even if
// frames were paused in between, via __ssLastV), so a Reveal that comes back on
// Back is a leak, and when the monitor sees 'hidden' after the exempt Reveal, so
// a Hide ends it too. 'hidden' before the Reveal lands doesn't end it: the test
// sets __ssRevealedFor while the page is still Hidden. Descriptions use their
// own exemption keys. Navigation suspends a Reveal without forgetting it until
// the destination video is known, matching the same-video navigation contract.
const LEAK_MONITOR = `(() => {
  let navigating = false;
  document.addEventListener('yt-navigate-start', () => { navigating = true; });
  document.addEventListener('yt-navigate-finish', () => { navigating = false; });
  const monitor = (attribute, placeholder, section, revealedKey, seenKey, lastKey) => {
    const reported = new WeakSet();
    const exempt = (mode) => {
      const video = new URLSearchParams(location.search).get('v');
      if (video !== window[lastKey]) {
        window[revealedKey] = null;
        window[seenKey] = false;
        window[lastKey] = video;
      }
      if (navigating) return false;
      if (mode === 'hidden' && window[seenKey]) {
        window[revealedKey] = null;
        window[seenKey] = false;
      }
      if (mode === 'revealed' && video !== null && video === window[revealedKey]) {
        window[seenKey] = true;
        return true;
      }
      if (mode === 'inactive') return location.pathname !== '/watch';
      return false;
    };
    const tick = () => {
      const mode = document.documentElement.getAttribute(attribute);
      if (!exempt(mode)) {
        for (const el of document.querySelectorAll('*')) {
          if (section === 'comments') {
            if (!el.tagName.includes('COMMENT') && el.id !== 'comment-teaser') continue;
          } else {
            if (!el.matches('ytd-watch-flexy #description, ytd-watch-flexy ytd-video-secondary-info-renderer, ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]')) continue;
            // A Hidden native box now contains a visible neutral control. Inspect
            // actual native text nodes, not the box's aggregated textContent or
            // dimensions, so safe controls cannot hide a leak or cause a false one.
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const node = walker.currentNode;
              const parent = node.parentElement;
              const text = (node.textContent || '').trim();
              if (!text || !parent || reported.has(node) || parent.closest('#' + placeholder)) continue;
              const range = document.createRange();
              range.selectNode(node);
              if (parent.checkVisibility({ visibilityProperty: true }) && [...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0)) {
                reported.add(node);
                window.__ssReportLeak?.({ tag: parent.tagName.toLowerCase(), mode, url: location.href, text: section + ': ' + text.slice(0, 80) });
              }
            }
            continue;
          }
          if (reported.has(el) || el.closest('#' + placeholder)) continue;
          const text = (el.textContent || '').trim();
          if (text && el.checkVisibility() && el.getBoundingClientRect().height > 0) {
            reported.add(el);
            window.__ssReportLeak?.({ tag: el.tagName.toLowerCase(), mode, url: location.href, text: section + ': ' + text.slice(0, 80) });
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  monitor(${JSON.stringify(ATTR)}, ${JSON.stringify(PLACEHOLDER_ID)}, 'comments', '__ssRevealedFor', '__ssRevealSeen', '__ssLastV');
  monitor(${JSON.stringify(DESCRIPTION_ATTR)}, ${JSON.stringify(DESCRIPTION_PLACEHOLDER_ID)}, 'description', '__ssDescriptionRevealedFor', '__ssDescriptionRevealSeen', '__ssDescriptionLastV');
})();`;

export type YouTubeTheme = 'light' | 'dark';

export const test = base.extend<{ youtubeTheme: YouTubeTheme; leaks: Leak[]; context: BrowserContext; noLeaks: void }>({
  // YouTube's own theme setting; override per describe with test.use({ youtubeTheme: 'dark' }).
  youtubeTheme: ['light', { option: true }],
  leaks: async ({}, use) => {
    await use([]);
  },
  context: async ({ leaks, youtubeTheme }, use) => {
    const extension = path.resolve('dist');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
      viewport: { width: 1280, height: 900 },
      locale: 'en-US',
      colorScheme: youtubeTheme,
    });
    // Skip the EU/UK cookie-consent interstitial.
    // PREF f6=400 is YouTube's dark-theme setting.
    await context.addCookies([
      { name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/', secure: true, sameSite: 'Lax' },
      ...(youtubeTheme === 'dark'
        ? [{ name: 'PREF', value: 'f6=400', domain: '.youtube.com', path: '/', secure: true, sameSite: 'Lax' as const }]
        : []),
    ]);
    await context.exposeFunction('__ssReportLeak', (leak: Leak) => leaks.push(leak));
    await context.addInitScript(LEAK_MONITOR);
    await use(context);
    await context.close();
  },
  page: async ({ context }, use) => {
    await use(context.pages()[0] ?? (await context.newPage()));
  },
  noLeaks: [
    async ({ leaks }, use) => {
      await use();
      expect(leaks, 'spoiler text was visible without a Reveal for the current video').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
