'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Dot,
} from 'recharts';
import type { ChartPoint } from '@/lib/types';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint; value: number }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const { label, yield: yld } = payload[0].payload;
  return (
    <div
      style={{
        background: '#1E2333',
        border: '1px solid #2A2E3D',
        borderRadius: '6px',
        padding: '4px 10px',
      }}
    >
      <p style={{ color: '#6B7280', fontSize: '12px', fontWeight: 500, margin: '0 0 2px' }}>
        {label}
      </p>
      <p style={{ color: '#E8EBF0', fontSize: '13px', fontWeight: 600, margin: 0 }}>
        {yld.toFixed(2)}%
      </p>
    </div>
  );
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: ChartPoint;
}

function CustomDot({ cx, cy }: CustomDotProps) {
  if (cx === undefined || cy === undefined) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={5} fill="#0F1117" stroke="#4F8EF7" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={3} fill="#4F8EF7" />
    </g>
  );
}

interface ActiveDotProps {
  cx?: number;
  cy?: number;
}

function ActiveDot({ cx, cy }: ActiveDotProps) {
  if (cx === undefined || cy === undefined) return null;
  return <circle cx={cx} cy={cy} r={5} fill="#FFFFFF" stroke="#0F1117" strokeWidth={2} />;
}

interface Props {
  data: ChartPoint[];
}

export default function YieldCurveChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p style={{ color: '#6B7280', fontSize: '14px', fontWeight: 400, margin: '0 0 8px' }}>
            Yield curve data temporarily unavailable.
          </p>
          <p style={{ color: '#6B7280', fontSize: '14px', fontWeight: 400, margin: 0 }}>
            Please try again shortly.
          </p>
        </div>
      </div>
    );
  }

  const yields = data.map(d => d.yield);
  const minY = Math.min(...yields);
  const maxY = Math.max(...yields);
  const domainMin = Math.floor(minY * 5) / 5 - 0.2;
  const domainMax = Math.ceil(maxY * 5) / 5 + 0.2;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
      >
        <CartesianGrid
          strokeDasharray="4 4"
          stroke="#2A2E3D"
          horizontal={true}
          vertical={false}
        />
        <XAxis
          dataKey="label"
          type="category"
          tick={{ fill: '#6B7280', fontSize: 11, fontWeight: 500, fontFamily: 'Inter, Helvetica Neue, Arial, sans-serif' }}
          axisLine={{ stroke: '#2A2E3D' }}
          tickLine={false}
          padding={{ left: 16, right: 16 }}
        />
        <YAxis
          domain={[domainMin, domainMax]}
          tickFormatter={(v: number) => `${v.toFixed(2)}%`}
          tick={{ fill: '#6B7280', fontSize: 11, fontWeight: 400, fontFamily: 'Inter, Helvetica Neue, Arial, sans-serif' }}
          axisLine={false}
          tickLine={false}
          width={52}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={false}
        />
        <Line
          type="monotone"
          dataKey="yield"
          stroke="#4F8EF7"
          strokeWidth={2}
          dot={<CustomDot />}
          activeDot={<ActiveDot />}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
