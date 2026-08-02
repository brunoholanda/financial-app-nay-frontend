import { Badge, Button, List, Tag, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { fetchInsuranceAlerts } from '../services/financeApi';
import type { InsuranceAlertItem, InsuranceType } from '../types';
import { INSURANCE_TYPE_LABELS } from '../types';
import { AlertsPanelShell } from './AlertsPanelShell';
import { reminderItemStyle, reminderPanelStyle } from './reminders/reminderListStyles';
import { useIsMobile } from '../hooks/useIsMobile';

function isInsuranceType(k: string): k is InsuranceType {
  return k in INSURANCE_TYPE_LABELS;
}

const POLL_MS = 5 * 60 * 1000;

export function InsuranceAlertList({
  items,
  onItemClick,
}: {
  items: InsuranceAlertItem[];
  onItemClick: (it: InsuranceAlertItem) => void;
}) {
  return (
    <List
      size="small"
      dataSource={items}
      split
      renderItem={(it) => (
        <List.Item
          style={reminderItemStyle}
          onClick={() => onItemClick(it)}
        >
          <List.Item.Meta
            title={
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  alignItems: 'flex-start',
                }}
              >
                <Typography.Text
                  strong
                  style={{
                    fontSize: 15,
                    lineHeight: 1.3,
                    wordBreak: 'break-word',
                  }}
                >
                  {it.title}
                </Typography.Text>
                <Tag
                  color={it.status === 'EXPIRED' ? 'red' : 'gold'}
                  style={{ marginInlineEnd: 0 }}
                >
                  {it.status === 'EXPIRED'
                    ? 'Vencido'
                    : `${it.daysLeft} dia(s)`}
                </Tag>
              </div>
            }
            description={
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {isInsuranceType(it.insuranceType)
                  ? INSURANCE_TYPE_LABELS[it.insuranceType]
                  : it.insuranceType}
                {' · '}
                até {it.validityEnd.split('-').reverse().join('/')}
              </Typography.Text>
            }
          />
        </List.Item>
      )}
    />
  );
}

export function InsuranceAlertsBell(): ReactElement | null {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);

  const workspaceReady =
    user?.role === 'USER'
      ? Boolean(user.workspaceId)
      : Boolean(activeWorkspaceId);

  const [items, setItems] = useState<InsuranceAlertItem[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user || !workspaceReady) {
      setItems([]);
      setTotal(0);
      return;
    }
    try {
      const res = await fetchInsuranceAlerts();
      setItems(res.items);
      setTotal(res.total);
    } catch {
      /* interceptor */
    }
  }, [user, workspaceReady]);

  useEffect(() => {
    void load();
  }, [load, location.pathname]);

  useEffect(() => {
    if (!workspaceReady) return;
    const id = window.setInterval(() => {
      void load();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [workspaceReady, load]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && workspaceReady) void load();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [workspaceReady, load]);

  const goSeguros = useCallback(
    (opts?: { alert?: string; highlight?: string }) => {
      setOpen(false);
      const params = new URLSearchParams();
      if (opts?.alert !== undefined) params.set('alert', opts.alert);
      else params.set('alert', '1');
      if (opts?.highlight) params.set('highlight', opts.highlight);
      const q = params.toString();
      navigate(q ? `/seguros?${q}` : '/seguros');
    },
    [navigate],
  );

  const panelStyle = useMemo(
    () => reminderPanelStyle(theme.colors.card, theme.colors.border),
    [theme.colors.card, theme.colors.border],
  );

  if (!user || !workspaceReady) return null;

  const body = !total ? (
    <div style={{ padding: 20 }}>
      <Typography.Text type="secondary">
        Nenhum seguro com vencimento próximo ou vencido neste espaço.
      </Typography.Text>
    </div>
  ) : (
    <InsuranceAlertList
      items={items}
      onItemClick={(it) => goSeguros({ alert: '1', highlight: it.id })}
    />
  );

  const footer = (
    <Button
      type="primary"
      block={isMobile}
      size={isMobile ? 'large' : 'middle'}
      onClick={() => goSeguros({ alert: '1' })}
    >
      Ver seguros
    </Button>
  );

  const trigger = (
    <Badge count={total} size="small" offset={[-2, 2]} overflowCount={99}>
      <BellOutlined
        style={{
          fontSize: isMobile ? 20 : 18,
          color: total ? '#d48806' : undefined,
        }}
        title={total ? `${total} alerta(s) de seguros` : 'Alertas de seguros'}
      />
    </Badge>
  );

  return (
    <AlertsPanelShell
      open={open}
      onOpenChange={setOpen}
      title="Alertas de seguros"
      trigger={trigger}
      footer={isMobile ? footer : undefined}
    >
      {isMobile ? (
        body
      ) : (
        <div
          style={{
            width: 360,
            maxWidth: 'calc(100vw - 24px)',
            ...panelStyle,
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderBottom: `1px solid ${theme.colors.border}`,
              fontWeight: 600,
              color: theme.colors.text,
            }}
          >
            Alertas de seguros
          </div>
          <div style={{ maxHeight: 320, overflow: 'auto' }}>{body}</div>
          <div style={{ padding: '8px 12px 12px' }}>{footer}</div>
        </div>
      )}
    </AlertsPanelShell>
  );
}
