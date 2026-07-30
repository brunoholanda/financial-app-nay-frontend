import { useState } from 'react';
import { App, Button, Typography } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { sendBillsEmailDigest } from '../services/financeApi';
import { usePageMeta } from '../hooks/usePageMeta';

const Wrap = styled.div`
  max-width: 480px;
  margin: 0 auto;
  padding: 12px 0 24px;
`;

const Card = styled.div`
  padding: 28px 24px;
  border-radius: 12px;
  border: 1px solid ${(p) => p.theme.colors.border};
  background: ${(p) => p.theme.colors.card};
`;

export function OcultoPage() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  usePageMeta({
    title: 'App Financeiro',
    description: '',
    noIndex: true,
  });

  async function handleSend() {
    setLoading(true);
    try {
      const result = await sendBillsEmailDigest();
      if (result.sent) {
        const who =
          result.recipients.length > 0
            ? result.recipients.join(', ')
            : 'destinatários';
        message.success(
          `E-mail enviado (${result.overdueCount} vencidas, ${result.dueTodayCount} vencem hoje) → ${who}`,
        );
      } else if (result.reason === 'no_bills') {
        message.info('Nenhuma conta vencida ou que vence hoje para notificar.');
      } else if (result.reason === 'smtp_not_configured') {
        message.error('SMTP não configurado no servidor.');
      } else if (result.reason === 'no_master_recipients') {
        message.warning('Nenhum MASTER ativo vinculado aos espaços.');
      } else if (result.reason === 'all_sends_failed') {
        const err = result.sends.find((s) => s.error)?.error;
        message.error(err || 'Falha ao enviar o e-mail.');
      } else {
        message.warning(
          result.reason
            ? `Envio não concluído (${result.reason}).`
            : 'Envio não concluído.',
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
      setLoading(false);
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
          loading={loading}
          onClick={() => void handleSend()}
          block
        >
          Enviar e-mails agora
        </Button>
      </Card>
    </Wrap>
  );
}
