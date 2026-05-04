export interface YieldCurveRow {
  id: number;
  curve_date: string;
  y_1m: number | null;
  y_2m: number | null;
  y_3m: number | null;
  y_4m: number | null;
  y_6m: number | null;
  y_1y: number | null;
  y_2y: number | null;
  y_3y: number | null;
  y_5y: number | null;
  y_7y: number | null;
  y_10y: number | null;
  y_20y: number | null;
  y_30y: number | null;
  fetched_at: string;
}

export interface ChartPoint {
  label: string;
  yield: number;
}

export const TENORS: Array<{ key: keyof YieldCurveRow; label: string }> = [
  { key: 'y_1m',  label: '1M'  },
  { key: 'y_2m',  label: '2M'  },
  { key: 'y_3m',  label: '3M'  },
  { key: 'y_4m',  label: '4M'  },
  { key: 'y_6m',  label: '6M'  },
  { key: 'y_1y',  label: '1Y'  },
  { key: 'y_2y',  label: '2Y'  },
  { key: 'y_3y',  label: '3Y'  },
  { key: 'y_5y',  label: '5Y'  },
  { key: 'y_7y',  label: '7Y'  },
  { key: 'y_10y', label: '10Y' },
  { key: 'y_20y', label: '20Y' },
  { key: 'y_30y', label: '30Y' },
];

export function buildChartData(row: YieldCurveRow): ChartPoint[] {
  return TENORS
    .filter(t => row[t.key] !== null && row[t.key] !== undefined)
    .map(t => ({
      label: t.label,
      yield: row[t.key] as number,
    }));
}

export function formatSettlementDate(curveDate: string): string {
  const d = new Date(curveDate + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  });
}

function getPreviousBusinessDay(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  // Skip Sunday (0) and Saturday (6)
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() - 1);
  }
  return d;
}

export function isStale(row: YieldCurveRow): boolean {
  const curveDate = new Date(row.curve_date + 'T00:00:00');

  // Get current time in ET using offset approximation
  const nowUTC = new Date();
  // ET = UTC-5 (EST) or UTC-4 (EDT). Use Intl to get current ET date/hour.
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
  });
  const parts = etFormatter.formatToParts(nowUTC);
  const get = (type: string) => parseInt(parts.find(p => p.type === type)?.value ?? '0', 10);
  const hourET = get('hour');
  const yearET = get('year');
  const monthET = get('month') - 1;
  const dayET = get('day');

  const todayET = new Date(yearET, monthET, dayET);
  const curveDateLocal = new Date(yearET, monthET, dayET);
  curveDateLocal.setTime(curveDate.getTime());

  // Before 3 PM ET: no staleness warning
  if (hourET < 15) return false;

  // After 3 PM ET: stale if curve_date is before today's date
  const curveDay = new Date(row.curve_date + 'T00:00:00');
  const todayStr = `${yearET}-${String(monthET + 1).padStart(2, '0')}-${String(dayET).padStart(2, '0')}`;
  const todayDate = new Date(todayStr + 'T00:00:00');

  // It's a weekend day: last business day is fine
  const dow = todayDate.getDay();
  const lastBizDay = (dow === 0 || dow === 6)
    ? getPreviousBusinessDay(todayDate)
    : getPreviousBusinessDay(todayDate);

  // Not stale if curve_date >= today OR curve_date === lastBizDay
  if (curveDay >= todayDate) return false;
  if (curveDay >= lastBizDay) return false;

  return true;
}
