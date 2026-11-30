import { SelectField, TextField } from '@/components/ui/Field';
import { DAYS, DAY_TH } from '@/types/models';

export interface Schedule {
  day: string;
  startTime: string;
  endTime: string;
}

export const DEFAULT_SCHEDULE: Schedule = { day: 'Mon', startTime: '09:00', endTime: '10:30' };

interface ScheduleFieldsProps {
  value: Schedule;
  onChange: (value: Schedule) => void;
}

export default function ScheduleFields({ value, onChange }: ScheduleFieldsProps) {
  return (
    <>
      <SelectField
        label="วัน"
        className="col-span-2 sm:col-span-1"
        value={value.day}
        onChange={(e) => onChange({ ...value, day: e.target.value })}
      >
        {DAYS.map((day) => (
          <option key={day} value={day}>
            {DAY_TH[day]}
          </option>
        ))}
      </SelectField>
      <TextField
        label="เวลาเริ่ม"
        type="time"
        required
        value={value.startTime}
        onChange={(e) => onChange({ ...value, startTime: e.target.value })}
      />
      <TextField
        label="เวลาออก"
        type="time"
        required
        value={value.endTime}
        onChange={(e) => onChange({ ...value, endTime: e.target.value })}
      />
    </>
  );
}
