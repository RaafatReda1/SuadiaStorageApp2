import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PHOTO_OPTIONS,
  FULL_CROP,
  processBoardPhoto,
  renderRotatedPreview,
  type PhotoProcessOptions,
  type ProcessedBoardPhoto,
} from '../../../utils/processBoardPhoto';

export interface BoardPhotoStudioResult {
  swatchUrl: string;
  filePath: string;
  baseHex: string;
  secondaryHex: string;
  colorName: string;
}

export function useBoardPhotoStudio(
  open: boolean,
  initialName: string,
  onConfirm: (result: BoardPhotoStudioResult) => void | Promise<void>,
  onClose: () => void,
) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [rawPreviewUrl, setRawPreviewUrl] = useState<string>('');
  const [dragging, setDragging] = useState(false);
  const [options, setOptions] = useState<PhotoProcessOptions>(DEFAULT_PHOTO_OPTIONS);
  const [processed, setProcessed] = useState<ProcessedBoardPhoto | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [colorName, setColorName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSourceImg(null);
      setRawPreviewUrl('');
      setProcessed(null);
      setShowOriginal(false);
      setDragging(false);
      setError(null);
      return;
    }
    setColorName(initialName);
    setOptions(DEFAULT_PHOTO_OPTIONS);
    setSourceImg(null);
    setRawPreviewUrl('');
    setProcessed(null);
    setError(null);
  }, [open, initialName]);

  const rotatedPreviewUrl = useMemo(() => {
    if (!sourceImg) return '';
    try {
      return renderRotatedPreview(sourceImg, options.rotationDeg, options.fineAngleDeg).url;
    } catch {
      return rawPreviewUrl;
    }
  }, [sourceImg, options.rotationDeg, options.fineAngleDeg, rawPreviewUrl]);

  useEffect(() => {
    if (!sourceImg) {
      setProcessed(null);
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        setProcessed(processBoardPhoto(sourceImg, options));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر معالجة الصورة');
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [sourceImg, options]);

  const onFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('يرجى اختيار ملف صورة صالح (JPG / PNG / WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        setOptions(DEFAULT_PHOTO_OPTIONS);
        setSourceImg(img);
        setRawPreviewUrl(dataUrl);
        setError(null);
      };
      img.onerror = () => setError('تعذر قراءة ملف الصورة المحدد.');
      img.src = dataUrl;
    };
    reader.onerror = () => setError('تعذر تحميل الصورة المختارة.');
    reader.readAsDataURL(file);
  };

  const changePhoto = () => {
    setSourceImg(null);
    setProcessed(null);
    setRawPreviewUrl('');
    setShowOriginal(false);
  };

  const updateOption = <K extends keyof PhotoProcessOptions>(k: K, val: PhotoProcessOptions[K]) => {
    setOptions((prev) => ({ ...prev, [k]: val }));
  };

  const rotate90 = () => {
    setOptions((prev) => ({ ...prev, rotationDeg: (prev.rotationDeg + 90) % 360 }));
  };

  const resetCrop = () => {
    setOptions((prev) => ({ ...prev, crop: FULL_CROP, fineAngleDeg: 0, rotationDeg: 0 }));
  };

  const resetAdjustments = () => setOptions(DEFAULT_PHOTO_OPTIONS);

  const confirm = async () => {
    if (!processed) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await window.sdnApi.inventory.saveProcessedSwatch(processed.dataUrl);
      await onConfirm({
        swatchUrl: saved.swatchUrl,
        filePath: saved.filePath,
        baseHex: processed.baseHex,
        secondaryHex: processed.secondaryHex,
        colorName: colorName.trim() || initialName || 'مظهر حقيقي للوح',
      });
      onClose();
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (/No handler registered/i.test(raw)) {
        setError('يلزم إعادة تشغيل التطبيق مرة واحدة لتفعيل خدمة حفظ الصور الخارجية الجديدة.');
      } else {
        setError(raw ? raw.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '') : 'فشل حفظ الصورة في مجلد العينات');
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    fileInputRef, sourceImg, rawPreviewUrl, rotatedPreviewUrl, dragging, setDragging,
    options, updateOption, rotate90, resetCrop, resetAdjustments, processed, showOriginal, setShowOriginal,
    colorName, setColorName, saving, error, onFileSelected, changePhoto, confirm,
  };
}
