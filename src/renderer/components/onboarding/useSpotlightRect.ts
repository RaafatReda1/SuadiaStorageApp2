import { useEffect, useState, type CSSProperties } from 'react';

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 6;

function readRect(selector: string): { el: Element; rect: SpotlightRect } | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  return {
    el,
    rect: {
      top: Math.max(4, r.top - PAD),
      left: Math.max(4, r.left - PAD),
      width: Math.min(window.innerWidth - 8, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 8, r.height + PAD * 2),
    },
  };
}

export function useSpotlightRect(selector: string | null, active: boolean, stepKey: string): SpotlightRect | null {
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  useEffect(() => {
    if (!active || !selector) {
      setRect(null);
      return;
    }
    let cancelled = false;
    let tries = 0;
    let scrolled = false;
    let timer = 0;
    let settleTimer = 0;

    const measure = () => {
      if (cancelled) return;
      const found = readRect(selector);
      if (!found) {
        if (tries < 14) {
          tries += 1;
          timer = window.setTimeout(measure, 75);
        } else {
          setRect(null);
        }
        return;
      }
      if (!scrolled) {
        scrolled = true;
        const r = found.el.getBoundingClientRect();
        if (r.top < 72 || r.bottom > window.innerHeight - 72) {
          found.el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          settleTimer = window.setTimeout(() => {
            const after = readRect(selector);
            if (!cancelled) setRect(after?.rect ?? found.rect);
          }, 320);
        }
      }
      setRect(found.rect);
    };

    const sync = () => {
      const found = readRect(selector);
      if (found && !cancelled) setRect(found.rect);
    };

    measure();
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(settleTimer);
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [selector, active, stepKey]);

  return rect;
}

export function computePopoverStyle(rect: SpotlightRect | null, cardW = 372, cardH = 320): CSSProperties {
  const margin = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(cardW, vw - margin * 2);

  if (!rect) {
    return { width: w, top: Math.max(margin, (vh - cardH) / 2), left: Math.max(margin, (vw - w) / 2) };
  }

  let left = rect.left + rect.width - w;
  let top = rect.top + rect.height + 14;

  if (rect.width < vw * 0.42 && rect.left > w + 28) {
    left = rect.left - w - 16;
    top = rect.top;
  } else if (rect.width < vw * 0.42 && vw - (rect.left + rect.width) > w + 28) {
    left = rect.left + rect.width + 16;
    top = rect.top;
  } else if (top + cardH > vh - margin) {
    top = rect.top - cardH - 14;
    if (top < margin) top = Math.max(margin, vh - cardH - margin);
  }

  left = Math.min(Math.max(margin, left), vw - w - margin);
  top = Math.min(Math.max(margin, top), vh - Math.min(cardH, vh - margin * 2) - margin);
  return { width: w, top, left };
}
