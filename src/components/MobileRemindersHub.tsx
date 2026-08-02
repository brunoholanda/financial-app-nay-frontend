import {
  Badge,
  Button,
  Drawer,
  Segmented,
  Space,
  Typography,
} from 'antd';
import {
  BellOutlined,
  SafetyCertificateOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  fetchBillsAlerts,
  fetchInsuranceAlerts,
} from '../services/financeApi';
import type { BillAlertItem, InsuranceAlertItem } from '../types';
import {
  BillsAlertList,
  billAlertFilterStatus,
} from './BillsAlertsBell';
import { InsuranceAlertList } from './InsuranceAlertsBell';

const POLL_MS = 5 * 60 * 1000;

type TabKey = 'bills' | 'insurances';

/**
 * No mobile: um único botão “Lembretes” com badge somado e drawer em abas.
 * Evita dois dropdowns apertados no header.
 */
export function MobileRemindersHub(): ReactElement | null {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);

  const workspaceReady =
    user?.role === 'USER'
      ? Boolean(user.workspaceId)
      : Boolean(activeWorkspaceId);

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabKey>('bills');
  const [billItems, setBillItems] = useState<BillAlertItem[]>([]);
  const [billTotal, setBillTotal] = useState(0);
  const [insItems, setInsItems] = useState<InsuranceAlertItem[]>([]);
  const [insTotal, setInsTotal] = useState(0);

  const load = useCallback(async () => {
    if (!user || !workspaceReady) {
      setBillItems([]);
      setBillTotal(0);
      setInsItems([]);
      setInsTotal(0);
      return;
    }
    try {
      const [bills, ins] = await Promise.all([
        fetchBillsAlerts(),
        fetchInsuranceAlerts(),
      ]);
      setBillItems(bills.items);
      setBillTotal(bills.total);
      setInsItems(ins.items);
      setInsTotal(ins.total);
      if (bills.total === 0 && ins.total > 0) setTab('insurances');
    } catch {
      /* interceptor */
    }
  }, [user, workspaceReady]);

  useEffect(() => {
    void load();
  }, [load, location.pathname]);

  useEffect(() => {
    if (!workspaceReady) return;
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(id);
  }, [workspaceReady, load]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && workspaceReady) void load();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [workspaceReady, load]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  const total = billTotal + insTotal;

  const goContas = (opts?: { status?: string; highlight?: string }) => {
    setOpen(false);
    const params = new URLSearchParams();
    params.set('status', opts?.status ?? 'open');
    if (opts?.highlight) params.set('highlight', opts.highlight);
    navigate(`/contas?${params.toString()}`);
  };

  const goSeguros = (opts?: { highlight?: string }) => {
    setOpen(false);
    const params = new URLSearchParams();
    params.set('alert', '1');
    if (opts?.highlight) params.set('highlight', opts.highlight);
    navigate(`/seguros?${params.toString()}`);
  };

  if (!user || !workspaceReady) return null;

  return (
    <>
      <button
        type="button"
        aria-label={
          total
            ? `${total} lembrete(s) — contas e seguros`
            : 'Lembretes de contas e seguros'
        }
        onClick={() => setOpen(true)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 44,
          minHeight: 44,
          margin: 0,
          padding: 0,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <Badge count={total} size="small" offset={[-2, 2]} overflowCount={99}>
          <BellOutlined
            style={{
              fontSize: 22,
              color: total ? (billTotal ? '#cf1322' : '#d48806') : undefined,
            }}
          />
        </Badge>
      </button>

      <Drawer
        title="Lembretes"
        placement="bottom"
        open={open}
        onClose={() => setOpen(false)}
        height="min(90dvh, 640px)"
        styles={{
          body: {
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          },
          header: { padding: '12px 16px' },
        }}
      >
        <div style={{ padding: '12px 16px 8px', flexShrink: 0 }}>
          <Typography.Paragraph
            type="secondary"
            style={{ margin: '0 0 12px', fontSize: 13 }}
          >
            Contas a pagar e seguros com vencimento próximo neste espaço.
          </Typography.Paragraph>
          <Segmented
            block
            size="large"
            value={tab}
            onChange={(v) => setTab(v as TabKey)}
            options={[
              {
                label: (
                  <Space size={6}>
                    <WalletOutlined />
                    Contas
                    {billTotal > 0 ? (
                      <Badge
                        count={billTotal}
                        size="small"
                        color="#cf1322"
                      />
                    ) : null}
                  </Space>
                ),
                value: 'bills',
              },
              {
                label: (
                  <Space size={6}>
                    <SafetyCertificateOutlined />
                    Seguros
                    {insTotal > 0 ? (
                      <Badge count={insTotal} size="small" color="#d48806" />
                    ) : null}
                  </Space>
                ),
                value: 'insurances',
              },
            ]}
          />
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflow: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {tab === 'bills' ? (
            billTotal === 0 ? (
              <div style={{ padding: 20 }}>
                <Typography.Text type="secondary">
                  Nenhuma conta em aberto com alerta de vencimento.
                </Typography.Text>
              </div>
            ) : (
              <BillsAlertList
                items={billItems}
                onItemClick={(it) =>
                  goContas({
                    status: billAlertFilterStatus(it.status),
                    highlight: it.id,
                  })
                }
              />
            )
          ) : insTotal === 0 ? (
            <div style={{ padding: 20 }}>
              <Typography.Text type="secondary">
                Nenhum seguro com vencimento próximo ou vencido.
              </Typography.Text>
            </div>
          ) : (
            <InsuranceAlertList
              items={insItems}
              onItemClick={(it) => goSeguros({ highlight: it.id })}
            />
          )}
        </div>

        <div
          style={{
            flexShrink: 0,
            padding:
              '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
            borderTop: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
          }}
        >
          <Button
            type="primary"
            size="large"
            block
            onClick={() =>
              tab === 'bills'
                ? goContas({ status: 'open' })
                : goSeguros()
            }
          >
            {tab === 'bills' ? 'Abrir contas a pagar' : 'Abrir seguros'}
          </Button>
        </div>
      </Drawer>
    </>
  );
}
