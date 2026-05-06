import dayjs from 'dayjs';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PeriodState {
  yearMonth: string;
  setYearMonth: (ym: string) => void;
}

export const usePeriodStore = create<PeriodState>()(
  persist(
    (set) => ({
      yearMonth: dayjs().format('YYYY-MM'),
      setYearMonth: (ym: string) => set({ yearMonth: ym }),
    }),
    {
      name: 'finance-period',
    },
  ),
);
