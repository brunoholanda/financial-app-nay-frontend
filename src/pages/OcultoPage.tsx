import { useState } from 'react';
import { App, Button, Space, Typography } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import {
  sendBillsEmailDigest,
  sendInsurancesEmailDigest,
} from '../services/financeApi';
import { usePageMeta } from '../hooks/usePageMeta';

const Wrap = styled.div`
  max-width: 480px;
  margin: 0 auto;
  padding: 12px 0 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Card = styled.div`
  padding: 28px 24px;
  border-radius: 12px;
  border: 1px solid ${(p) => p.theme.colors.border};
  background: ${(p) => p.theme.colors.card};

  @media (max-width: 575px) {
    padding: 20px 16px;
  }
`;

export function OcultoPage() {
  const { message } = App.useApp();
  const [loadingBills, setLoadingBills] = useState(false);
  const [loadingInsurances, setLoadingInsurances] = useState(false);

  usePageMeta({
    title: 'App Financeiro',
    description: '',
    noIndex: true,
  });

  async function handleSendBills() {
    setLoadingBills(true);
    try {
      const result = await sendBillsEmailDigest();
      if (result.sent) {
        const who =
          result.recipients.length > 0
            ? result.recipients.join(', ')
            : 'destinatários';
        message.success(
          `Contas: e-mail enviado (${result.overdueCount} vencidas, ${result.dueTodayCount} vencem hoje) → ${who}`,
        );
      } else if (result.reason === 'no_bills') {
        message.info('Nenhuma conta vencida ou que vence hoje para notificar.');
      } else if (result.reason === 'smtp_not_configured') {
        message.error('SMTP não configurado no servidor.');
      } else if (result.reason === 'no_master_recipients') {
        message.warning('Nenhum MASTER ativo vinculado aos espaços.');
      } else if (result.reason === 'all_sends_failed') {
        const err = result.sends.find((s) => s.error)?.error;
        message.error(err || 'Falha ao enviar o e-mail de contas.');
      } else {
        message.warning(
          result.reason
            ? `Envio de contas não concluído (${result.reason}).`
            : 'Envio de contas não concluído.',
        );
      }
    } catch (e: unknown) {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? String(
              (e as { response?: { data?: { message?: string } } }).response
                ?.data?.message ?? 'Erro ao enviar',
            )
          : 'Erro ao enviar';
      message.error(msg);
    } finally {
      setLoadingBills(false);
    }
  }

  async function handleSendInsurances() {
    setLoadingInsurances(true);
    try {
      const result = await sendInsurancesEmailDigest();
      if (result.sent) {
        const who =
          result.recipients.length > 0
            ? result.recipients.join(', ')
            : 'destinatários';
        message.success(
          `Seguros: e-mail enviado (${result.expiredCount} vencidos, ${result.soonCount} a vencer) → ${who}`,
        );
      } else if (result.reason === 'no_insurances') {
        message.info(
          'Nenhum seguro vencido ou na janela de alerta para notificar.',
        );
      } else if (result.reason === 'smtp_not_configured') {
        message.error('SMTP não configurado no servidor.');
      } else if (result.reason === 'no_master_recipients') {
        message.warning('Nenhum MASTER ativo vinculado aos espaços.');
      } else if (result.reason === 'all_sends_failed') {
        const err = result.sends.find((s) => s.error)?.error;
        message.error(err || 'Falha ao enviar o e-mail de seguros.');
      } else {
        message.warning(
          result.reason
            ? `Envio de seguros não concluído (${result.reason}).`
            : 'Envio de seguros não concluído.',
        );
      }
    } catch (e: unknown) {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? String(
              (e as { response?: { data?: { message?: string } } }).response
                ?.data?.message ?? 'Erro ao enviar',
            )
          : 'Erro ao enviar';
      message.error(msg);
    } finally {
      setLoadingInsurances(false);
    }
  }

  return (
    <Wrap>
      <Card>
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          Disparo de e-mail — contas
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
          Envia agora o mesmo digest do cron das 8h: contas{' '}
          <strong>vencidas</strong> e que <strong>vencem hoje</strong>, para o
          MASTER de cada espaço.
        </Typography.Paragraph>
        <Button
          type="primary"
          size="large"
          icon={<MailOutlined />}
          loading={loadingBills}
          onClick={() => void handleSendBills()}
          block
        >
          Enviar e-mails de contas
        </Button>
      </Card>

      <Card>
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          Disparo de e-mail — seguros
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
          Envia agora o digest diário das 8h: seguros com vigência{' '}
          <strong>vencida</strong> e os que estão na{' '}
          <strong>janela de alerta</strong>, para o MASTER de cada espaço.
        </Typography.Paragraph>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button
            type="primary"
            size="large"
            icon={<MailOutlined />}
            loading={loadingInsurances}
            onClick={() => void handleSendInsurances()}
            block
          >
            Enviar e-mails de seguros
          </Button>
        </Space>
      </Card>
    </Wrap>
  );
}
