import type { CutMode } from '../../shared/types/movements';

export interface CutPriceResult {
  autoPrice: number | null;
  requiresManual: boolean;
  labelAr: string;
  measureValue: number;
  unitAr: string;
}

export function calcCutPrice(params: {
  cutMode: CutMode;
  cutLengthCm: number;
  cutWidthCm: number;
  pricePerMeter1d: number | null;
  pricePerSqm2d: number | null;
}): CutPriceResult {
  if (params.cutMode === '1d') {
    const meters = Number((params.cutLengthCm / 100).toFixed(3));
    if (params.pricePerMeter1d !== null && params.pricePerMeter1d > 0) {
      return {
        autoPrice: Number((meters * params.pricePerMeter1d).toFixed(2)),
        requiresManual: false,
        labelAr: `حساب تلقائي (${params.pricePerMeter1d} ر.س / م طولي)`,
        measureValue: meters,
        unitAr: 'م طولي',
      };
    }
    return {
      autoPrice: null,
      requiresManual: true,
      labelAr: 'سعر المتر الطولي غير محدد في الوارد — أدخل السعر يدوياً',
      measureValue: meters,
      unitAr: 'م طولي',
    };
  }

  const sqm = Number(((params.cutLengthCm * params.cutWidthCm) / 10000).toFixed(3));
  if (params.pricePerSqm2d !== null && params.pricePerSqm2d > 0) {
    return {
      autoPrice: Number((sqm * params.pricePerSqm2d).toFixed(2)),
      requiresManual: false,
      labelAr: `حساب تلقائي (${params.pricePerSqm2d} ر.س / م²)`,
      measureValue: sqm,
      unitAr: 'م²',
    };
  }
  return {
    autoPrice: null,
    requiresManual: true,
    labelAr: 'سعر المتر المربع غير محدد في الوارد — أدخل السعر يدوياً',
    measureValue: sqm,
    unitAr: 'م²',
  };
}
