import { DatePicker, Button, Space, Typography } from 'antd';
import {
  LeftOutlined,
  RightOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { usePeriodStore } from '../store/periodStore';

type MonthSelectorProps = {
  /** Exibe o rótulo "Mês da competência". */
  showLabel?: boolean;
  size?: 'middle' | 'small' | 'large';
};

export function MonthSelector({
  showLabel = true,
  size = 'middle',
}: MonthSelectorProps) {
  const yearMonth = usePeriodStore((s) => s.yearMonth);
  const setYearMonth = usePeriodStore((s) => s.setYearMonth);
  const d = dayjs(`${yearMonth}-01`);
  const isCurrent = yearMonth === dayjs().format('YYYY-MM');

  const shift = (delta: number) => {
    setYearMonth(d.add(delta, 'month').format('YYYY-MM'));
  };

  return (
    <Space align="center" wrap size="small">
      {showLabel ? (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          <CalendarOutlined style={{ marginRight: 6 }} />
          Competência
        </Typography.Text>
      ) : null}
      <Button
        size={size}
        type="text"
        icon={<LeftOutlined />}
        aria-label="Mês anterior"
        onClick={() => shift(-1)}
      />
      <DatePicker
        picker="month"
        format="MMM/YYYY"
        value={d}
        size={size}
        onChange={(v) => {
          if (v) setYearMonth(v.format('YYYY-MM'));
        }}
        allowClear={false}
        style={{ width: 128 }}
      />
      <Button
        size={size}
        type="text"
        icon={<RightOutlined />}
        aria-label="Próximo mês"
        onClick={() => shift(1)}
      />
      {!isCurrent ? (
        <Button size={size} type="link" onClick={() => setYearMonth(dayjs().format('YYYY-MM'))}>
          Este mês
        </Button>
      ) : null}
    </Space>
  );
}
