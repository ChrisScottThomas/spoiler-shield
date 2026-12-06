import { PLACEHOLDER_ANCHOR } from '../core/selectors';

/**
 * Keeps the Placeholder directly before its section (Comments by default).
 * Returns false when the section can't be found; its content then stays Hidden
 * by the stylesheet with no Reveal (fail closed, ADR 0002).
 */
export function ensurePlaced(doc: Document, placeholder: HTMLElement, anchorSelector = PLACEHOLDER_ANCHOR): boolean {
  const anchor = doc.querySelector(anchorSelector);
  if (!anchor?.parentElement) return false;
  if (anchor.previousElementSibling !== placeholder) {
    anchor.parentElement.insertBefore(placeholder, anchor);
  }
  return true;
}
