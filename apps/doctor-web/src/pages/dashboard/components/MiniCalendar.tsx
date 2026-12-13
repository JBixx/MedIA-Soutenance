import { useMemo, useState, type ReactNode } from 'react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MiniCalendarProps {
  title: string;
  markedDates?: string[];
  footer?: ReactNode;
}

const weekDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export function MiniCalendar({ title, markedDates = [], footer }: MiniCalendarProps) {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));

  const cells = useMemo(() => {
    const monthEnd = endOfMonth(cursor);
    const startDate = startOfWeek(cursor);
    const endDate = endOfWeek(monthEnd);
    const days: Date[] = [];
    let day = startDate;
    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [cursor]);

  const marked = useMemo(
    () => markedDates.map((value) => new Date(value)).filter((date) => !Number.isNaN(date.getTime())),
    [markedDates]
  );

  return (
    <section className="preclinic-card flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">{title}</h3>
        <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] px-1.5 py-1">
          <button
            type="button"
            onClick={() => setCursor((prev) => addMonths(prev, -1))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
            aria-label="Mois précédent"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[7.5rem] text-center text-xs capitalize text-[var(--text-secondary)]">
            {format(cursor, 'MMMM yyyy', { locale: fr })}
          </span>
          <button
            type="button"
            onClick={() => setCursor((prev) => addMonths(prev, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
            aria-label="Mois suivant"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--text-muted)] sm:gap-2">
        {weekDays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center sm:gap-2">
        {cells.map((date) => {
          const active = isToday(date);
          const inMonth = isSameMonth(date, cursor);
          const booked = marked.some((item) => isSameDay(item, date));
          return (
            <div key={date.toISOString()} className="flex h-8 items-center justify-center sm:h-9">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs sm:h-8 sm:w-8 ${
                  active
                    ? 'bg-[var(--primary)] font-semibold text-white'
                    : booked
                      ? 'bg-[var(--primary-light)] font-medium text-[var(--primary)]'
                      : inMonth
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                }`}
              >
                {format(date, 'd')}
              </span>
            </div>
          );
        })}
      </div>
      {footer && <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4">{footer}</div>}
    </section>
  );
}
