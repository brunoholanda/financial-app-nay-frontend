import { Grid } from 'antd';

const { useBreakpoint } = Grid;

/**
 * Telas até o breakpoint `md` (< 768px) usam layout em cards e controles
 * empilhados em largura total.
 */
export function useIsMobile(): boolean {
  const screens = useBreakpoint();
  return !screens.md;
}

/** Telas estreitas (< 576px), onde até dois controles lado a lado ficam apertados. */
export function useIsNarrow(): boolean {
  const screens = useBreakpoint();
  return !screens.sm;
}
