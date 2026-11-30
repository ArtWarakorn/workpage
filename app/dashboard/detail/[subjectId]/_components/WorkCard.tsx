import DeadlineBadge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { formatThaiDate } from '@/lib/date';
import { getDeadline } from '@/lib/deadline';
import type { Work } from '@/types/models';

interface WorkCardProps {
  work: Work;
  onToggle: () => void;
}

export default function WorkCard({ work, onToggle }: WorkCardProps) {
  const sent = Boolean(work.work_status);
  const deadline = getDeadline(work.work_date_end);

  return (
    <li
      className={`flex flex-col gap-4 rounded-xl border-2 bg-sunken p-4 transition-colors duration-300 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-5 ${
        sent ? 'border-sent' : 'border-unsent'
      }`}
      style={{ viewTransitionName: `work-${work.work_id}` }}
    >
      <div className="min-w-0">
        <p className={`flex items-center gap-1.5 text-sm font-semibold ${sent ? 'text-sent' : 'text-unsent'}`}>
          <Icon name={sent ? 'check' : 'clock'} className="size-4" />
          {sent ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className={`min-w-0 text-lg font-semibold break-words ${sent ? 'text-mist' : ''}`}>{work.work_title}</h3>
          {!sent && deadline.urgency !== 'nodate' && <DeadlineBadge deadline={deadline} />}
        </div>
        {work.work_detail && (
          <p className="mt-1 max-w-prose break-words whitespace-pre-line text-mist">{work.work_detail}</p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-5 text-sm text-mist tabular-nums">
          {work.work_date_end ? <span>กำหนดส่ง {formatThaiDate(work.work_date_end)}</span> : <span>ไม่ระบุวันส่ง</span>}
          {work.work_date_start && <span>สั่งเมื่อ {formatThaiDate(work.work_date_start)}</span>}
        </p>
      </div>
      <Button
        variant={sent ? 'quiet' : 'primary'}
        className="shrink-0 sm:self-center"
        onClick={onToggle}
        aria-label={`${sent ? 'ยกเลิกการส่ง' : 'บันทึกว่าส่งแล้ว'}: ${work.work_title}`}
      >
        {sent ? (
          'ยกเลิกการส่ง'
        ) : (
          <>
            <Icon name="check" /> บันทึกว่าส่งแล้ว
          </>
        )}
      </Button>
    </li>
  );
}
