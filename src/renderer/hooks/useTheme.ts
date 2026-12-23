import { useCallback, useEffect, useState } from 'react';

export function useTheme() {
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    window.sdnApi.settings
      .getTheme()
      .then((t) => {
        setThemeState(t);
        document.documentElement.setAttribute('data-theme', t);
      })
      .catch(() => {
        document.documentElement.setAttribute('data-theme', 'light');
      });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      void window.sdnApi.settings.setTheme(next);
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
