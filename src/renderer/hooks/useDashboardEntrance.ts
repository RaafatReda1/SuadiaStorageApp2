import { useLayoutEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';

export function useDashboardEntrance(
  rootRef: RefObject<HTMLDivElement | null>,
  ready: boolean,
): void {
  const hasAnimated = useRef(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const search = root.querySelector('[data-dash-search]');
      const head = root.querySelector('[data-dash-head]');
      const hero = root.querySelector('[data-dash-bento] > :first-child');
      const kpis = Array.from(root.querySelectorAll('[data-dash-kpis] > *'));
      const sections = Array.from(root.querySelectorAll('[data-dash-section]'));
      const allTargets = [search, head, hero, ...kpis, ...sections].filter(
        (el): el is Element => Boolean(el),
      );
      if (allTargets.length === 0) return;

      if (!ready) {
        if (!hasAnimated.current) {
          gsap.set(allTargets, { autoAlpha: 0 });
        }
        return;
      }

      if (hasAnimated.current) return;
      if (!hero && sections.length === 0) return;
      hasAnimated.current = true;

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          gsap.set(allTargets, { clearProps: 'transform,opacity,visibility' });
        },
      });

      if (search) {
        tl.fromTo(
          search,
          { y: -22, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.52, ease: 'power3.out' },
        );
      }
      if (head) {
        tl.fromTo(
          head,
          { y: 16, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.44, ease: 'power2.out' },
          search ? '-=0.32' : 0,
        );
      }
      if (hero) {
        tl.fromTo(
          hero,
          { y: 42, scale: 0.93, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: 'expo.out' },
          '-=0.3',
        );
      }
      if (kpis.length > 0) {
        tl.fromTo(
          kpis,
          { y: 30, scale: 0.94, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.56,
            stagger: 0.08,
            ease: 'back.out(1.25)',
          },
          '-=0.45',
        );
      }
      if (sections.length > 0) {
        tl.fromTo(
          sections,
          { y: 40, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.66,
            stagger: 0.12,
            ease: 'power3.out',
          },
          '-=0.35',
        );
      }
    });

    return () => mm.revert();
  }, [rootRef, ready]);
}
