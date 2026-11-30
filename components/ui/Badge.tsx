import type { Deadline, Urgency } from '@/lib/deadline';

const STYLES: Record<Urgency, string> = {
  overdue: 'bg-danger text-black',
  today: 'bg-white text-black',
  soon: 'border border-sky text-sky',
  upcoming: 'text-mist',
  nodate: 'text-mist',
};

export default function DeadlineBadge({ deadline }: { deadline: Deadline }) {
  return (
    <span className={`shrink-0 rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${STYLES[deadline.urgency]}`}>
      {deadline.label}
    </span>
  );
}
