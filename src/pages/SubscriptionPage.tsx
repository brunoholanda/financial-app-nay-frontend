import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  CheckCircleOutlined,
  CreditCardOutlined,
  CrownOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';
import { PageHeader } from '../components/PageHeader';
import {
  changeBillingPlan,
  createBillingPortalSession,
  createCheckoutSession,
  fetchAuthMe,
  fetchBillingStatus,
  syncBillingStatus,
} from '../services/financeApi';
import { useAuthStore } from '../store/authStore';
import { useBillingStore } from '../store/billingStore';
import { useIsMobile } from '../hooks/useIsMobile';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatCents } from '../utils/currency';
import { detachPromise } from '../utils/detachPromise';
import type { BillingStatus, PlanTier, SubscriptionStatus } from '../types';

const Price = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 4px 0 12px;
`;

const PriceValue = styled.span`
  font-size: 34px;
  font-weight: 700;
  line-height: 1.1;
  color: ${(p) => p.theme.colors.text};
`;

const PlanCard = styled(Card)<{ $current?: boolean }>`
  height: 100%;
  border-color: ${(p) => (p.$current ? p.theme.colors.accent : undefined)};
  border-width: ${(p) => (p.$current ? '2px' : undefined)};
`;

/** Recursos comuns aos dois planos. */
const SHARED_BENEFITS = [
  'Lançamentos, contas a pagar e conciliação de extratos',
  'Investimentos, seguros e relatórios',
  'Espaços ilimitados para filiais ou clientes',
  'Alertas por e-mail de contas e seguros',
  'Cancele quando quiser, sem multa',
];

const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  TRIALING: 'Teste grátis',
  ACTIVE: 'Licença ativa',
  PAST_DUE: 'Pagamento pendente',
  CANCELED: 'Assinatura cancelada',
  EXPIRED: 'Teste encerrado',
};

const STATUS_COLOR: Record<SubscriptionStatus, string> = {
  TRIALING: 'blue',
  ACTIVE: 'green',
  PAST_DUE: 'orange',
  CANCELED: 'orange',
  EXPIRED: 'red',
};

const PLAN_LABEL: Record<PlanTier, string> = {
  STANDARD: 'Padrão',
  PREMIUM: 'Premium',
};

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function SubscriptionPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const setUser = useAuthStore((s) => s.setUser);
  const setBlocked = useBillingStore((s) => s.setBlocked);
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<PlanTier | 'portal' | null>(null);
  const [awaitingRelease, setAwaitingRelease] = useState(false);

  usePageMeta({
    title: 'Assinatura | Financeiro',
    description: 'Licença de uso do painel Financeiro.',
    path: '/assinatura',
    noIndex: true,
  });

  /** Atualiza o status e destrava o app quando a licença volta a valer. */
  const refresh = useCallback(
    async (fromStripe = false) => {
      try {
        const data = fromStripe
          ? await syncBillingStatus()
          : await fetchBillingStatus();
        setStatus(data);
        if (data.hasAccess) {
          setBlocked(false);
        }
        const me = await fetchAuthMe();
        setUser(me);
        return data;
      } catch {
        // Erros de rede já aparecem no aviso global.
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setBlocked, setUser],
  );

  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  /**
   * Na volta do checkout o pagamento pode levar alguns segundos para ser
   * confirmado, então reconsultamos até liberar — sem o usuário clicar em nada.
   */
  const waitForRelease = useCallback(async () => {
    setAwaitingRelease(true);
    for (let attempt = 0; attempt < 6 && mounted.current; attempt += 1) {
      const data = await refresh(true);
      if (data?.hasAccess) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    if (mounted.current) {
      setAwaitingRelease(false);
    }
  }, [refresh]);

  // Roda uma vez: limpar o ?status da URL não deve disparar outra consulta.
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const checkout = params.get('status');
    if (checkout === 'sucesso') {
      message.success('Pagamento recebido! Estamos liberando seu acesso.');
    } else if (checkout === 'cancelado') {
      message.info('Checkout cancelado. Sua licença segue como estava.');
    }
    if (checkout) {
      setParams({}, { replace: true });
    }
    detachPromise(checkout === 'sucesso' ? waitForRelease() : refresh(false));
  }, [message, params, refresh, setParams, waitForRelease]);

  const onSubscribe = async (tier: PlanTier) => {
    setActing(tier);
    try {
      const { url } = await createCheckoutSession(tier);
      window.location.assign(url);
    } catch {
      setActing(null);
    }
  };

  /** Troca de plano com assinatura em andamento (ou checkout, se não houver). */
  const onChangePlan = async (tier: PlanTier) => {
    setActing(tier);
    try {
      const result = await changeBillingPlan(tier);
      if (result.mode === 'checkout' && result.url) {
        window.location.assign(result.url);
        return;
      }
      setStatus(result.status);
      message.success(
        tier === 'PREMIUM'
          ? 'Plano Premium ativado. Documentos liberados sem limite.'
          : 'Plano padrão restabelecido. O crédito entra na próxima fatura.',
      );
      await refresh(false);
    } catch {
      /* aviso global */
    } finally {
      setActing(null);
    }
  };

  const onManage = async () => {
    setActing('portal');
    try {
      const { url } = await createBillingPortalSession();
      window.location.assign(url);
    } catch {
      setActing(null);
    }
  };

  const currency = status?.currency ?? 'BRL';
  const standardLabel = formatCents(status?.priceCents ?? 4900, currency);
  const premiumLabel = formatCents(status?.premiumPriceCents ?? 7800, currency);
  const extraLabel = formatCents(status?.premiumExtraCents ?? 2900, currency);
  const documentLimit = status?.standardDocumentLimit ?? 10;
  const daysLeft = status?.daysLeft ?? null;
  const currentTier = status?.planTier ?? 'STANDARD';
  /** Já existe (ou existiu) assinatura paga — o teste grátis não conta. */
  const subscribed =
    status?.status === 'ACTIVE' ||
    status?.status === 'PAST_DUE' ||
    status?.status === 'CANCELED';
  const documents = status?.documents ?? null;

  const notice = (() => {
    if (!status) return null;
    if (status.licenseExempt) {
      return {
        type: 'success' as const,
        text: 'Esta conta usa o sistema sem licença paga e sem limite de documentos.',
      };
    }
    if (status.managedByOwner) {
      const owner = status.ownerName ?? 'o administrador do seu espaço';
      return status.hasAccess
        ? {
            type: 'info' as const,
            text: `A licença deste espaço é mantida por ${owner}.`,
          }
        : {
            type: 'error' as const,
            text: `O acesso está bloqueado porque a licença de ${owner} está pendente. Fale com ${status.ownerEmail ?? owner}.`,
          };
    }
    if (!status.hasAccess) {
      return {
        type: 'error' as const,
        text: `Seu acesso está bloqueado. Assine a licença por ${standardLabel}/mês para voltar a usar o painel.`,
      };
    }
    if (status.inTrial) {
      return {
        type:
          daysLeft !== null && daysLeft <= 3
            ? ('warning' as const)
            : ('info' as const),
        text: `Teste grátis em andamento: ${daysLeft ?? 0} dia(s) restante(s). Depois disso, a licença custa ${standardLabel}/mês.`,
      };
    }
    if (status.status === 'CANCELED') {
      return {
        type: 'warning' as const,
        text: `Assinatura cancelada. Você mantém o acesso até ${formatDate(status.currentPeriodEnd)}.`,
      };
    }
    if (status.status === 'PAST_DUE') {
      return {
        type: 'warning' as const,
        text: 'A última cobrança não foi confirmada. Atualize a forma de pagamento para não perder o acesso.',
      };
    }
    return {
      type: 'success' as const,
      text: `Licença ativa. Próxima renovação em ${formatDate(status.currentPeriodEnd)}.`,
    };
  })();

  const documentsLabel = (() => {
    if (!documents) return '—';
    if (documents.limit === null) {
      return `${documents.used} enviado(s) · sem limite`;
    }
    return `${documents.used} de ${documents.limit}`;
  })();

  const benefits = (tier: PlanTier) => [
    tier === 'PREMIUM'
      ? 'Documentos sem limite'
      : `Até ${documentLimit} documentos`,
    ...SHARED_BENEFITS,
  ];

  const planCard = (tier: PlanTier) => {
    const isCurrent = currentTier === tier;
    const price = tier === 'PREMIUM' ? premiumLabel : standardLabel;
    return (
      <PlanCard
        $current={isCurrent}
        loading={loading}
        title={
          <Space>
            {tier === 'PREMIUM' ? <CrownOutlined /> : null}
            <span>Plano {PLAN_LABEL[tier]}</span>
          </Space>
        }
        extra={
          isCurrent ? (
            <Tag color="blue">{subscribed ? 'Plano atual' : 'Em uso'}</Tag>
          ) : null
        }
      >
        <Price>
          <PriceValue>{price}</PriceValue>
          <Typography.Text type="secondary">por mês</Typography.Text>
        </Price>
        {tier === 'PREMIUM' ? (
          <Typography.Paragraph type="secondary" style={{ marginTop: -8 }}>
            {standardLabel} do plano padrão + {extraLabel} de documentos sem
            limite.
          </Typography.Paragraph>
        ) : null}

        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          {benefits(tier).map((item) => (
            <Typography.Text key={item}>
              <CheckCircleOutlined
                style={{ color: '#1a936f', marginRight: 8 }}
              />
              {item}
            </Typography.Text>
          ))}
        </Space>

        {status?.canSubscribe ? (
          <div style={{ marginTop: 20 }}>
            {!subscribed ? (
              <Button
                type={tier === 'PREMIUM' ? 'default' : 'primary'}
                size="large"
                block
                icon={
                  tier === 'PREMIUM' ? (
                    <CrownOutlined />
                  ) : (
                    <CreditCardOutlined />
                  )
                }
                loading={acting === tier}
                onClick={() => detachPromise(onSubscribe(tier))}
              >
                {tier === 'PREMIUM'
                  ? 'Assinar Premium'
                  : 'Assinar plano padrão'}
              </Button>
            ) : isCurrent ? (
              <Button size="large" block disabled>
                Plano em vigor
              </Button>
            ) : (
              <Button
                type={tier === 'PREMIUM' ? 'primary' : 'default'}
                size="large"
                block
                icon={tier === 'PREMIUM' ? <CrownOutlined /> : undefined}
                loading={acting === tier}
                onClick={() => detachPromise(onChangePlan(tier))}
              >
                {tier === 'PREMIUM'
                  ? `Fazer upgrade (+${extraLabel}/mês)`
                  : 'Voltar ao plano padrão'}
              </Button>
            )}
          </div>
        ) : null}

        {tier === 'STANDARD' &&
        subscribed &&
        !isCurrent &&
        documents &&
        documents.used > documentLimit ? (
          <Typography.Paragraph
            type="secondary"
            style={{ fontSize: 12, marginTop: 10, marginBottom: 0 }}
          >
            A conta tem {documents.used} documentos: exclua{' '}
            {documents.used - documentLimit} para caber no plano padrão.
          </Typography.Paragraph>
        ) : null}
      </PlanCard>
    );
  };

  return (
    <div>
      <PageHeader
        title="Assinatura"
        description="Licença de uso do painel Financeiro."
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={() => detachPromise(refresh(true))}
            loading={loading || awaitingRelease}
          >
            Atualizar situação
          </Button>
        }
      />

      {awaitingRelease ? (
        <Alert
          type="info"
          showIcon
          message="Confirmando o pagamento com o Stripe. O acesso é liberado automaticamente em alguns segundos."
          style={{ marginBottom: 16 }}
        />
      ) : null}

      {notice ? (
        <Alert
          type={notice.type}
          showIcon
          message={notice.text}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      {documents?.limitReached && !status?.licenseExempt ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={`Você já usou os ${documents.limit} documentos do plano padrão.`}
          description="Suba para o Premium para enviar documentos sem limite."
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} lg={8}>
          {planCard('STANDARD')}
        </Col>
        <Col xs={24} md={12} lg={8}>
          {planCard('PREMIUM')}
        </Col>

        <Col xs={24} lg={8}>
          <Card loading={loading} title="Situação da conta">
            <Descriptions
              column={1}
              size="small"
              layout={isMobile ? 'vertical' : 'horizontal'}
              items={[
                {
                  key: 'status',
                  label: 'Situação',
                  children: status ? (
                    <Tag color={STATUS_COLOR[status.status]}>
                      {STATUS_LABEL[status.status]}
                    </Tag>
                  ) : (
                    '—'
                  ),
                },
                {
                  key: 'plan',
                  label: 'Plano',
                  children: (
                    <Tag color={currentTier === 'PREMIUM' ? 'gold' : 'default'}>
                      {PLAN_LABEL[currentTier]}
                    </Tag>
                  ),
                },
                {
                  key: 'documents',
                  label: 'Documentos',
                  children: documentsLabel,
                },
                {
                  key: 'access',
                  label: 'Acesso ao painel',
                  children: status?.hasAccess ? 'Liberado' : 'Bloqueado',
                },
                {
                  key: 'trial',
                  label: 'Fim do teste',
                  children: formatDate(status?.trialEndsAt ?? null),
                },
                {
                  key: 'period',
                  label:
                    status?.status === 'CANCELED'
                      ? 'Acesso até'
                      : 'Próxima renovação',
                  children: formatDate(status?.currentPeriodEnd ?? null),
                },
                {
                  key: 'days',
                  label: 'Dias restantes',
                  children:
                    status?.licenseExempt || daysLeft === null
                      ? 'Ilimitado'
                      : `${daysLeft} dia(s)`,
                },
              ]}
            />

            <Space
              direction="vertical"
              size={8}
              style={{ width: '100%', marginTop: 12 }}
            >
              {status?.canManage ? (
                <Button
                  block
                  loading={acting === 'portal'}
                  onClick={() => detachPromise(onManage())}
                >
                  Gerenciar assinatura
                </Button>
              ) : null}
              {status?.hasAccess ? (
                <Button
                  type="link"
                  style={{ paddingInline: 0 }}
                  onClick={() => navigate('/dashboard')}
                >
                  Ir para o painel
                </Button>
              ) : null}
            </Space>

            {status && !status.paymentConfigured && !status.managedByOwner ? (
              <Alert
                type="warning"
                showIcon
                style={{ marginTop: 16 }}
                message="Pagamento online indisponível"
                description="O servidor ainda não tem as credenciais do Stripe configuradas (STRIPE_SECRET_KEY)."
              />
            ) : null}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
