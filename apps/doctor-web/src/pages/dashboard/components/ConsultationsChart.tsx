import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
} from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useThemeStore } from '@/store/themeStore';
import type { DashboardChartsData } from '@/services/api/dashboard';

interface ConsultationsChartProps {
  charts?: DashboardChartsData | null;
}

const periods = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
];

export function ConsultationsChart({ charts }: ConsultationsChartProps) {
  const [period, setPeriod] = useState('week');
  const isDark = useThemeStore((state) => state.isDark);
  const grid = isDark ? '#2a3340' : '#EEF0F4';
  const tick = isDark ? '#9aa5b5' : '#B0BAC9';
  const tooltipBg = isDark ? '#1a222c' : '#ffffff';
  const tooltipBorder = isDark ? '#2a3340' : '#EEF0F4';

  const data = useMemo(() => {
    if (period === 'month') {
      return (charts?.consultations_by_month ?? []).map((row) => ({
        label: row.month,
        consultations: row.count,
      }));
    }
    return (charts?.activity_by_day ?? []).map((row) => ({
      label: row.day,
      consultations: row.consultations,
    }));
  }, [charts, period]);

  const average = useMemo(() => {
    if (!data.length) return 0;
    return Math.round(data.reduce((sum, row) => sum + row.consultations, 0) / data.length);
  }, [data]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="preclinic-card h-full p-5"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">
            {period === 'week' ? 'Activité - 7 derniers jours' : 'Consultations par mois'}
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{average}</span> en moyenne
          </p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="h-9 w-[120px] rounded-lg border-[var(--border)] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periods.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="h-[220px] w-full sm:h-[248px]">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">
            Aucune donnée d&apos;activité pour le moment.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="consultationFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={grid} />
              <XAxis dataKey="label" tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  border: `1px solid ${tooltipBorder}`,
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                }}
              />
              <Area
                type="monotone"
                dataKey="consultations"
                stroke="var(--primary)"
                strokeWidth={3}
                fill="url(#consultationFill)"
                name="Consultations"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  );
}
