import { MoreHorizontal, Pencil } from 'lucide-react';

interface DataTableRow {
  id: string;
  name: string;
  subtitle: string;
  diagnosis: string;
  date: string;
  status: string;
  statusTone: 'success' | 'danger';
}

interface DataTableProps {
  title: string;
  rows: DataTableRow[];
}

export function DataTable({ title, rows }: DataTableProps) {
  return (
    <section className="preclinic-card overflow-hidden">
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
        <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">{title}</h3>
        <button type="button" className="text-xs font-semibold text-[var(--primary)]">
          Voir tout
        </button>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <th className="px-5 py-3">Nom</th>
              <th className="px-5 py-3">Diagnostic</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Statut</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="preclinic-row-hover border-t border-[var(--border)] text-sm">
                <td className="px-5 py-4">
                  <p className="font-semibold text-[var(--text-primary)]">{row.name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{row.subtitle}</p>
                </td>
                <td className="px-5 py-4 text-[var(--text-secondary)]">{row.diagnosis}</td>
                <td className="px-5 py-4 text-[var(--text-secondary)]">{row.date}</td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${row.statusTone === 'success' ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'bg-[#FFEAF0] text-[#E05573]'}`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2 text-[var(--text-secondary)]">
                    <Pencil className="h-4 w-4" />
                    <MoreHorizontal className="h-4 w-4" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
