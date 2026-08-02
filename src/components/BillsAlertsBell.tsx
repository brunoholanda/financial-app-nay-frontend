import { Badge, Button, List, Tag, Typography } from 'antd';
import { WalletOutlined } from '@ant-design/icons';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { fetchBillsAlerts } from '../services/financeApi';
import type { BillAlertItem } from '../types';
import { BILL_ALERT_STATUS_LABELS } from '../types';
import { AlertsPanelShell } from './AlertsPanelShell';
import { reminderItemStyle, reminderPanelStyle } from './reminders/reminderListStyles';
import { useIsMobile } from '../hooks/useIsMobile';

const POLL_MS = 5 * 60 * 1000;

function formatBRL(s: string) {
  const v = Number.parseFloat(s);
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function billAlertFilterStatus(status: BillAlertItem['status']) {
  if (status === 'OVERDUE') return 'overdue';
  if (status === 'DUE_TODAY') return 'due_today';
  return 'soon';
}

export function BillsAlertList({
  items,
  onItemClick,
}: {
  items: BillAlertItem[];
  onItemClick: (it: BillAlertItem) => void;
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
                  color={
                    it.status === 'OVERDUE'
                      ? 'red'
                      : it.status === 'DUE_TODAY'
                        ? 'orange'
                        : 'gold'
                  }
                  style={{ marginInlineEnd: 0 }}
                >
                  {it.status === 'OVERDUE'
                    ? BILL_ALERT_STATUS_LABELS.OVERDUE
                    : it.status === 'DUE_TODAY'
                      ? BILL_ALERT_STATUS_LABELS.DUE_TODAY
                      : `${BILL_ALERT_STATUS_LABELS.SOON} · ${it.daysUntilDue} dia(s)`}
                </Tag>
              </div>
            }
            description={
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {formatBRL(it.amount)} · venc.{' '}
                {it.dueDate.split('-').reverse().join('/')}
              </Typography.Text>
            }
          />
        </List.Item>
      )}
    />
  );
}

export function BillsAlertsBell(): ReactElement | null {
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

  const [items, setItems] = useState<BillAlertItem[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user || !workspaceReady) {
      setItems([]);
      setTotal(0);
      return;
    }
    try {
      const res = await fetchBillsAlerts();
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

  const goContas = useCallback(
    (opts?: { status?: string; highlight?: string }) => {
      setOpen(false);
      const params = new URLSearchParams();
      if (opts?.status) params.set('status', opts.status);
      else params.set('status', 'open');
      if (opts?.highlight) params.set('highlight', opts.highlight);
      const q = params.toString();
      navigate(q ? `/contas?${q}` : '/contas');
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
        Nenhuma conta em aberto com alerta de vencimento.
      </Typography.Text>
    </div>
  ) : (
    <BillsAlertList
      items={items}
      onItemClick={(it) =>
        goContas({
          status: billAlertFilterStatus(it.status),
          highlight: it.id,
        })
      }
    />
  );

  const footer = (
    <Button
      type="primary"
      block={isMobile}
      size={isMobile ? 'large' : 'middle'}
      onClick={() => goContas({ status: 'open' })}
    >
      Ver contas a pagar
    </Button>
  );

  const trigger = (
    <Badge count={total} size="small" offset={[-2, 2]} overflowCount={99}>
      <WalletOutlined
        style={{
          fontSize: isMobile ? 20 : 18,
          color: total ? '#cf1322' : undefined,
        }}
        title={
          total ? `${total} alerta(s) de contas a pagar` : 'Contas a pagar'
        }
      />
    </Badge>
  );

  return (
    <AlertsPanelShell
      open={open}
      onOpenChange={setOpen}
      title="Contas a pagar"
      trigger={trigger}
      footer={isMobile ? footer : undefined}
    >
      {isMobile ? (
        body
      ) : (
        <div
          style={{
            width: 380,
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
            Contas a pagar
          </div>
          <div style={{ maxHeight: 320, overflow: 'auto' }}>{body}</div>
          <div style={{ padding: '8px 12px 12px' }}>{footer}</div>
        </div>
      )}
    </AlertsPanelShell>
  );
}
