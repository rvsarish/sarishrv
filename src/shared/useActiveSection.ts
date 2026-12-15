import { useEffect, useState } from 'react';

/**
 * Reports which section currently owns the navigation highlight.
 *
 * Selection is based on the section whose top has most recently crossed a
 * line just beneath the fixed header, rather than whichever section happens
 * to touch the viewport most, so a tall previous section cannot keep an
 * already-visible next section from becoming active.
 */
export function useActiveSection(ids: readonly string[]) {
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = Math.min(180, window.innerHeight * 0.3);
      let current = '';
      for (const id of ids) {
        const section = document.getElementById(id);
        if (!section) continue;
        const rect = section.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) current = id;
      }
      // At the very bottom of the page, the final section should be active
      // even if short content or a large footer keeps its top below the marker.
      if (!current && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        for (let index = ids.length - 1; index >= 0; index -= 1) {
          const section = document.getElementById(ids[index]);
          if (section) {
            const rect = section.getBoundingClientRect();
            if (rect.bottom > 0 && rect.top < window.innerHeight) {
              current = ids[index];
              break;
            }
          }
        }
      }
      setActiveId(current);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ids]);

  return activeId;
}
