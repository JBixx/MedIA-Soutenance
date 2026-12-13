import { motion } from 'framer-motion';
import type { ActivityByDay } from '@/services/api/dashboard';

interface ActivityChartProps {
  activityByDay?: ActivityByDay[] | null;
}

export function ActivityChart({ activityByDay }: ActivityChartProps) {
  const data = activityByDay ?? [];
  const max = Math.max(1, ...data.map((row) => row.consultations));
  const total = data.reduce((sum, row) => sum + row.consultations, 0);
  const ratio = Math.min(92, Math.max(12, (total / (max * Math.max(data.length, 1))) * 100));

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="preclinic-card flex h-full flex-col p-5 sm:p-6"
    >
      <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">
        Activité journalière
      </h3>

      <div className="mt-6 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
        {data.slice(0, 4).map((row) => (
          <div key={row.day}>
            <p className="text-lg font-bold text-[var(--text-primary)]">{row.consultations}</p>
            <p className="text-[11px] text-[var(--text-secondary)]">{row.day}</p>
          </div>
        ))}
        {data.length === 0 && (
          <p className="col-span-4 text-sm text-[var(--text-secondary)]">Aucune activité récente.</p>
        )}
      </div>

      <div className="relative mt-8 h-3 rounded-full bg-[var(--surface-muted)]">
        <div className="absolute left-[8%] top-0 h-3 w-[25%] rounded-full bg-[#ff6b8a]/40" />
        <div className="absolute left-[33%] top-0 h-3 w-[34%] rounded-full bg-[var(--primary)]" />
        <div className="absolute left-[67%] top-0 h-3 w-[25%] rounded-full bg-[#f9c846]/60" />
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[var(--bg-card)] bg-[var(--primary)] shadow"
          style={{ left: `${ratio}%` }}
        />
      </div>
      <div className="mt-3 flex justify-between text-[11px] text-[var(--text-muted)]">
        <span>Faible</span>
        <span>Moyenne ({total})</span>
        <span>Forte</span>
      </div>
    </motion.section>
  );
}
