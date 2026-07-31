import { App, Button, Checkbox, Empty, Modal, Spin, Tag } from 'antd';
import {
  AppstoreOutlined,
  CheckCircleFilled,
  PlusOutlined,
} from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { useTheme } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { useBillingStore } from '../store/billingStore';
import { useWorkspacePrefsStore } from '../store/workspacePrefsStore';
import { fetchWorkspaces } from '../services/financeApi';
import { useIsMobile } from '../hooks/useIsMobile';
import type { Workspace } from '../types';

const HeaderBlock = styled.div`
  text-align: center;
  padding: 8px 8px 4px;
`;

const Mark = styled.div`
  width: 48px;
  height: 48px;
  margin: 0 auto 16px;
  border-radius: 14px;
  background: ${(p) =>
    p.theme.mode === 'dark' ? p.theme.colors.champagne : p.theme.colors.income};
  color: ${(p) => (p.theme.mode === 'dark' ? '#0b0c0f' : '#fff')};
  font-weight: 700;
  font-size: 20px;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Greeting = styled.h2`
  margin: 0;
  color: ${(p) => p.theme.colors.text};
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
`;

const Subcopy = styled.p`
  margin: 10px 0 0;
  color: ${(p) => p.theme.colors.textMuted};
  font-size: 0.95rem;
  line-height: 1.55;
`;

const ListWrap = styled.div`
  margin-top: 22px;
  max-height: min(360px, 48vh);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
`;

const SpaceCard = styled.button<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  margin: 0;
  padding: 14px 16px;
  border-radius: 12px;
  cursor: pointer;
  text-align: left;
  color: inherit;
  background: ${(p) =>
    p.$selected
      ? p.theme.mode === 'dark'
        ? 'rgba(196,165,116,0.1)'
        : '#f3f7f5'
      : p.theme.colors.card};
  border: 1px solid
    ${(p) =>
      p.$selected
        ? p.theme.mode === 'dark'
          ? p.theme.colors.champagne
          : p.theme.colors.income
        : p.theme.colors.border};
  transition:
    border-color 0.15s ease,
    background 0.15s ease;

  &:hover {
    border-color: ${(p) =>
      p.$selected
        ? p.theme.mode === 'dark'
          ? p.theme.colors.champagne
          : p.theme.colors.income
        : p.theme.mode === 'dark'
          ? 'rgba(196,165,116,0.35)'
          : '#cbd5e1'};
    background: ${(p) =>
      p.$selected
        ? p.theme.mode === 'dark'
          ? 'rgba(196,165,116,0.1)'
          : '#f3f7f5'
        : p.theme.mode === 'dark'
          ? 'rgba(255,255,255,0.03)'
          : '#f8fafc'};
  }

  &:focus-visible {
    outline: 2px solid
      ${(p) =>
        p.theme.mode === 'dark'
          ? 'rgba(196,165,116,0.35)'
          : 'rgba(15, 39, 77, 0.22)'};
    outline-offset: 1px;
  }
`;

const SpaceIcon = styled.div<{ $selected: boolean }>`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: ${(p) =>
    p.$selected
      ? p.theme.mode === 'dark'
        ? p.theme.colors.champagne
        : p.theme.colors.income
      : p.theme.colors.accent};
  background: ${(p) =>
    p.$selected
      ? p.theme.mode === 'dark'
        ? 'rgba(196,165,116,0.16)'
        : 'rgba(26, 147, 111, 0.12)'
      : p.theme.mode === 'dark'
        ? 'rgba(196,165,116,0.08)'
        : 'rgba(15, 39, 77, 0.06)'};
`;

const SpaceMeta = styled.div`
  min-width: 0;
  flex: 1;
`;

const SpaceName = styled.div`
  font-weight: 600;
  font-size: 0.98rem;
  color: ${(p) => p.theme.colors.text};
  line-height: 1.3;
  overflow-wrap: anywhere;
`;

const SpaceType = styled.div`
  margin-top: 2px;
  font-size: 0.8rem;
  color: ${(p) => p.theme.colors.textMuted};
`;

const CheckIcon = styled(CheckCircleFilled)`
  color: ${(p) =>
    p.theme.mode === 'dark' ? p.theme.colors.champagne : p.theme.colors.income};
  font-size: 20px;
  flex-shrink: 0;
`;

const Hint = styled.p`
  margin: 14px 0 0;
  text-align: center;
  font-size: 0.78rem;
  color: ${(p) => p.theme.colors.textMuted};
  line-height: 1.4;
`;

const DefaultRow = styled.div`
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid ${(p) => p.theme.colors.border};
  background: ${(p) =>
    p.theme.mode === 'dark' ? 'rgba(196,165,116,0.06)' : '#f8fafc'};
`;

const FooterActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

function firstName(full?: string | null): string {
  const n = full?.trim();
  if (!n) return 'usuário';
  return n.split(/\s+/)[0];
}

/**
 * Após login do MASTER (sem espaço ativo), exige escolher em qual espaço trabalhar.
 */
export function WorkspacePickerModal() {
  const { message } = App.useApp();
  const theme = useTheme();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useAuthStore((s) => s.setActiveWorkspace);
  const getDefault = useWorkspacePrefsStore((s) => s.getDefaultWorkspaceId);
  const setDefault = useWorkspacePrefsStore((s) => s.setDefaultWorkspaceId);

  // Sem licença válida o app fica na tela de assinatura: nada a escolher aqui.
  const licenseBlocked =
    useBillingStore((s) => s.blocked) ||
    user?.subscription?.hasAccess === false;
  const open = user?.role === 'MASTER' && !activeWorkspaceId && !licenseBlocked;
  const welcomeName = useMemo(() => firstName(user?.name), [user?.name]);

  const [list, setList] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [rememberDefault, setRememberDefault] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await fetchWorkspaces();
      setList(data);
      const saved = getDefault(user.id);
      if (saved && !data.some((w) => w.id === saved)) {
        setDefault(user.id, null);
      }
      setSelectedId((prev) => {
        if (prev && data.some((w) => w.id === prev)) return prev;
        if (saved && data.some((w) => w.id === saved)) return saved;
        return data.length === 1 ? data[0].id : undefined;
      });
      setRememberDefault(Boolean(saved && data.some((w) => w.id === saved)));
    } catch {
      setList([]);
      message.error('Não foi possível carregar os espaços.');
    } finally {
      setLoading(false);
    }
  }, [message, user?.id, getDefault, setDefault]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  const selectAndEnter = (id: string, asDefault = rememberDefault) => {
    if (!user?.id) return;
    setSelectedId(id);
    setConfirming(true);
    if (asDefault) {
      setDefault(user.id, id);
    }
    setActiveWorkspace(id);
    const name = list.find((w) => w.id === id)?.name;
    message.success(
      asDefault
        ? name
          ? `Espaço padrão: «${name}»`
          : 'Espaço padrão definido'
        : name
          ? `Trabalhando em «${name}»`
          : 'Espaço ativo definido',
    );
    setConfirming(false);
  };

  const onConfirm = () => {
    if (!selectedId) {
      message.warning('Selecione um espaço de gestão.');
      return;
    }
    selectAndEnter(selectedId, rememberDefault);
  };

  if (!open) return null;

  const empty = !loading && list.length === 0;
  const defaultId = user?.id ? getDefault(user.id) : null;

  return (
    <Modal
      open
      centered
      closable={false}
      maskClosable={false}
      keyboard={false}
      destroyOnClose
      width={520}
      title={null}
      styles={{
        body: {
          padding: isMobile ? '20px 16px 4px' : '28px 28px 8px',
          background: theme.colors.card,
        },
        footer: {
          marginTop: 0,
          padding: isMobile ? '12px 16px 16px' : '16px 28px 24px',
          background: theme.colors.card,
          borderTop: `1px solid ${theme.colors.border}`,
        },
      }}
      footer={
        <FooterActions>
          {empty ? (
            <Button
              type="primary"
              size="large"
              icon={<PlusOutlined />}
              onClick={() => navigate('/workspaces/create')}
              block
            >
              Criar primeiro espaço
            </Button>
          ) : (
            <Button
              type="primary"
              size="large"
              loading={confirming}
              disabled={!selectedId || loading}
              onClick={onConfirm}
              block
            >
              Continuar
            </Button>
          )}
        </FooterActions>
      }
    >
      <HeaderBlock>
        <Mark aria-hidden>F</Mark>
        <Greeting>Bem-vindo, {welcomeName}</Greeting>
        <Subcopy>
          Selecione o espaço em que deseja trabalhar nesta sessão. Você pode
          trocar depois pelo seletor no topo ou em Espaços.
        </Subcopy>
      </HeaderBlock>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin />
        </div>
      ) : empty ? (
        <div style={{ padding: '24px 0 8px' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Nenhum espaço cadastrado ainda."
          />
        </div>
      ) : (
        <>
          <ListWrap role="listbox" aria-label="Espaços de gestão">
            {list.map((w) => {
              const selected = selectedId === w.id;
              return (
                <SpaceCard
                  key={w.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  $selected={selected}
                  onClick={() => setSelectedId(w.id)}
                  onDoubleClick={() => selectAndEnter(w.id)}
                >
                  <SpaceIcon $selected={selected}>
                    <AppstoreOutlined />
                  </SpaceIcon>
                  <SpaceMeta>
                    <SpaceName>
                      {w.name}
                      {defaultId === w.id ? (
                        <Tag
                          color="gold"
                          style={{ marginInlineStart: 8, fontSize: 11 }}
                        >
                          Padrão
                        </Tag>
                      ) : null}
                    </SpaceName>
                    <SpaceType>{w.businessType}</SpaceType>
                  </SpaceMeta>
                  {selected ? <CheckIcon /> : null}
                </SpaceCard>
              );
            })}
          </ListWrap>
          <DefaultRow>
            <Checkbox
              checked={rememberDefault}
              onChange={(e) => setRememberDefault(e.target.checked)}
            >
              Definir como espaço padrão (não perguntar no próximo login)
            </Checkbox>
          </DefaultRow>
          <Hint>
            Dica: duplo clique entra direto. Altere o padrão depois em
            Configurações.
          </Hint>
        </>
      )}
    </Modal>
  );
}
