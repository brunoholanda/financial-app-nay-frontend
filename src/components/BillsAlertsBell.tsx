import { Badge, Button, Dropdown, List, Space, Tag, Typography } from 'antd';
import { WalletOutlined } from '@ant-design/icons';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { fetchBillsAlerts } from '../services/financeApi';
import type { BillAlertItem } from '../types';
import { BILL_ALERT_STATUS_LABELS } from '../types';

const POLL_MS = 5 * 60 * 1000;

function formatBRL(s: string) {
  const v = Number.parseFloat(s);
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function BillsAlertsBell(): ReactElement | null {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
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
    () => ({
      background: theme.colors.card,
      borderRadius: 8,
      border: `1px solid ${theme.colors.border}`,
    }),
    [theme.colors.card, theme.colors.border],
  );

  const dropdownContent = useMemo(() => {
    if (!total) {
      return (
        <div
          style={{
            padding: 16,
            width: 340,
            maxWidth: 'calc(100vw - 24px)',
            ...panelStyle,
          }}
        >
          <Typography.Text type="secondary">
            Nenhuma conta em aberto com alerta de vencimento.
          </Typography.Text>
          <Button
            type="link"
            block
            style={{ marginTop: 8 }}
            onClick={() => goContas({ status: 'open' })}
          >
            Abrir contas a pagar
          </Button>
        </div>
      );
    }
    return (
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
        <div style={{ maxHeight: 320, overflow: 'auto' }}>
          <List
            size="small"
            dataSource={items}
            renderItem={(it) => (
              <List.Item
                style={{ padding: '8px 12px', cursor: 'pointer' }}
                onClick={() =>
                  goContas({
                    status:
                      it.status === 'OVERDUE'
                        ? 'overdue'
                        : it.status === 'DUE_TODAY'
                          ? 'due_today'
                          : 'soon',
                    highlight: it.id,
                  })
                }
              >
                <List.Item.Meta
                  title={
                    <Space size={4} wrap>
                      <Typography.Text strong>{it.title}</Typography.Text>
                      <Tag
                        color={
                          it.status === 'OVERDUE'
                            ? 'red'
                            : it.status === 'DUE_TODAY'
                              ? 'orange'
                              : 'gold'
                        }
                      >
                        {it.status === 'OVERDUE'
                          ? BILL_ALERT_STATUS_LABELS.OVERDUE
                          : it.status === 'DUE_TODAY'
                            ? BILL_ALERT_STATUS_LABELS.DUE_TODAY
                            : `${BILL_ALERT_STATUS_LABELS.SOON} · ${it.daysUntilDue} dia(s)`}
                      </Tag>
                    </Space>
                  }
                  description={
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {formatBRL(it.amount)} · venc.{' '}
                      {it.dueDate.split('-').reverse().join('/')}
                    </Typography.Text>
                  }
                />
              </List.Item>
            )}
          />
        </div>
        <div style={{ padding: '4px 8px 10px' }}>
          <Button type="link" block onClick={() => goContas({ status: 'open' })}>
            Ver todas as contas
          </Button>
        </div>
      </div>
    );
  }, [items, total, goContas, panelStyle, theme.colors.border, theme.colors.text]);

  if (!user || !workspaceReady) return null;

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      popupRender={() => dropdownContent}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          cursor: 'pointer',
          padding: '0 4px',
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setOpen((o) => !o);
        }}
      >
        <Badge count={total} size="small" offset={[-2, 2]} overflowCount={99}>
          <WalletOutlined
            style={{
              fontSize: 18,
              color: total ? '#cf1322' : undefined,
            }}
            title={
              total
                ? `${total} alerta(s) de contas a pagar`
                : 'Contas a pagar'
            }
          />
        </Badge>
      </span>
    </Dropdown>
  );
}
