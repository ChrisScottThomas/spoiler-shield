import { ATTR, DESCRIPTION_ATTR } from '../core/constants';
import { DESCRIPTION_ANCHOR } from '../core/selectors';
import { createRevealState } from '../core/state';
import { videoIdFrom } from '../core/url';
import { dismissExplainer, shouldShowExplainer, type KeyValueStore } from './explainer';
import { createPlaceholder, renderPlaceholder } from './placeholder';
import { ensurePlaced } from './placement';

const root = document.documentElement;
const state = createRevealState();
const descriptionState = createRevealState();
const store: KeyValueStore = {
  get: (key) => chrome.storage.local.get(key),
  set: (items) => chrome.storage.local.set(items),
};
let showExplainer = false;
let explainerDismissed = false;

const placeholder = createPlaceholder(document, {
  onReveal() {
    state.reveal();
    if (!explainerDismissed) {
      explainerDismissed = true;
      showExplainer = false;
      void dismissExplainer(store).catch(() => {});
    }
    sync();
  },
  onHide() {
    state.hide();
    sync();
  },
});

const descriptionPlaceholder = createPlaceholder(
  document,
  {
    onReveal() {
      descriptionState.reveal();
      sync();
    },
    onHide() {
      descriptionState.hide();
      sync();
    },
  },
  'description',
);

/** Pushes the current state into the page. Safe to call as often as you like. */
function sync(): void {
  const mode = state.mode();
  const descriptionMode = descriptionState.mode();
  root.setAttribute(ATTR, mode);
  root.setAttribute(DESCRIPTION_ATTR, descriptionMode);
  if (mode === 'inactive') return;
  if (ensurePlaced(document, placeholder)) {
    renderPlaceholder(placeholder, { mode: mode === 'revealed' ? 'revealed' : 'hidden', showExplainer });
  }
  if (ensurePlaced(document, descriptionPlaceholder, DESCRIPTION_ANCHOR)) {
    renderPlaceholder(
      descriptionPlaceholder,
      { mode: descriptionMode === 'revealed' ? 'revealed' : 'hidden', showExplainer: false },
      'description',
    );
  }
}

function onLocationChange(): void {
  const videoId = videoIdFrom(location.href);
  state.navigatedTo(videoId);
  descriptionState.navigatedTo(videoId);
  sync();
}

// YouTube is a single-page app: clicks, autoplay and Back don't reload the page.
document.addEventListener('yt-navigate-start', () => {
  state.navigationStarted();
  descriptionState.navigationStarted();
  sync();
});
document.addEventListener('yt-navigate-finish', onLocationChange);
window.addEventListener('popstate', onLocationChange);

// Backstop for missed navigation events, and re-placing the Placeholder after re-renders.
// requestAnimationFrame runs before the next paint, so a changed video is Hidden before it is drawn.
let frameQueued = false;
new MutationObserver(() => {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    if (videoIdFrom(location.href) !== state.currentVideoId()) onLocationChange();
    else sync();
  });
}).observe(root, { childList: true, subtree: true });

onLocationChange();
void shouldShowExplainer(store)
  .then((show) => {
    showExplainer = show && !explainerDismissed;
    sync();
  })
  .catch(() => {});
