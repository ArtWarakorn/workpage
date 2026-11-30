import DeadlineBadge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getDeadline } from '@/lib/deadline';
import type { Work } from '@/types/models';

interface WorkCardProps {
  work: Work;
  onToggle: () => void;
}

export default function WorkCard({ work, onToggle }: WorkCardProps) {
  const done = Boolean(work.work_status);
  const deadline = getDeadline(work.work_date_end);

  return (
    <li className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className={`text-lg font-semibold break-words ${done ? 'text-mist line-through' : ''}`}>
            {work.work_title}
          </h3>
          {!done && deadline.urgency !== 'nodate' && <DeadlineBadge deadline={deadline} />}
        </div>
        {work.work_detail && (
          <p className="mt-1 max-w-prose break-words whitespace-pre-line text-mist">{work.work_detail}</p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-5 text-sm text-mist tabular-nums">
          {work.work_date_start && <span>สั่ง {work.work_date_start}</span>}
          {work.work_date_end && <span>ส่ง {work.work_date_end}</span>}
        </p>
      </div>
      <Button variant={done ? 'quiet' : 'secondary'} className="shrink-0 self-start" onClick={onToggle}>
        {done ? 'ย้ายกลับเป็นยังไม่เสร็จ' : 'ทำเสร็จแล้ว'}
      </Button>
    </li>
  );
}
