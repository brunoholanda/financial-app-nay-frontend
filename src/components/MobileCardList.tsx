import { Pagination, Spin } from 'antd';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

type MobileCardListProps<T> = {
  items: T[];
  loading?: boolean;
  pageSize?: number;
  empty: ReactNode;
  rowKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  highlightedKey?: string | null;
};

export function MobileCardList<T>({
  items,
  loading = false,
  pageSize = 20,
  empty,
  rowKey,
  renderItem,
  highlightedKey,
}: MobileCardListProps<T>) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [items, pageSize]);

  // Ao vir de um lembrete, abre a página que contém o card destacado.
  useEffect(() => {
    if (!highlightedKey) return;
    const idx = items.findIndex((item) => rowKey(item) === highlightedKey);
    if (idx < 0) return;
    setPage(Math.floor(idx / pageSize) + 1);
    // rowKey é estável o bastante (id); evita reset se o pai passar arrow nova.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage a highlight/lista
  }, [highlightedKey, items, pageSize]);

  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safePage = Math.min(page, pageCount);

  const slice = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  useEffect(() => {
    if (!highlightedKey) return;
    const t = window.setTimeout(() => {
      document
        .querySelector(`[data-row-key="${highlightedKey}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 160);
    return () => window.clearTimeout(t);
  }, [highlightedKey, safePage, slice]);

  if (!loading && total === 0) {
    return <>{empty}</>;
  }

  return (
    <Spin spinning={loading}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          minWidth: 0,
        }}
      >
        {slice.map((item) => {
          const key = rowKey(item);
          const highlighted = highlightedKey != null && key === highlightedKey;
          return (
            <div
              key={key}
              data-row-key={key}
              style={
                highlighted
                  ? {
                      borderRadius: 8,
                      outline: '2px solid var(--ant-color-primary, #1677ff)',
                      outlineOffset: 1,
                    }
                  : undefined
              }
            >
              {renderItem(item)}
            </div>
          );
        })}
      </div>
      {total > pageSize ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginTop: 16,
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <Pagination
            size="small"
            current={safePage}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            showSizeChanger={false}
            showTotal={(t) => `${t} item(s)`}
          />
        </div>
      ) : null}
    </Spin>
  );
}
