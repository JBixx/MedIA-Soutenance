import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface GaugeChartProps {
  value: number;
  label?: string;
  color?: string;
}

export function GaugeChart({
  value,
  label = 'Valeur',
  color = '#2563EB',
}: GaugeChartProps) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const data = [
    { value: clampedValue, fill: color },
    { value: 100 - clampedValue, fill: '#E5E7EB' },
  ];

  return (
    <div className="relative flex flex-col items-center">
      <ResponsiveContainer width="100%" height={100}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            startAngle={180}
            endAngle={0}
            innerRadius={60}
            outerRadius={80}
            paddingAngle={0}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-gray-900">{clampedValue}%</span>
        {label && (
          <span className="text-xs text-gray-500">{label}</span>
        )}
      </div>
    </div>
  );
}
