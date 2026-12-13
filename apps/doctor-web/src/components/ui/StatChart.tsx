import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Point {
  label: string;
  value: number;
}

interface StatChartProps {
  title: string;
  value: number;
  subtitle: string;
  data: Point[];
}

export function StatChart({ title, value, subtitle, data }: StatChartProps) {
  return (
    <section className="preclinic-card p-5 md:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">{title}</h3>
          <p className="mt-1 text-[28px] font-bold text-[var(--text-primary)]">{value}</p>
          <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
        </div>
            <select className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs text-[var(--text-secondary)]">
          <option>2026</option>
          <option>2025</option>
        </select>
      </div>

      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="statFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tick={{ fill: '#B0BAC9', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fill: '#B0BAC9', fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                color: 'var(--text-primary)',
              }}
            />
            <Area type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2.5} fill="url(#statFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
