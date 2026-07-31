import { App, Button, Card, Form, Input, Tag, Tooltip, Typography } from 'antd';
import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import { fetchBillingPlan, signup } from '../services/financeApi';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { AppFooter } from '../components/AppFooter';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatCents } from '../utils/currency';
import type { BillingPlan } from '../types';

const Wrapper = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 24px;
  padding-bottom: 0;
  background: ${(p) =>
    p.theme.mode === 'dark'
      ? `linear-gradient(155deg, #0b0c0f 0%, #141820 42%, #1a1814 100%)`
      : `linear-gradient(155deg, #0f274d 0%, #1a936f55 45%, #f6f8fb 100%)`};
  position: relative;

  @media (max-width: 575px) {
    padding: 16px;
    padding-bottom: 0;
  }
`;

const ThemeToggle = styled.div`
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 2;
`;

const SignupMain = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 0 24px;

  @media (max-width: 575px) {
    padding: 40px 0 16px;
  }
`;

const SignupCard = styled(Card)`
  && {
    width: min(460px, 100%);
    border-radius: 16px;
    border-color: ${(p) => p.theme.colors.border};
    background: ${(p) => p.theme.colors.card};
  }
`;

const PlanNote = styled.div`
  border: 1px solid ${(p) => p.theme.colors.border};
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 16px;
  background: ${(p) => (p.theme.mode === 'dark' ? '#141820' : '#f8fafc')};
`;

const DEFAULT_PLAN: BillingPlan = {
  trialDays: 15,
  currency: 'BRL',
  priceCents: 4900,
  premiumExtraCents: 2900,
  premiumPriceCents: 7800,
  standardDocumentLimit: 10,
};

type FormValues = {
  name: string;
  email: string;
  password: string;
  workspaceName: string;
};

export function SignupPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const mode = useThemeStore((s) => s.mode);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<BillingPlan>(DEFAULT_PLAN);
  // A home manda o e-mail digitado por lá para o visitante não redigitar.
  const [params] = useSearchParams();
  const emailFromHome = params.get('email')?.trim() ?? '';

  usePageMeta({
    title: 'Criar conta | Financeiro',
    description:
      'Teste o painel Financeiro grátis por 15 dias. Depois, licença de uso por R$ 49 ao mês, com cancelamento quando quiser.',
    path: '/signup',
  });

  useEffect(() => {
    fetchBillingPlan()
      .then(setPlan)
      .catch(() => setPlan(DEFAULT_PLAN));
  }, []);

  const price = formatCents(plan.priceCents, plan.currency);
  const premiumPrice = formatCents(plan.premiumPriceCents, plan.currency);

  const onFinish = async (vals: FormValues) => {
    setLoading(true);
    try {
      const data = await signup({
        name: vals.name.trim(),
        email: vals.email.trim(),
        password: vals.password,
        workspaceName: vals.workspaceName.trim(),
      });
      setSession(data.access_token, data.user);
      message.success(
        `Conta criada! Você tem ${plan.trialDays} dias de teste grátis.`,
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const body = axios.isAxiosError<{ message?: unknown }>(err)
        ? err.response?.data?.message
        : undefined;
      const text = Array.isArray(body)
        ? body.join('; ')
        : typeof body === 'string'
          ? body
          : 'Não foi possível criar a conta. Tente novamente.';
      message.error(text);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Wrapper>
      <ThemeToggle>
        <Tooltip title={mode === 'dark' ? 'Tema claro' : 'Tema escuro'}>
          <Button
            type="text"
            aria-label={
              mode === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'
            }
            icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
            onClick={() => toggleMode()}
            style={{ color: mode === 'dark' ? '#ebe6dc' : '#fff' }}
          />
        </Tooltip>
      </ThemeToggle>
      <SignupMain>
        <SignupCard>
          <Typography.Title
            level={2}
            style={{
              marginBottom: 4,
              color: mode === 'dark' ? '#c4a574' : '#0f274d',
              letterSpacing: '-0.02em',
            }}
          >
            <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
              Financeiro
            </Link>
          </Typography.Title>
          <Typography.Title
            level={4}
            style={{ marginTop: 0, marginBottom: 4, fontWeight: 500 }}
          >
            Criar conta{' '}
            <Tag color="green" style={{ marginInlineStart: 4 }}>
              {plan.trialDays} dias grátis
            </Tag>
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
            Comece a usar agora. Não pedimos cartão para testar.
          </Typography.Paragraph>

          <PlanNote>
            <Typography.Text strong>
              {plan.trialDays} dias de teste grátis
            </Typography.Text>
            <br />
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              Depois do período, a licença de uso custa {price} por mês, com até{' '}
              {plan.standardDocumentLimit} documentos e cancelamento quando
              quiser. Precisa de mais arquivos? O Premium libera documentos sem
              limite por {premiumPrice}/mês.
            </Typography.Text>
          </PlanNote>

          <Form
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            initialValues={{
              name: '',
              email: emailFromHome,
              password: '',
              workspaceName: '',
            }}
          >
            <Form.Item
              name="name"
              label="Seu nome"
              rules={[
                { required: true, message: 'Informe seu nome.' },
                { min: 3, message: 'Nome muito curto.' },
              ]}
            >
              <Input size="large" placeholder="Maria Souza" autoFocus />
            </Form.Item>
            <Form.Item
              name="email"
              label="E-mail"
              rules={[
                { required: true, message: 'Informe seu e-mail.' },
                { type: 'email', message: 'E-mail inválido.' },
              ]}
            >
              <Input
                size="large"
                placeholder="voce@empresa.com"
                autoComplete="email"
              />
            </Form.Item>
            <Form.Item
              name="password"
              label="Senha"
              extra="Mínimo de 8 caracteres, com letras e números."
              rules={[
                { required: true, message: 'Crie uma senha.' },
                { min: 8, message: 'Use pelo menos 8 caracteres.' },
                {
                  pattern: /(?=.*[A-Za-z])(?=.*\d)/,
                  message: 'Combine letras e números.',
                },
              ]}
            >
              <Input.Password size="large" autoComplete="new-password" />
            </Form.Item>
            <Form.Item
              name="workspaceName"
              label="Nome do seu negócio"
              extra="Será o seu primeiro espaço de gestão. Você pode criar outros depois."
              rules={[
                { required: true, message: 'Informe o nome do negócio.' },
                { min: 2, message: 'Nome muito curto.' },
              ]}
            >
              <Input size="large" placeholder="Padaria Central" />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={loading}
            >
              Começar teste grátis
            </Button>
          </Form>

          <Typography.Paragraph
            type="secondary"
            style={{ marginTop: 16, marginBottom: 0, textAlign: 'center' }}
          >
            Já tem conta? <Link to="/login">Entrar</Link>
          </Typography.Paragraph>
        </SignupCard>
      </SignupMain>
      <AppFooter variant="onHero" />
    </Wrapper>
  );
}
