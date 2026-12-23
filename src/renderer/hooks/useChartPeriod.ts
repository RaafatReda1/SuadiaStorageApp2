import { useEffect, useState } from 'react';
import { DEFAULT_CHART_PERIOD, type ChartPeriodState } from '../utils/aggregateChartSeries';

export function useChartPeriod(globalPeriod?: ChartPeriodState) {
  const [period, setPeriod] = useState<ChartPeriodState>(globalPeriod ?? DEFAULT_CHART_PERIOD);

  useEffect(() => {
    if (globalPeriod) setPeriod(globalPeriod);
  }, [
    globalPeriod?.granularity,
    globalPeriod?.range,
    globalPeriod?.fromDate,
    globalPeriod?.toDate,
  ]);

  return {
    period,
    setGranularity: (granularity: ChartPeriodState['granularity']) =>
      setPeriod((p) => ({ ...p, granularity })),
    setRange: (range: ChartPeriodState['range']) =>
      setPeriod((p) => ({ ...p, range })),
    setFromDate: (fromDate: string) =>
      setPeriod((p) => ({ ...p, fromDate })),
    setToDate: (toDate: string) =>
      setPeriod((p) => ({ ...p, toDate })),
  };
}
