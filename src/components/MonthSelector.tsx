import { DatePicker, Space } from 'antd';
import dayjs from 'dayjs';
import { usePeriodStore } from '../store/periodStore';

export function MonthSelector() {
  const yearMonth = usePeriodStore((s) => s.yearMonth);
  const setYearMonth = usePeriodStore((s) => s.setYearMonth);
  const d = dayjs(`${yearMonth}-01`);

  return (
    <Space align="center" wrap>
      <span>Mês da competência</span>
      <DatePicker
        picker="month"
        format="MM/YYYY"
        value={d}
        onChange={(v) => {
          if (v) setYearMonth(v.format('YYYY-MM'));
        }}
        allowClear={false}
      />
    </Space>
  );
}
