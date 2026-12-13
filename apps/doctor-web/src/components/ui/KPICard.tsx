import { Area, AreaChart, Bar, BarChart, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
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
  caption?: string;
}

const tones = {
  teal: { bg: 'bg-[var(--primary-light)]', text: 'text-[var(--primary)]', fill: 'var(--primary)' },
  pink: { bg: 'bg-[#FFEAF0] dark:bg-[#3a2430]', text: 'text-[#FF6B8A]', fill: '#FF6B8A' },
  yellow: { bg: 'bg-[#FFF6DC] dark:bg-[#3a3420]', text: 'text-[#D5A620] dark:text-[#F9C846]', fill: '#F9C846' },
  violet: { bg: 'bg-[#F0EBFF] dark:bg-[#2c2740]', text: 'text-[#7D6BFF]', fill: '#7D6BFF' },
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
  caption,
}: KPICardProps) {
  const c = tones[tone];

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="preclinic-card preclinic-card-hover min-w-0 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${c.bg} ${c.text}`}>
            <Icon className="h-4 w-4" />
          </span>
          <p className="line-clamp-2 text-sm font-semibold leading-tight text-[var(--text-primary)]">{title}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            trendPositive ? `${c.bg} ${c.text}` : 'bg-[#FFEAF0] text-[#E05573] dark:bg-[#3a2430]'
          }`}
        >
          {trendLabel}
        </span>
      </div>

      {caption && <p className="mt-3 text-xs text-[var(--text-secondary)]">{caption}</p>}
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-[26px] font-bold leading-none text-[var(--text-primary)] sm:text-[30px]">
          {value}
          {unit && <span className="ml-1 text-sm font-medium text-[var(--text-secondary)]">{unit}</span>}
        </p>
        <div className="h-11 w-20 sm:h-12 sm:w-24">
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
    </motion.article>
  );
}
