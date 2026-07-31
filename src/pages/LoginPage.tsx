import {
  Button,
  Card,
  Form,
  Input,
  Typography,
  App,
  Tooltip,
  Space,
} from 'antd';
import {
  MoonOutlined,
  SafetyCertificateOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import axios from 'axios';
import {
  isTwoFactorChallenge,
  login,
  resendLoginCode,
  verifyLoginCode,
} from '../services/financeApi';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppFooter } from '../components/AppFooter';
import { usePageMeta } from '../hooks/usePageMeta';
import type { LoginSession, LoginTwoFactorChallenge } from '../types';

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

const LoginMain = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 0 24px;

  @media (max-width: 575px) {
    padding: 40px 0 16px;
  }
`;

const LoginCard = styled(Card)`
  && {
    width: min(420px, 100%);
    border-radius: 16px;
    border-color: ${(p) => p.theme.colors.border};
    background: ${(p) => p.theme.colors.card};
  }
`;

/** Os 6 campos do código dividem a largura disponível, sem estourar no mobile. */
const CodeField = styled.div`
  margin-bottom: 16px;

  .ant-otp {
    display: flex;
    width: 100%;
  }

  .ant-otp-input-wrapper {
    flex: 1 1 0;
    min-width: 0;
  }

  .ant-otp .ant-otp-input {
    width: 100%;
    min-width: 0;
    padding-inline: 4px;
  }
`;

const CODE_ERRORS_KEEPING_STEP = ['CODE_INVALID', 'RESEND_TOO_SOON'];

type ApiError = { message?: unknown; code?: unknown };

function readApiError(err: unknown, fallback: string) {
  if (axios.isAxiosError<ApiError>(err)) {
    const body = err.response?.data;
    const raw = body?.message;
    const text = Array.isArray(raw)
      ? raw.join('; ')
      : typeof raw === 'string'
        ? raw
        : undefined;
    return {
      text: text || fallback,
      code: typeof body?.code === 'string' ? body.code : undefined,
    };
  }
  return { text: fallback, code: undefined };
}

function formatCountdown(totalSec: number) {
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${mm}:${String(ss).padStart(2, '0')}`;
}

export function LoginPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const loc = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const mode = useThemeStore((s) => s.mode);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [challenge, setChallenge] = useState<LoginTwoFactorChallenge | null>(
    null,
  );
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const verifyingRef = useRef(false);
  const locState = loc.state as
    { from?: string; sessionExpired?: boolean } | undefined;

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
  }, [
    loc.pathname,
    locState?.from,
    locState?.sessionExpired,
    message,
    navigate,
  ]);

  // Relógio de 1s só enquanto a etapa do código está aberta.
  useEffect(() => {
    if (!challenge) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [challenge]);

  const expiresInSec = challenge
    ? Math.max(
        0,
        Math.floor((new Date(challenge.expiresAt).getTime() - now) / 1000),
      )
    : 0;
  const resendInSec = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const backToCredentials = useCallback(() => {
    setChallenge(null);
    setCode('');
    setResendAt(0);
  }, []);

  useEffect(() => {
    if (challenge && expiresInSec === 0) {
      message.warning('O código expirou. Entre novamente para receber outro.');
      backToCredentials();
    }
  }, [backToCredentials, challenge, expiresInSec, message]);

  const finishLogin = (data: LoginSession) => {
    setSession(data.access_token, data.user);
    const from = locState?.from;
    const safeFrom =
      from && from !== '/login' && from !== '/' ? from : '/dashboard';
    navigate(safeFrom, { replace: true });
  };

  const startChallenge = (data: LoginTwoFactorChallenge) => {
    setChallenge(data);
    setCode('');
    setNow(Date.now());
    setResendAt(Date.now() + data.resendAvailableInSec * 1000);
  };

  const onFinish = async (vals: { email: string; password: string }) => {
    const trimmed = vals.email.trim();
    setLoading(true);
    try {
      const data = await login(trimmed, vals.password);
      setEmail(trimmed);
      if (isTwoFactorChallenge(data)) {
        startChallenge(data);
        message.success(`Enviamos um código para ${data.maskedEmail}.`);
        return;
      }
      finishLogin(data);
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      const { text } = readApiError(
        err,
        'Falha no login — verifique email e senha.',
      );
      message.error(
        status === 401 ? 'Falha no login — verifique email e senha.' : text,
      );
    } finally {
      setLoading(false);
    }
  };

  const submitCode = async (value: string) => {
    if (!challenge || verifyingRef.current) return;
    if (value.length !== challenge.codeLength) {
      message.warning(`Informe os ${challenge.codeLength} dígitos do código.`);
      return;
    }
    verifyingRef.current = true;
    setLoading(true);
    try {
      const data = await verifyLoginCode(challenge.challengeId, value);
      finishLogin(data);
    } catch (err) {
      const { text, code: errorCode } = readApiError(
        err,
        'Não foi possível validar o código.',
      );
      message.error(text);
      setCode('');
      if (errorCode && !CODE_ERRORS_KEEPING_STEP.includes(errorCode)) {
        backToCredentials();
      }
    } finally {
      verifyingRef.current = false;
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!challenge) return;
    setResending(true);
    try {
      const data = await resendLoginCode(challenge.challengeId);
      startChallenge(data);
      message.success(`Novo código enviado para ${data.maskedEmail}.`);
    } catch (err) {
      const { text, code: errorCode } = readApiError(
        err,
        'Não foi possível reenviar o código.',
      );
      message.error(text);
      if (errorCode && !CODE_ERRORS_KEEPING_STEP.includes(errorCode)) {
        backToCredentials();
      }
    } finally {
      setResending(false);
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
            style={{
              color: mode === 'dark' ? '#ebe6dc' : '#fff',
            }}
          />
        </Tooltip>
      </ThemeToggle>
      <LoginMain>
        <LoginCard>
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

          {challenge ? (
            <>
              <Typography.Title
                level={4}
                style={{ marginTop: 0, marginBottom: 4, fontWeight: 500 }}
              >
                <SafetyCertificateOutlined style={{ marginRight: 8 }} />
                Verificação em duas etapas
              </Typography.Title>
              <Typography.Paragraph type="secondary">
                Enviamos um código de {challenge.codeLength} dígitos para{' '}
                <strong>{challenge.maskedEmail}</strong>. Informe-o abaixo para
                concluir a entrada.
              </Typography.Paragraph>
              <CodeField>
                <Input.OTP
                  length={challenge.codeLength}
                  size="large"
                  value={code}
                  autoFocus
                  disabled={loading}
                  type="tel"
                  formatter={(v) => v.replace(/\D/g, '')}
                  onChange={(value) => {
                    setCode(value);
                    if (value.length === challenge.codeLength) {
                      void submitCode(value);
                    }
                  }}
                />
              </CodeField>
              <Button
                type="primary"
                block
                size="large"
                loading={loading}
                onClick={() => void submitCode(code)}
              >
                Confirmar e entrar
              </Button>
              <Typography.Paragraph
                type="secondary"
                style={{
                  marginTop: 12,
                  marginBottom: 0,
                  textAlign: 'center',
                  fontSize: 13,
                }}
              >
                O código expira em {formatCountdown(expiresInSec)}.
              </Typography.Paragraph>
              <Space
                style={{
                  marginTop: 8,
                  width: '100%',
                  justifyContent: 'center',
                }}
                size={4}
                wrap
              >
                <Button
                  type="link"
                  size="small"
                  loading={resending}
                  disabled={resendInSec > 0 || loading}
                  onClick={() => void onResend()}
                >
                  {resendInSec > 0
                    ? `Reenviar código (${resendInSec}s)`
                    : 'Reenviar código'}
                </Button>
                <Button
                  type="link"
                  size="small"
                  disabled={loading}
                  onClick={backToCredentials}
                >
                  Usar outra conta
                </Button>
              </Space>
            </>
          ) : (
            <>
              <Typography.Title
                level={4}
                style={{ marginTop: 0, marginBottom: 4, fontWeight: 500 }}
              >
                Acesso ao painel
              </Typography.Title>
              <Typography.Paragraph type="secondary">
                Gestão financeira multi-cliente — Master ou cliente somente
                leitura.
              </Typography.Paragraph>
              <Form
                layout="vertical"
                onFinish={onFinish}
                initialValues={{ email, password: '' }}
              >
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
                  <Input.Password
                    size="large"
                    autoComplete="current-password"
                  />
                </Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={loading}
                >
                  Entrar
                </Button>
              </Form>
            </>
          )}

          {!challenge ? (
            <Typography.Paragraph
              type="secondary"
              style={{ marginTop: 16, marginBottom: 0, textAlign: 'center' }}
            >
              Não tem conta? <Link to="/signup">Teste grátis por 15 dias</Link>
            </Typography.Paragraph>
          ) : null}

          <Typography.Paragraph
            type="secondary"
            style={{ marginTop: 8, marginBottom: 0, textAlign: 'center' }}
          >
            <Link to="/">Voltar à página inicial</Link>
          </Typography.Paragraph>
        </LoginCard>
      </LoginMain>
      <AppFooter variant="onHero" />
    </Wrapper>
  );
}
