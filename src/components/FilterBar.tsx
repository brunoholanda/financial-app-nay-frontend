import type { ReactNode } from 'react';
import styled from 'styled-components';

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;

  /* No mobile cada filtro ocupa a linha inteira, sem largura fixa. */
  @media (max-width: 767px) {
    flex-direction: column;
    align-items: stretch;

    > * {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
    }

    .ant-select,
    .ant-picker,
    .ant-input,
    .ant-input-affix-wrapper,
    .ant-input-number,
    .ant-btn {
      width: 100% !important;
      min-width: 0 !important;
    }
  }
`;

/**
 * Barra de filtros: lado a lado no desktop, empilhada em largura total no mobile.
 */
export function FilterBar({ children }: { children: ReactNode }) {
  return <Bar>{children}</Bar>;
}
