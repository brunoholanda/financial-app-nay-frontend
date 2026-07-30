import styled from 'styled-components';
import { Typography } from 'antd';

const LABEL = 'N&B Busines - Software 2026 V1©';

const Bar = styled.footer<{ $onHero?: boolean }>`
  flex-shrink: 0;
  text-align: center;
  padding: 12px 16px;
  border-top: 1px solid
    ${(p) =>
      p.$onHero
        ? 'rgba(255, 255, 255, 0.2)'
        : p.theme.colors.border};
  background: ${(p) =>
    p.$onHero ? 'transparent' : p.theme.colors.card};
`;

export type AppFooterProps = {
  /** Fundo degradê escuro (ex.: login) */
  variant?: 'default' | 'onHero';
};

export function AppFooter({ variant = 'default' }: AppFooterProps) {
  const onHero = variant === 'onHero';
  return (
    <Bar $onHero={onHero}>
      <Typography.Text
        type={onHero ? undefined : 'secondary'}
        style={{
          fontSize: 12,
          ...(onHero
            ? { color: 'rgba(255, 255, 255, 0.82)' }
            : undefined),
        }}
      >
        {LABEL}
      </Typography.Text>
    </Bar>
  );
}
