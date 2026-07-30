import { Button, Empty } from 'antd';
import type { ReactNode } from 'react';

type AppEmptyProps = {
  description?: ReactNode;
  /** Texto do botão de ação (ex.: "Nova conta"). */
  actionLabel?: string;
  onAction?: () => void;
  /** Quando há filtros ativos sem resultado. */
  filtered?: boolean;
  onClearFilters?: () => void;
};

/**
 * Estado vazio padronizado com CTA opcional.
 */
export function AppEmpty({
  description,
  actionLabel,
  onAction,
  filtered,
  onClearFilters,
}: AppEmptyProps) {
  const desc =
    description ??
    (filtered
      ? 'Nenhum resultado para os filtros atuais.'
      : 'Nada por aqui ainda.');

  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={desc}
      style={{ padding: '28px 12px' }}
    >
      {filtered && onClearFilters ? (
        <Button onClick={onClearFilters}>Limpar filtros</Button>
      ) : null}
      {!filtered && actionLabel && onAction ? (
        <Button type="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Empty>
  );
}
