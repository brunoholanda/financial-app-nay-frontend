import {
  App,
  Button,
  Card,
  Select,
  Space,
  Switch,
  Tabs,
  Typography,
} from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import {
  fetchAuthMe,
  fetchWorkspaces,
  updateNotificationPrefs,
} from '../services/financeApi';
import type { Workspace } from '../types';
import { useAuthStore } from '../store/authStore';
import { useWorkspacePrefsStore } from '../store/workspacePrefsStore';
import { detachPromise } from '../utils/detachPromise';
import { useIsMobile } from '../hooks/useIsMobile';

export function SettingsPage() {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useAuthStore((s) => s.setActiveWorkspace);
  const getDefault = useWorkspacePrefsStore((s) => s.getDefaultWorkspaceId);
  const setDefault = useWorkspacePrefsStore((s) => s.setDefaultWorkspaceId);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [draftDefaultId, setDraftDefaultId] = useState<string | null>(null);
  const [askEveryLogin, setAskEveryLogin] = useState(true);

  const [notifyBills, setNotifyBills] = useState(true);
  const [notifyInsurances, setNotifyInsurances] = useState(true);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifSaving, setNotifSaving] = useState(false);

  const userId = user?.id;

  const loadWorkspacePrefs = useCallback(async () => {
    if (!userId || user?.role !== 'MASTER') return;
    setLoading(true);
    try {
      const list = await fetchWorkspaces();
      setWorkspaces(list);
      const saved = getDefault(userId);
      const stillValid = saved ? list.some((w) => w.id === saved) : false;
      if (saved && !stillValid) {
        setDefault(userId, null);
        setDraftDefaultId(null);
        setAskEveryLogin(true);
      } else {
        setDraftDefaultId(stillValid ? saved : null);
        setAskEveryLogin(!stillValid || !saved);
      }
    } catch {
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  }, [userId, user?.role, getDefault, setDefault]);

  const loadNotificationPrefs = useCallback(async () => {
    if (!userId || user?.role !== 'MASTER') return;
    setNotifLoading(true);
    try {
      const me = await fetchAuthMe();
      setUser(me);
      setNotifyBills(me.emailNotifyBills !== false);
      setNotifyInsurances(me.emailNotifyInsurances !== false);
    } catch {
      const current = useAuthStore.getState().user;
      setNotifyBills(current?.emailNotifyBills !== false);
      setNotifyInsurances(current?.emailNotifyInsurances !== false);
    } finally {
      setNotifLoading(false);
    }
  }, [userId, user?.role, setUser]);

  useEffect(() => {
    detachPromise(loadWorkspacePrefs());
  }, [loadWorkspacePrefs]);

  useEffect(() => {
    detachPromise(loadNotificationPrefs());
  }, [loadNotificationPrefs]);

  const options = useMemo(
    () =>
      workspaces.map((w) => ({
        value: w.id,
        label: `${w.name} · ${w.businessType}`,
      })),
    [workspaces],
  );

  const onSaveWorkspace = () => {
    if (!userId) return;
    if (askEveryLogin) {
      setDefault(userId, null);
      message.success('Espaço padrão removido. O seletor aparecerá no próximo login.');
      return;
    }
    if (!draftDefaultId) {
      message.warning('Escolha um espaço padrão ou marque “Perguntar a cada login”.');
      return;
    }
    setDefault(userId, draftDefaultId);
    if (!activeWorkspaceId) {
      setActiveWorkspace(draftDefaultId);
    }
    const name = workspaces.find((w) => w.id === draftDefaultId)?.name;
    message.success(
      name
        ? `Espaço padrão definido: «${name}»`
        : 'Espaço padrão atualizado',
    );
  };

  const onSaveNotifications = async () => {
    setNotifSaving(true);
    try {
      const updated = await updateNotificationPrefs({
        emailNotifyBills: notifyBills,
        emailNotifyInsurances: notifyInsurances,
      });
      setUser(updated);
      message.success('Preferências de notificação salvas.');
    } catch {
      message.error('Não foi possível salvar as preferências de notificação.');
    } finally {
      setNotifSaving(false);
    }
  };

  if (user?.role !== 'MASTER') {
    return (
      <Typography.Paragraph type="secondary">
        Configurações estão disponíveis apenas para o perfil administrador.
      </Typography.Paragraph>
    );
  }

  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Defina preferências da sua conta e alertas por e-mail."
      />

      <Tabs
        items={[
          {
            key: 'workspace',
            label: 'Espaço padrão',
            children: (
              <Card loading={loading} title="Espaço de gestão padrão">
                <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
                  Se houver um espaço padrão, o sistema entra nele automaticamente
                  após o login, sem abrir o seletor. Você ainda pode trocar o
                  espaço ativo a qualquer momento pelo seletor do topo.
                </Typography.Paragraph>

                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Typography.Text strong>Perguntar a cada login</Typography.Text>
                      <div>
                        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                          Quando ativo, o seletor de espaço volta a aparecer após
                          entrar.
                        </Typography.Text>
                      </div>
                    </div>
                    <Switch
                      checked={askEveryLogin}
                      onChange={(checked) => {
                        setAskEveryLogin(checked);
                        if (checked) setDraftDefaultId(null);
                      }}
                    />
                  </div>

                  <div>
                    <Typography.Text
                      strong
                      style={{ display: 'block', marginBottom: 8 }}
                    >
                      Espaço padrão
                    </Typography.Text>
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder="Selecione o espaço padrão"
                      style={{ width: '100%', maxWidth: 480 }}
                      disabled={askEveryLogin}
                      options={options}
                      value={askEveryLogin ? undefined : (draftDefaultId ?? undefined)}
                      onChange={(v) => {
                        setDraftDefaultId(v ?? null);
                        if (v) setAskEveryLogin(false);
                      }}
                      notFoundContent="Nenhum espaço cadastrado"
                    />
                  </div>

                  <Button
                    type="primary"
                    block={isMobile}
                    onClick={onSaveWorkspace}
                  >
                    Salvar preferência
                  </Button>
                </Space>
              </Card>
            ),
          },
          {
            key: 'notifications',
            label: 'Notificações',
            children: (
              <Card loading={notifLoading} title="Alertas por e-mail">
                <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
                  Os e-mails são enviados diariamente (cerca das 8h, horário de
                  Brasília) para o administrador dos espaços com pendências. O
                  endereço usado é o da sua conta ({user.email}).
                </Typography.Paragraph>

                <Space direction="vertical" size="large" style={{ width: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isMobile ? 'column' : 'row',
                      alignItems: isMobile ? 'stretch' : 'center',
                      justifyContent: 'space-between',
                      gap: isMobile ? 10 : 16,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, maxWidth: 520 }}>
                      <Typography.Text strong>
                        Contas a pagar vencidas / a vencer
                      </Typography.Text>
                      <div>
                        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                          Avisa sobre contas vencidas e que vencem no dia do envio.
                        </Typography.Text>
                      </div>
                    </div>
                    <Switch
                      checked={notifyBills}
                      onChange={setNotifyBills}
                      checkedChildren="Ativo"
                      unCheckedChildren="Off"
                      style={isMobile ? { alignSelf: 'flex-start' } : undefined}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isMobile ? 'column' : 'row',
                      alignItems: isMobile ? 'stretch' : 'center',
                      justifyContent: 'space-between',
                      gap: isMobile ? 10 : 16,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, maxWidth: 520 }}>
                      <Typography.Text strong>
                        Seguros vencidos / a vencer
                      </Typography.Text>
                      <div>
                        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                          Avisa sobre apólices vencidas e próximas do vencimento.
                        </Typography.Text>
                      </div>
                    </div>
                    <Switch
                      checked={notifyInsurances}
                      onChange={setNotifyInsurances}
                      checkedChildren="Ativo"
                      unCheckedChildren="Off"
                      style={isMobile ? { alignSelf: 'flex-start' } : undefined}
                    />
                  </div>

                  <Button
                    type="primary"
                    block={isMobile}
                    size={isMobile ? 'large' : 'middle'}
                    loading={notifSaving}
                    onClick={() => {
                      detachPromise(onSaveNotifications());
                    }}
                  >
                    Salvar notificações
                  </Button>
                </Space>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
