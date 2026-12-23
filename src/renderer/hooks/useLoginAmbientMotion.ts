import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

export function useLoginAmbientMotion(
  rootRef: RefObject<HTMLDivElement | null>,
  parallaxRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const root = rootRef.current;
    const parallax = parallaxRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    let cleanupMove: (() => void) | undefined;

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const orbs = root.querySelectorAll<HTMLElement>('[data-orb]');
      orbs.forEach((el, i) => {
        const dx = (i % 2 === 0 ? 1 : -1) * (36 + i * 16);
        const dy = (i === 1 ? -1 : 1) * (28 + i * 12);
        gsap.to(el, {
          x: dx,
          y: dy,
          scale: 1.08 + i * 0.04,
          duration: 16 + i * 5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      const slabs = root.querySelectorAll<HTMLElement>('[data-slab]');
      slabs.forEach((el, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        gsap.to(el, {
          y: dir * (16 + (i % 3) * 6),
          x: -dir * (10 + (i % 2) * 8),
          rotation: dir * (3.2 + (i % 3) * 1.1),
          duration: 11 + i * 1.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.45,
        });
      });

      if (parallax) {
        const qx = gsap.quickTo(parallax, 'x', { duration: 1.4, ease: 'power3.out' });
        const qy = gsap.quickTo(parallax, 'y', { duration: 1.4, ease: 'power3.out' });
        const onMove = (e: PointerEvent) => {
          const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
          const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
          qx(-nx * 14);
          qy(-ny * 12);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        cleanupMove = () => window.removeEventListener('pointermove', onMove);
      }
    });

    return () => {
      cleanupMove?.();
      mm.revert();
    };
  }, [rootRef, parallaxRef]);
}
