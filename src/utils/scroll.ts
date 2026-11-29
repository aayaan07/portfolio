function smoothScrollToPosition(getTargetY: () => number) {
  const startY = window.scrollY;
  const initialTargetY = getTargetY();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo(0, initialTargetY);
    return;
  }

  const html = document.documentElement;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  html.dataset.anchorScrolling = 'true';

  const distance = Math.abs(initialTargetY - startY);
  const duration = Math.min(950, Math.max(420, distance * 0.22));
  const startTime = performance.now();
  let rafId = 0;
  let cancelled = false;

  const cancel = () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
    delete html.dataset.anchorScrolling;
    html.style.scrollBehavior = prevBehavior;
    cleanupListeners();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Space', ' '].includes(e.key)) {
      cancel();
    }
  };

  const cleanupListeners = () => {
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', onKeyDown);
  };

  window.addEventListener('wheel', cancel, { passive: true, once: true });
  window.addEventListener('touchstart', cancel, { passive: true, once: true });
  window.addEventListener('keydown', onKeyDown, { passive: true });

  const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    const destY = getTargetY();
    const y = startY + (destY - startY) * easeOutQuart(t);
    window.scrollTo(0, y);

    if (t < 1) {
      rafId = requestAnimationFrame(step);
    } else {
      window.scrollTo(0, destY);
      delete html.dataset.anchorScrolling;
      html.style.scrollBehavior = prevBehavior;
      cleanupListeners();
    }
  };

  rafId = requestAnimationFrame(step);
}

export function smoothScrollToTarget(target: HTMLElement) {
  const scrollMarginTop = parseFloat(getComputedStyle(target).scrollMarginTop || '0') || 0;
  smoothScrollToPosition(() => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(
      maxScroll,
      Math.max(0, target.getBoundingClientRect().top + window.scrollY - scrollMarginTop)
    );
  });
}

export function smoothScrollToTop() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  smoothScrollToPosition(() => 0);
}
