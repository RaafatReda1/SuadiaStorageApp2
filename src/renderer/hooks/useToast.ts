import { useCallback, useState } from 'react';

export interface ToastItem {
  id: string;
  tone: 'ok' | 'err' | 'info';
  message: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (
      message: string,
      tone: ToastItem['tone'] = 'ok',
      opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>,
    ) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => {
        const deduped = prev.filter((t) => !(t.message === message && t.tone === tone));
        return [...deduped, { id, tone, message, ...opts }].slice(-3);
      });
      setTimeout(() => dismiss(id), opts?.actionLabel ? 7500 : 3800);
    },
    [dismiss],
  );

  return { toasts, push, dismiss };
}
