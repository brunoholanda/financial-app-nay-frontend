import { Button, Card, Form, Input, Typography, App } from 'antd';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { login } from '../services/financeApi';
import { useAuthStore } from '../store/authStore';
import { useEffect, useState } from 'react';
import { AppFooter } from '../components/AppFooter';
import { usePageMeta } from '../hooks/usePageMeta';

const Wrapper = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 24px;
  padding-bottom: 0;
  background: linear-gradient(
    155deg,
    #0f274d 0%,
    #1a936f55 45%,
    #f6f8fb 100%
  );
`;

const LoginMain = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-bottom: 24px;
`;

export function LoginPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const loc = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);
  const locState = loc.state as
    | { from?: string; sessionExpired?: boolean }
    | undefined;

  usePageMeta({
    title: 'Entrar | Financeiro',
    description:
      'Acesse o painel Financeiro para gerir lançamentos, contas a pagar, investimentos e documentos.',
    path: '/login',
    noIndex: true,
  });

  useEffect(() => {
    if (locState?.sessionExpired) {
      message.warning('Sessão expirada. Faça login novamente.');
      navigate(loc.pathname, { replace: true, state: { from: locState.from } });
    }
  }, [loc.pathname, locState?.from, locState?.sessionExpired, message, navigate]);

  const onFinish = async (vals: { email: string; password: string }) => {
    setLoading(true);
    try {
      const data = await login(vals.email.trim(), vals.password);
      setSession(data.access_token, data.user);
      const from = locState?.from;
      const safeFrom =
        from && from !== '/login' && from !== '/' ? from : '/dashboard';
      navigate(safeFrom, { replace: true });
    } catch {
      message.error('Falha no login — verifique email e senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Wrapper>
      <LoginMain>
        <Card
          style={{
            width: 'min(420px, 100%)',
            borderRadius: 16,
            boxShadow: '0 24px 80px rgba(15, 39, 77, 0.15)',
          }}
        >
          <Typography.Title
            level={2}
            style={{ marginBottom: 4, color: '#0f274d', letterSpacing: '-0.02em' }}
          >
            <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
              Financeiro
            </Link>
          </Typography.Title>
          <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 4, fontWeight: 500 }}>
            Acesso ao painel
          </Typography.Title>
          <Typography.Paragraph type="secondary">
            Gestão financeira multi-cliente — Master ou cliente somente leitura.
          </Typography.Paragraph>
          <Form layout="vertical" onFinish={onFinish} initialValues={{ email: '', password: '' }}>
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true },
                { type: 'email', message: 'Email inválido' },
              ]}
            >
              <Input
                size="large"
                placeholder="usuario@email.com"
                autoComplete="email"
                autoFocus
              />
            </Form.Item>
            <Form.Item
              name="password"
              label="Senha"
              rules={[{ required: true }]}
            >
              <Input.Password size="large" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={loading}>
              Entrar
            </Button>
          </Form>
          <Typography.Paragraph
            type="secondary"
            style={{ marginTop: 16, marginBottom: 0, textAlign: 'center' }}
          >
            <Link to="/">Voltar à página inicial</Link>
          </Typography.Paragraph>
        </Card>
      </LoginMain>
      <AppFooter variant="onHero" />
    </Wrapper>
  );
}
