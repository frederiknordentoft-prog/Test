import { exportBook, importBook } from '../core/save';
import type { Book } from '../core/types';
import { bookTitle } from './title';

/** ready: made ahead of time, because Safari only shares straight from the touch that asked for it. */
export async function packBook(book: Book): Promise<File> {
  const name = `${bookTitle(book.name)}.dagmar.json`;
  return new File([await exportBook(book)], name, { type: 'application/json' });
}
export async function sendFile(ready: File): Promise<void> {
  if (navigator.canShare?.({ files: [ready] })) {
    try { await navigator.share({ files: [ready] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(ready);
  a.href = url; a.download = ready.name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
/** Must be called from a touch. Resolves with the book, null when nothing was chosen, and throws when it was not a book. */
export function fetchBook(): Promise<Book | null> {
  return new Promise((res, rej) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true;
    i.addEventListener('cancel', () => { i.remove(); res(null); });
    i.addEventListener('change', () => { const f = i.files?.[0]; i.remove(); if (f) f.text().then(importBook).then(res, rej); else res(null); });
    // Safari may forget an input that nobody holds on to while its picker is open.
    document.body.append(i);
    i.click();
  });
}
