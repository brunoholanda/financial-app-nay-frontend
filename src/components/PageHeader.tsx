import { Space, Typography } from 'antd';
import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  /** Conteúdo secundário abaixo do título (ex.: seletor de mês). */
  below?: ReactNode;
};

/**
 * Cabeçalho padrão das páginas: título + descrição à esquerda, ações à direita.
 */
export function PageHeader({ title, description, extra, below }: PageHeaderProps) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 220px' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {title}
          </Typography.Title>
          {description ? (
            <Typography.Paragraph
              type="secondary"
              style={{ margin: '4px 0 0', maxWidth: 640 }}
            >
              {description}
            </Typography.Paragraph>
          ) : null}
        </div>
        {extra ? (
          <Space wrap style={{ flexShrink: 0 }}>
            {extra}
          </Space>
        ) : null}
      </div>
      {below ? <div style={{ marginTop: 12 }}>{below}</div> : null}
    </div>
  );
}
