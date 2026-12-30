import { useEffect, useState } from 'react';
import type { AppUpdateInfo, AppUpdateProgressEvent } from '../../../../shared/types/api';

export function useAppUpdater(enabled: boolean) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<AppUpdateInfo | null>(null);
  const [ev, setEv] = useState<AppUpdateProgressEvent | null>(null);
  const [dismissedTag, setDismissedTag] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const updater = window.sdnApi?.updater;
    if (!updater) return;
    const unsub = updater.onEvent((next) => {
      if (next.info) setInfo(next.info);
      setEv(next);
      if (next.phase === 'available' && next.info && next.info.tagName !== dismissedTag && enabled) {
        setOpen(true);
      }
      if (next.phase === 'error' || next.phase === 'ready') setBusy(false);
    });
    const onManual = (ce: Event) => {
      const detail = (ce as CustomEvent<AppUpdateInfo>).detail;
      if (detail) {
        setInfo(detail);
        setEv({ phase: 'available', pct: 0, messageAr: '', info: detail });
        setOpen(true);
      }
    };
    window.addEventListener('sdn:manual-update-open', onManual);
    return () => {
      unsub();
      window.removeEventListener('sdn:manual-update-open', onManual);
    };
  }, [dismissedTag, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const updater = window.sdnApi?.updater;
    if (!updater) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void updater.checkNow().then((res) => {
        if (!active || res.status !== 'available' || !res.info) return;
        if (res.info.tagName === dismissedTag) return;
        setInfo(res.info);
        setEv({ phase: 'available', pct: 0, messageAr: res.messageAr, info: res.info });
        setOpen(true);
      }).catch(() => {});
    }, 1800);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [enabled, dismissedTag]);

  const startInstall = async () => {
    if (!window.sdnApi?.updater || busy) return;
    setBusy(true);
    setEv({ phase: 'backing_up', pct: 5, messageAr: 'جاري تجهيز النسخة الاحتياطية وبدء التحديث...', info: info ?? undefined });
    try {
      await window.sdnApi.updater.startInstall();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر بدء التحديث';
      setEv({ phase: 'error', pct: 0, messageAr: msg, error: msg, info: info ?? undefined });
      setBusy(false);
    }
  };

  const dismiss = () => {
    if (busy) return;
    if (info?.tagName) setDismissedTag(info.tagName);
    setOpen(false);
  };

  return { open, info, ev, busy, startInstall, dismiss };
}
