import styled from 'styled-components';
import {
  Layout,
  Menu,
  Typography,
  Select,
  Space,
  Button,
  Dropdown,
  Drawer,
  Grid,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  DashboardOutlined,
  AppstoreOutlined,
  TransactionOutlined,
  LineChartOutlined,
  TeamOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  TagsOutlined,
  TrophyOutlined,
  FolderOpenOutlined,
  SafetyCertificateOutlined,
  AccountBookOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchWorkspaces } from '../services/financeApi';
import type { Workspace } from '../types';
import { AppFooter } from './AppFooter';
import { DailyMotivationModal } from './DailyMotivationModal';
import { InsuranceAlertsBell } from './InsuranceAlertsBell';
import { BillsAlertsBell } from './BillsAlertsBell';

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;

const Shell = styled(Layout)`
  min-height: 100vh;
`;

const Brand = styled.div`
  padding: 20px 16px 12px;
  color: #fff;
`;

const ContentWrap = styled(Content)`
  flex: 1;
  margin: 24px 16px 0;
  padding: 24px;
  background: ${(p) => p.theme.colors.card};
  border-radius: 12px;
  border: 1px solid ${(p) => p.theme.colors.border};
  box-shadow: 0 10px 40px rgba(15, 39, 77, 0.06);
  min-width: 0;
  @media (max-width: 576px) {
    margin: 12px 8px 0;
    padding: 16px 12px;
  }
`;

const FooterStripe = styled.div`
  flex-shrink: 0;
  margin: 8px 16px 16px;
  padding: 0;
  @media (max-width: 576px) {
    margin: 8px 8px 12px;
  }
`;

const UserEmail = styled(Typography.Text)`
  @media (max-width: 768px) {
    display: none !important;
  }
`;

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const screens = useBreakpoint();
  const isMobile = !screens.lg;
  const { user, logout, activeWorkspaceId, setActiveWorkspace } =
    useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  const loadWs = useCallback(async () => {
    if (user?.role !== 'MASTER') return;
    try {
      const list = await fetchWorkspaces();
      setWorkspaces(list);
    } catch {
      setWorkspaces([]);
    }
  }, [user?.role]);

  useEffect(() => {
    void loadWs();
  }, [loadWs]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const masterMenu: MenuProps['items'] = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/workspaces', icon: <AppstoreOutlined />, label: 'Espaços' },
    { key: '/transactions', icon: <TransactionOutlined />, label: 'Lançamentos' },
    {
      key: '/contas',
      icon: <AccountBookOutlined />,
      label: 'Contas a pagar',
    },
    {
      key: '/investments',
      icon: <LineChartOutlined />,
      label: 'Investimentos',
    },
    { key: '/economias', icon: <TrophyOutlined />, label: 'Economias' },
    {
      key: '/documentos',
      icon: <FolderOpenOutlined />,
      label: 'Documentos',
    },
    {
      key: '/seguros',
      icon: <SafetyCertificateOutlined />,
      label: 'Seguros',
    },
    { key: '/categories', icon: <TagsOutlined />, label: 'Categorias' },
    { key: '/users', icon: <TeamOutlined />, label: 'Usuários cliente' },
  ];

  const clientMenu: MenuProps['items'] = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/transactions', icon: <TransactionOutlined />, label: 'Lançamentos' },
    {
      key: '/contas',
      icon: <AccountBookOutlined />,
      label: 'Contas a pagar',
    },
    {
      key: '/investments',
      icon: <LineChartOutlined />,
      label: 'Investimentos',
    },
    { key: '/economias', icon: <TrophyOutlined />, label: 'Economias' },
    {
      key: '/documentos',
      icon: <FolderOpenOutlined />,
      label: 'Documentos',
    },
    {
      key: '/seguros',
      icon: <SafetyCertificateOutlined />,
      label: 'Seguros',
    },
  ];

  const menuItems = user?.role === 'MASTER' ? masterMenu : clientMenu;

  const menuKeys = useMemo(
    () => (menuItems ?? []).map((m) => String(m?.key ?? '')),
    [menuItems],
  );

  const selectedKeys = useMemo(() => {
    const path = location.pathname;
    const hit = menuKeys
      .filter((k) => k && (path === k || path.startsWith(`${k}/`)))
      .sort((a, b) => b.length - a.length)[0];
    return hit ? [hit] : ['/dashboard'];
  }, [location.pathname, menuKeys]);

  const onMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(String(key));
    setMobileOpen(false);
  };

  const activeWsName = workspaces.find((w) => w.id === activeWorkspaceId)?.name;

  const sideMenu = (
    <>
      <Brand>
        <Typography.Title level={5} style={{ margin: 0, color: '#fff' }}>
          {collapsed && !isMobile ? 'F' : 'Financeiro'}
        </Typography.Title>
        {!collapsed || isMobile ? (
          <Typography.Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>
            Gestão do dia a dia
          </Typography.Text>
        ) : null}
      </Brand>
      <Menu
        theme="dark"
        mode="inline"
        style={{ background: 'transparent' }}
        selectedKeys={selectedKeys.length ? selectedKeys : ['/dashboard']}
        items={menuItems}
        onClick={onMenuClick}
      />
    </>
  );

  return (
    <>
      <Shell>
        {!isMobile ? (
          <Sider
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            trigger={null}
            width={232}
            collapsedWidth={72}
            style={{ background: '#0f274d' }}
          >
            {sideMenu}
          </Sider>
        ) : (
          <Drawer
            placement="left"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            width={260}
            styles={{
              body: { padding: 0, background: '#0f274d' },
              header: { display: 'none' },
            }}
          >
            {sideMenu}
          </Drawer>
        )}
        <Layout
          style={{
            minWidth: 0,
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Header
            style={{
              padding: isMobile ? '0 12px' : '0 20px',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              borderBottom: '1px solid #e8ecf2',
              position: 'sticky',
              top: 0,
              zIndex: 10,
            }}
          >
            <Space wrap style={{ flex: 1, minWidth: 0 }} size="small">
              <Button
                type="text"
                icon={
                  isMobile ? (
                    <MenuOutlined />
                  ) : collapsed ? (
                    <MenuUnfoldOutlined />
                  ) : (
                    <MenuFoldOutlined />
                  )
                }
                onClick={() =>
                  isMobile ? setMobileOpen(true) : setCollapsed(!collapsed)
                }
                aria-label="Menu"
              />
              {user?.role === 'MASTER' && (
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Espaço ativo"
                  style={{ minWidth: isMobile ? 140 : 220, maxWidth: 320, width: isMobile ? '100%' : undefined }}
                  options={workspaces.map((w) => ({
                    value: w.id,
                    label: w.name,
                  }))}
                  value={activeWorkspaceId ?? undefined}
                  onChange={(v) => setActiveWorkspace(v ?? null)}
                />
              )}
              {user?.role === 'MASTER' && activeWsName && !isMobile ? (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Trabalhando em <strong>{activeWsName}</strong>
                </Typography.Text>
              ) : null}
            </Space>
            <Space size="small" style={{ flexShrink: 0 }}>
              <InsuranceAlertsBell />
              <BillsAlertsBell />
              <UserEmail type="secondary">{user?.email}</UserEmail>
              <Dropdown
                menu={{
                  items: [
                    {
                      key: 'out',
                      icon: <LogoutOutlined />,
                      label: 'Sair',
                    },
                  ],
                  onClick: () => {
                    logout();
                    navigate('/login', { replace: true });
                  },
                }}
              >
                <Button type="primary" ghost size={isMobile ? 'small' : 'middle'}>
                  {user?.name?.split(' ')[0] ?? 'Conta'}
                </Button>
              </Dropdown>
            </Space>
          </Header>
          <ContentWrap>
            <Outlet />
          </ContentWrap>
          <FooterStripe>
            <AppFooter />
          </FooterStripe>
        </Layout>
      </Shell>
      <DailyMotivationModal />
    </>
  );
}
