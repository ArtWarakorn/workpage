import type { Deadline, Urgency } from '@/lib/deadline';

const STYLES: Record<Urgency, string> = {
  overdue: 'bg-unsent text-ink',
  today: 'bg-white text-invert',
  soon: 'bg-sky text-ink',
  upcoming: 'bg-raised text-mist',
  nodate: 'bg-raised text-mist',
};

export default function DeadlineBadge({ deadline }: { deadline: Deadline }) {
  return (
    <span className={`shrink-0 rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${STYLES[deadline.urgency]}`}>
      {deadline.label}
    </span>
  );
}
