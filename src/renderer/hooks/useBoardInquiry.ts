import { useCallback, useEffect, useState } from 'react';
import type { InquiryFilter, InquiryResult } from '../../shared/types/reports';

export function useBoardInquiry(
  initialFilter: InquiryFilter,
  reloadKey: number,
) {
  const [filter, setFilter] = useState<InquiryFilter>(initialFilter);
  const [result, setResult] = useState<InquiryResult>({
    boards: [],
    totalWholeBoards: 0,
    totalPartialPieces: 0,
    totalMeters1d: 0,
    totalSqm: 0,
    totalValue: 0,
    summaryAr: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFilter(initialFilter);
  }, [
    initialFilter.text,
    initialFilter.materialType,
    initialFilter.status,
    initialFilter.minLengthCm,
    initialFilter.stockKind,
  ]);

  const runQuery = useCallback(async (next: InquiryFilter) => {
    setLoading(true);
    try {
      const res = await window.sdnApi.inventory.query(next);
      setResult(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runQuery(filter);
  }, [filter, reloadKey, runQuery]);

  return { filter, setFilter, result, loading, runQuery };
}
