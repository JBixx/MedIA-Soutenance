import { Area, AreaChart, Bar, BarChart, ResponsiveContainer } from 'recharts';
import type { LucideIcon } from 'lucide-react';

interface ChartPoint {
  value: number;
}

interface KPICardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  trendLabel: string;
  trendPositive?: boolean;
  tone: 'teal' | 'pink' | 'yellow' | 'violet';
  chartType?: 'area' | 'bar';
  data?: ChartPoint[];
}

const tones = {
  teal: { bg: 'bg-[#E8F5F3]', text: 'text-[#2B8C7E]', fill: '#2B8C7E' },
  pink: { bg: 'bg-[#FFEAF0]', text: 'text-[#FF6B8A]', fill: '#FF6B8A' },
  yellow: { bg: 'bg-[#FFF6DC]', text: 'text-[#D5A620]', fill: '#F9C846' },
  violet: { bg: 'bg-[#F0EBFF]', text: 'text-[#7D6BFF]', fill: '#7D6BFF' },
};

export function KPICard({
  title,
  value,
  unit,
  icon: Icon,
  trendLabel,
  trendPositive = true,
  tone,
  chartType = 'area',
  data = [{ value: 20 }, { value: 35 }, { value: 28 }, { value: 43 }, { value: 50 }],
}: KPICardProps) {
  const c = tones[tone];

  return (
    <article className="preclinic-card preclinic-card-hover p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${c.bg} ${c.text}`}>
            <Icon className="h-4 w-4" />
          </span>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${trendPositive ? 'bg-[#EAF8F0] text-[#2E8C62]' : 'bg-[#FFEAF0] text-[#E05573]'}`}
        >
          {trendLabel}
        </span>
      </div>

      <p className="mt-3 text-xs text-[var(--text-secondary)]">vs last month</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-[30px] font-bold leading-none text-[var(--text-primary)]">
          {value}
          {unit && <span className="ml-1 text-sm font-medium text-[var(--text-secondary)]">{unit}</span>}
        </p>
        <div className="h-12 w-24">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={data}>
                <Bar dataKey="value" radius={[3, 3, 0, 0]} fill={c.fill} />
              </BarChart>
            ) : (
              <AreaChart data={data}>
                <Area type="monotone" dataKey="value" stroke={c.fill} fill={c.fill} fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </article>
  );
}
