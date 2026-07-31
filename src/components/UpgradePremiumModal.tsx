import { App, Button, Modal, Space, Typography } from 'antd';
import { CheckCircleOutlined, CrownOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { changeBillingPlan } from '../services/financeApi';
import { useAuthStore } from '../store/authStore';
import { formatCents } from '../utils/currency';
import type { DocumentQuota } from '../types';

const Highlight = styled.div`
  border: 1px solid ${(p) => p.theme.colors.border};
  border-radius: 12px;
  padding: 14px 16px;
  margin: 4px 0 14px;
  background: ${(p) => p.theme.colors.surface};
`;

const PriceRow = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
`;

const PriceValue = styled.span`
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  color: ${(p) => p.theme.colors.text};
`;

const PREMIUM_BENEFITS = [
  'Documentos sem limite, em todos os espaços',
  'Mesmo painel, mesmas telas — só a cota muda',
  'Cobrança proporcional: você paga o adicional só pelos dias restantes',
  'Pode voltar ao plano padrão quando quiser',
];

type Props = {
  open: boolean;
  quota: DocumentQuota | null;
  onClose: () => void;
  /** Chamado quando o Premium já está valendo (sem passar pelo checkout). */
  onUpgraded?: () => void;
};

/**
 * Convite ao Premium quando a cota de documentos do plano padrão acaba. Com
 * assinatura ativa o upgrade é aplicado na hora; senão, leva ao checkout.
 */
export function UpgradePremiumModal({
  open,
  quota,
  onClose,
  onUpgraded,
}: Props) {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const isMaster = useAuthStore((s) => s.user?.role === 'MASTER');
  const [acting, setActing] = useState(false);

  const currency = quota?.currency ?? 'BRL';
  const extraLabel = formatCents(quota?.premiumExtraCents ?? 2900, currency);
  const totalLabel = formatCents(quota?.premiumPriceCents ?? 7800, currency);
  const limit = quota?.limit ?? quota?.standardLimit ?? 10;
  const managedByOwner = Boolean(quota?.managedByOwner) || !isMaster;

  const onUpgrade = async () => {
    setActing(true);
    try {
      const result = await changeBillingPlan('PREMIUM');
      if (result.mode === 'checkout' && result.url) {
        window.location.assign(result.url);
        return;
      }
      message.success(
        'Plano Premium ativado. Você já pode enviar documentos sem limite.',
      );
      onUpgraded?.();
      onClose();
    } catch {
      /* aviso global */
    } finally {
      setActing(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="Seu plano chegou ao limite de documentos"
      width={520}
      footer={
        managedByOwner
          ? [
              <Button key="ok" type="primary" onClick={onClose}>
                Entendi
              </Button>,
            ]
          : [
              <Button key="later" onClick={onClose}>
                Agora não
              </Button>,
              <Button
                key="upgrade"
                type="primary"
                icon={<CrownOutlined />}
                loading={acting}
                onClick={() => void onUpgrade()}
              >
                Fazer upgrade (+{extraLabel}/mês)
              </Button>,
            ]
      }
    >
      <Typography.Paragraph style={{ marginBottom: 12 }}>
        O plano padrão inclui até <strong>{limit} documentos</strong> e sua
        conta já usa <strong>{quota?.used ?? limit}</strong>. Para continuar
        enviando arquivos, mude para o <strong>Premium</strong>.
      </Typography.Paragraph>

      <Highlight>
        <PriceRow>
          <PriceValue>{totalLabel}</PriceValue>
          <Typography.Text type="secondary">
            por mês ({extraLabel} a mais que o plano atual)
          </Typography.Text>
        </PriceRow>
      </Highlight>

      <Space direction="vertical" size={6} style={{ width: '100%' }}>
        {PREMIUM_BENEFITS.map((item) => (
          <Typography.Text key={item}>
            <CheckCircleOutlined style={{ color: '#1a936f', marginRight: 8 }} />
            {item}
          </Typography.Text>
        ))}
      </Space>

      {managedByOwner ? (
        <Typography.Paragraph type="secondary" style={{ marginTop: 14 }}>
          Quem contrata o plano é o administrador do seu espaço. Fale com ele
          para liberar mais documentos.
        </Typography.Paragraph>
      ) : (
        <Button
          type="link"
          style={{ paddingInline: 0, marginTop: 8 }}
          onClick={() => {
            onClose();
            navigate('/assinatura');
          }}
        >
          Ver comparação dos planos
        </Button>
      )}
    </Modal>
  );
}
