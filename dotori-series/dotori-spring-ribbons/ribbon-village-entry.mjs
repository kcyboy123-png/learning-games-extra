import { createRibbonHost } from './kkomi-ribbon-host.mjs';

const CHAPTERS = new Map([[1, 'ch1'], [2, 'ch2']]);

export function adaptRibbonHost({ iframe }) {
  let current = null;

  const host = createRibbonHost({
    iframe,
    onReady(event) {
      if (current?.chapterId === event.chapter) {
        current.onReady?.({ ...event, chapter: current.chapter });
      }
    },
    onExit(event) {
      const request = current;
      current = null;
      request?.onClose?.(event);
    },
  });

  return {
    open({ chapter, onReady, onClose }) {
      const chapterId = CHAPTERS.get(chapter);
      if (!chapterId) throw new RangeError('Expected ribbon chapter 1 or 2.');
      const result = host.open({ chapter: chapterId });
      current = { chapter, chapterId, onReady, onClose };
      return result;
    },
    isOpen: () => current !== null,
    close() {
      current = null;
      host.close();
    },
  };
}
