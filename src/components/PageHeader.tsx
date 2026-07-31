import { Space, Typography } from 'antd';
import type { ReactNode } from 'react';
import styled from 'styled-components';

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  /** Conteúdo secundário abaixo do título (ex.: seletor de mês). */
  below?: ReactNode;
};

const Wrap = styled.div`
  margin-bottom: 20px;
  min-width: 0;
`;

const TopRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

const TitleBlock = styled.div`
  min-width: 0;
  flex: 1 1 220px;
`;

const Title = styled(Typography.Title)`
  && {
    margin: 0;
    overflow-wrap: anywhere;
  }

  @media (max-width: 575px) {
    && {
      font-size: 20px;
    }
  }
`;

const Description = styled(Typography.Paragraph)`
  && {
    margin: 4px 0 0;
    max-width: 640px;
  }

  @media (max-width: 575px) {
    && {
      font-size: 13px;
    }
  }
`;

/**
 * No mobile as ações ocupam a largura toda e se distribuem em grade: uma ação
 * sozinha fica em bloco, duas ou mais dividem a linha sem estourar a viewport.
 */
const Actions = styled(Space)`
  flex-shrink: 0;

  @media (max-width: 767px) {
    && {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
    }

    && .ant-space {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
    }

    && .ant-space-item {
      flex: 1 1 140px;
      min-width: 0;
    }

    && .ant-btn {
      width: 100%;
    }

    && .ant-dropdown-trigger {
      width: 100%;
    }
  }
`;

const Below = styled.div`
  margin-top: 12px;
  min-width: 0;
`;

/**
 * Cabeçalho padrão das páginas: título + descrição à esquerda, ações à direita.
 */
export function PageHeader({ title, description, extra, below }: PageHeaderProps) {
  return (
    <Wrap>
      <TopRow>
        <TitleBlock>
          <Title level={4}>{title}</Title>
          {description ? (
            <Description type="secondary">{description}</Description>
          ) : null}
        </TitleBlock>
        {extra ? <Actions wrap>{extra}</Actions> : null}
      </TopRow>
      {below ? <Below>{below}</Below> : null}
    </Wrap>
  );
}
