import { DESCRIPTION_PLACEHOLDER_ID } from '../core/constants';
import { DESCRIPTION_ANCHOR } from '../core/selectors';
import type { ShieldMode } from '../core/state';
import type { PlaceholderActions } from './placeholder';

/** Owns only our controls; YouTube keeps ownership of the Description content. */
export function createDescriptionControl(doc: Document, actions: PlaceholderActions) {
  const control = doc.createElement('div');
  control.id = DESCRIPTION_PLACEHOLDER_ID;
  const label = doc.createElement('span');
  label.textContent = 'Description hidden by Spoiler Shield';
  const button = doc.createElement('button');
  button.type = 'button';
  control.append(label, button);
  let mode: ShieldMode = 'hidden';

  control.addEventListener('click', (event) => {
    // The native Description box also handles clicks to expand itself.
    event.stopPropagation();
    if (!(event.target instanceof Element) || !event.target.closest('button')) return;
    if (mode === 'revealed') actions.onHide();
    else actions.onReveal();
  });
  for (const type of ['keydown', 'keyup'] as const) {
    control.addEventListener(type, (event) => {
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
    });
  }

  return {
    sync(nextMode: ShieldMode): void {
      mode = nextMode;
      if (mode === 'inactive') {
        control.remove();
        return;
      }
      const container = doc.querySelector(DESCRIPTION_ANCHOR);
      if (!container) return; // The stylesheet keeps unrecognised layouts Hidden.
      label.hidden = mode === 'revealed';
      const buttonText = mode === 'revealed' ? 'Hide description' : 'Show description';
      if (button.textContent !== buttonText) button.textContent = buttonText;
      control.dataset.view = mode;
      if (control.parentElement !== container) container.append(control);
    },
  };
}
