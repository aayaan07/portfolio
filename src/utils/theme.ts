export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'portfolio_theme';

export function getTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  if (document.documentElement.classList.contains('dark')) return 'dark';
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeDom(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);

  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.content = isDark ? '#0A0A0C' : '#FAFAFA';
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {}

  window.dispatchEvent(new CustomEvent('theme-change', { detail: { theme } }));
}

/**
 * Transitions between light and dark mode with an expanding circular/spherical
 * reveal originating from the given viewport coordinates (e.g. Sun/Moon center).
 */
export function toggleThemeFromPoint(originX: number, originY: number): ThemeMode {
  const nextTheme: ThemeMode = getTheme() === 'dark' ? 'light' : 'dark';
  if (typeof document === 'undefined') return nextTheme;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const endRadius = Math.hypot(
    Math.max(originX, window.innerWidth - originX),
    Math.max(originY, window.innerHeight - originY)
  );

  if (reduceMotion) {
    applyThemeDom(nextTheme);
    return nextTheme;
  }

  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  if (typeof doc.startViewTransition === 'function') {
    const transition = doc.startViewTransition(() => {
      applyThemeDom(nextTheme);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${originX}px ${originY}px)`,
              `circle(${endRadius}px at ${originX}px ${originY}px)`,
            ],
          },
          {
            duration: 750,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // View transition aborted or unsupported pseudo-element; DOM theme is already applied
      });

    return nextTheme;
  }

  // Fallback circular sphere sweep for browsers without View Transitions API
  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:9999',
    'pointer-events:none',
    `background:${nextTheme === 'dark' ? '#0A0A0C' : '#FAFAFA'}`,
    `clip-path:circle(0px at ${originX}px ${originY}px)`,
  ].join(';');
  document.body.appendChild(overlay);

  const expand = overlay.animate(
    {
      clipPath: [
        `circle(0px at ${originX}px ${originY}px)`,
        `circle(${endRadius}px at ${originX}px ${originY}px)`,
      ],
    },
    {
      duration: 520,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  );

  expand.onfinish = () => {
    applyThemeDom(nextTheme);
    const fade = overlay.animate(
      { opacity: [1, 0] },
      { duration: 220, easing: 'ease-out', fill: 'forwards' }
    );
    fade.onfinish = () => overlay.remove();
  };

  return nextTheme;
}
