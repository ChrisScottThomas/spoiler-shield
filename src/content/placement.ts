import { PLACEHOLDER_ANCHOR } from '../core/selectors';

/**
 * Keeps the Comments Placeholder directly before its section.
 * Returns false when the section can't be found; Comments then stay Hidden
 * by the stylesheet with no Reveal (fail closed, ADR 0002).
 */
export function ensurePlaced(doc: Document, placeholder: HTMLElement): boolean {
  const anchor = doc.querySelector(PLACEHOLDER_ANCHOR);
  if (!anchor?.parentElement) return false;
  if (anchor.previousElementSibling !== placeholder) {
    anchor.parentElement.insertBefore(placeholder, anchor);
  }
  return true;
}
