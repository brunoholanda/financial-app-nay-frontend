import { Badge, Button, Dropdown, List, Space, Tag, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { fetchInsuranceAlerts } from '../services/financeApi';
import type { InsuranceAlertItem, InsuranceType } from '../types';
import { INSURANCE_TYPE_LABELS } from '../types';

function isInsuranceType(k: string): k is InsuranceType {
  return k in INSURANCE_TYPE_LABELS;
}

const POLL_MS = 5 * 60 * 1000;

export function InsuranceAlertsBell(): ReactElement | null {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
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
            Nenhum seguro com vencimento próximo ou vencido neste espaço.
          </Typography.Text>
          <Button
            type="link"
            block
            style={{ marginTop: 8 }}
            onClick={() => goSeguros({ alert: '1' })}
          >
            Abrir área de seguros
          </Button>
        </div>
      );
    }
    return (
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
        <div style={{ maxHeight: 320, overflow: 'auto' }}>
          <List
            size="small"
            dataSource={items}
            renderItem={(it) => (
              <List.Item
                style={{ padding: '8px 12px', cursor: 'pointer' }}
                onClick={() =>
                  goSeguros({ alert: '1', highlight: it.id })
                }
              >
                <List.Item.Meta
                  title={
                    <Space size={4} wrap>
                      <Typography.Text strong>{it.title}</Typography.Text>
                      <Tag color={it.status === 'EXPIRED' ? 'red' : 'gold'}>
                        {it.status === 'EXPIRED'
                          ? 'Vencido'
                          : `${it.daysLeft} dia(s)`}
                      </Tag>
                    </Space>
                  }
                  description={
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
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
        </div>
        <div style={{ padding: '4px 8px 10px' }}>
          <Button type="link" block onClick={() => goSeguros({ alert: '1' })}>
            Ver todos os seguros
          </Button>
        </div>
      </div>
    );
  }, [items, total, goSeguros, panelStyle, theme.colors.border, theme.colors.text]);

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
        <Badge
          count={total}
          size="small"
          offset={[-2, 2]}
          overflowCount={99}
        >
          <BellOutlined
            style={{
              fontSize: 18,
              color: total ? '#d48806' : undefined,
            }}
            title={
              total
                ? `${total} alerta(s) de seguros`
                : 'Alertas de seguros'
            }
          />
        </Badge>
      </span>
    </Dropdown>
  );
}
