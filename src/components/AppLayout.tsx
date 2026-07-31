import styled, { css } from "styled-components";
import {
  Badge,
  Layout,
  Menu,
  Typography,
  Select,
  Space,
  Button,
  Dropdown,
  Drawer,
  Grid,
  Tag,
  Tooltip,
  App,
} from "antd";
import type { MenuProps } from "antd";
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
  CloseOutlined,
  UserOutlined,
  LockOutlined,
  DownOutlined,
  MoonOutlined,
  SunOutlined,
  SettingOutlined,
  CreditCardOutlined,
  CustomerServiceOutlined,
  CrownOutlined,
} from "@ant-design/icons";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "styled-components";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import { useWorkspacePrefsStore } from "../store/workspacePrefsStore";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchAuthMe,
  fetchTicketsUnreadCount,
  fetchWorkspaces,
} from "../services/financeApi";
import type { Workspace } from "../types";
import { AppFooter } from "./AppFooter";
import { LicenseBanner } from "./LicenseBanner";
import { DailyMotivationModal } from "./DailyMotivationModal";
import { InsuranceAlertsBell } from "./InsuranceAlertsBell";
import { BillsAlertsBell } from "./BillsAlertsBell";
import { WorkspacePickerModal } from "./WorkspacePickerModal";

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;

const Shell = styled(Layout)`
  min-height: 100vh;
  background: ${(p) => p.theme.colors.surface};
`;

const SideShell = styled.div<{ $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 100%;
  background: linear-gradient(
    180deg,
    ${(p) => p.theme.colors.sidebarBg} 0%,
    ${(p) => p.theme.colors.sidebarBgDeep} 100%
  );
  border-right: 1px solid
    ${(p) =>
      p.theme.mode === "dark" ? "rgba(196,165,116,0.14)" : "transparent"};
`;

const Brand = styled.div<{ $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: ${(p) => (p.$collapsed ? "0" : "8px")};
  padding: ${(p) => (p.$collapsed ? "12px 12px 16px" : "12px 18px 18px")};
  border-bottom: 1px solid
    ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.14)"
        : "rgba(255, 255, 255, 0.08)"};
  flex-shrink: 0;
  position: relative;
`;

const BrandMark = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: ${(p) =>
    p.theme.mode === "dark"
      ? p.theme.colors.champagne
      : p.theme.colors.sidebarActive};
  color: ${(p) => (p.theme.mode === "dark" ? "#0b0c0f" : "#fff")};
  font-weight: 700;
  font-size: 16px;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const BrandText = styled.div`
  min-width: 0;
  overflow: hidden;
  text-align: center;
`;

const BrandTitle = styled.div`
  color: ${(p) => p.theme.colors.sidebarText};
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  white-space: nowrap;
`;

const BrandSub = styled.div`
  color: ${(p) => p.theme.colors.sidebarMuted};
  font-size: 11px;
  margin-top: 2px;
  white-space: nowrap;
`;

const WorkspaceChip = styled.div<{ $collapsed: boolean }>`
  margin: ${(p) => (p.$collapsed ? "10px 8px 4px" : "12px 14px 6px")};
  padding: ${(p) => (p.$collapsed ? "8px" : "10px 12px")};
  border-radius: 10px;
  background: ${(p) =>
    p.theme.mode === "dark"
      ? "rgba(196,165,116,0.08)"
      : "rgba(255, 255, 255, 0.06)"};
  border: 1px solid
    ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.16)"
        : "rgba(255, 255, 255, 0.08)"};
  flex-shrink: 0;
  ${(p) =>
    p.$collapsed &&
    css`
      display: flex;
      justify-content: center;
    `}
`;

const WorkspaceLabel = styled.div`
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${(p) => p.theme.colors.sidebarMuted};
  font-weight: 600;
  margin-bottom: 4px;
`;

const WorkspaceName = styled.div`
  color: ${(p) => p.theme.colors.sidebarText};
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const NavScroll = styled.div`
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 0 12px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.2) transparent;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
  }

  /* Menu Ant Design usa prop theme="dark|light" — não usar styled(Menu) com p.theme */
  .side-nav-menu.ant-menu {
    background: transparent !important;
    border-inline-end: none !important;
    padding: 0 8px;
  }

  .side-nav-menu .ant-menu-item-group-title {
    padding: 16px 12px 6px;
    font-size: 10px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${(p) => p.theme.colors.sidebarMuted} !important;
    font-weight: 700;
  }

  .side-nav-menu .ant-menu-item {
    margin: 2px 0 !important;
    width: 100% !important;
    border-radius: 10px !important;
    height: 40px !important;
    line-height: 40px !important;
    color: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(235,230,220,0.72)"
        : "rgba(255, 255, 255, 0.72)"} !important;
    font-weight: 500;
  }

  .side-nav-menu .ant-menu-item .anticon {
    font-size: 16px;
  }

  .side-nav-menu .ant-menu-item:hover {
    color: ${(p) => p.theme.colors.sidebarText} !important;
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.1)"
        : "rgba(255, 255, 255, 0.08)"} !important;
  }

  .side-nav-menu .ant-menu-item-selected {
    color: ${(p) => p.theme.colors.sidebarText} !important;
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.18)"
        : "rgba(26, 147, 111, 0.28)"} !important;
    box-shadow: inset 3px 0 0 ${(p) => p.theme.colors.sidebarActive};
  }

  .side-nav-menu.ant-menu-inline-collapsed {
    padding: 0 6px;
  }

  .side-nav-menu.ant-menu-inline-collapsed .ant-menu-item-group-title {
    display: none;
  }

  .side-nav-menu.ant-menu-inline-collapsed .ant-menu-item {
    padding-inline: calc(50% - 8px) !important;
  }

  .side-nav-menu.ant-menu-inline-collapsed .ant-menu-item-selected {
    box-shadow: none;
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.28)"
        : "rgba(26, 147, 111, 0.4)"} !important;
  }
`;

const SideFooter = styled.div<{ $collapsed: boolean }>`
  flex-shrink: 0;
  padding: ${(p) => (p.$collapsed ? "10px 8px 14px" : "12px 14px 16px")};
  border-top: 1px solid
    ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.14)"
        : "rgba(255, 255, 255, 0.08)"};
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const UserCard = styled.button<{ $collapsed: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  width: 100%;
  margin: 0;
  padding: 8px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  text-align: left;
  color: inherit;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:hover {
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.1)"
        : "rgba(255, 255, 255, 0.08)"};
    border-color: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.16)"
        : "rgba(255, 255, 255, 0.1)"};
  }

  ${(p) =>
    p.$collapsed &&
    css`
      justify-content: center;
      padding: 6px;
    `}
`;

const UserAvatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${(p) =>
    p.theme.mode === "dark"
      ? "rgba(196,165,116,0.16)"
      : "rgba(255, 255, 255, 0.12)"};
  color: ${(p) => p.theme.colors.sidebarText};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 14px;
`;

const UserMeta = styled.div`
  min-width: 0;
  overflow: hidden;
`;

const UserName = styled.div`
  color: ${(p) => p.theme.colors.sidebarText};
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UserRole = styled.div`
  color: ${(p) => p.theme.colors.sidebarMuted};
  font-size: 11px;
  margin-top: 1px;
`;

const CollapseBar = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  padding: 12px 10px 4px;
`;

const CollapseBtn = styled(Button)`
  && {
    color: ${(p) => p.theme.colors.sidebarMuted};
    border-color: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.2)"
        : "rgba(255, 255, 255, 0.12)"};
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.06)"
        : "rgba(255, 255, 255, 0.04)"};
  }
  &&:hover {
    color: ${(p) => p.theme.colors.sidebarText} !important;
    border-color: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.4)"
        : "rgba(255, 255, 255, 0.28)"} !important;
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.12)"
        : "rgba(255, 255, 255, 0.1)"} !important;
  }
`;

const DrawerClose = styled(Button)`
  && {
    color: ${(p) => p.theme.colors.sidebarMuted};
  }
  &&:hover {
    color: ${(p) => p.theme.colors.sidebarText} !important;
    background: ${(p) =>
      p.theme.mode === "dark"
        ? "rgba(196,165,116,0.1)"
        : "rgba(255, 255, 255, 0.1)"} !important;
  }
`;

const ContentWrap = styled(Content)`
  flex: 1;
  margin: 24px 16px 0;
  padding: 24px;
  background: ${(p) => p.theme.colors.card};
  border-radius: 12px;
  border: 1px solid ${(p) => p.theme.colors.border};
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

const AppHeader = styled(Header)<{ $mobile?: boolean }>`
  padding: ${(p) => (p.$mobile ? "0 8px" : "0 20px")};
  background: ${(p) => p.theme.colors.headerBg} !important;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid ${(p) => p.theme.colors.border};
  position: sticky;
  top: 0;
  z-index: 10;
  height: ${(p) => (p.$mobile ? "56px" : "64px")};
  line-height: ${(p) => (p.$mobile ? "56px" : "64px")};
  overflow: hidden;
`;

const HeaderSide = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

const HeaderTitle = styled.div`
  min-width: 0;
  line-height: 1.2;
`;

const HeaderTitleMain = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: ${(p) => p.theme.colors.text};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HeaderTitleSub = styled.div`
  font-size: 11px;
  color: ${(p) => p.theme.colors.textMuted};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

function menuGroup(
  label: string,
  children: NonNullable<MenuProps["items"]>,
): NonNullable<MenuProps["items"]>[number] {
  return {
    type: "group",
    label,
    children,
  };
}

export function AppLayout() {
  const { message } = App.useApp();
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = useBreakpoint();
  const isMobile = !screens.lg;
  const { user, logout, activeWorkspaceId, setActiveWorkspace } =
    useAuthStore();
  const mode = useThemeStore((s) => s.mode);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const getDefaultWorkspaceId = useWorkspacePrefsStore(
    (s) => s.getDefaultWorkspaceId,
  );
  const setDefaultWorkspaceId = useWorkspacePrefsStore(
    (s) => s.setDefaultWorkspaceId,
  );
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  const loadWs = useCallback(async () => {
    if (user?.role !== "MASTER") return;
    try {
      const list = await fetchWorkspaces();
      setWorkspaces(list);
      if (user.id) {
        const preferred = getDefaultWorkspaceId(user.id);
        if (preferred && !list.some((w) => w.id === preferred)) {
          setDefaultWorkspaceId(user.id, null);
        }
        // Preferência válida e sessão sem espaço ativo → entra no padrão
        if (
          !activeWorkspaceId &&
          preferred &&
          list.some((w) => w.id === preferred)
        ) {
          setActiveWorkspace(preferred);
        }
      }
    } catch {
      setWorkspaces([]);
    }
  }, [
    user?.role,
    user?.id,
    activeWorkspaceId,
    getDefaultWorkspaceId,
    setDefaultWorkspaceId,
    setActiveWorkspace,
  ]);

  useEffect(() => {
    void loadWs();
  }, [loadWs]);

  const setUser = useAuthStore((s) => s.setUser);
  // Sincroniza perfil e situação da licença ao entrar no app.
  useEffect(() => {
    fetchAuthMe()
      .then(setUser)
      .catch(() => {
        /* sessão inválida já é tratada no interceptor */
      });
  }, [setUser]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Contador de respostas não lidas: reconsultado a cada troca de página.
  const [ticketsUnread, setTicketsUnread] = useState(0);
  useEffect(() => {
    fetchTicketsUnreadCount()
      .then(setTicketsUnread)
      .catch(() => setTicketsUnread(0));
  }, [location.pathname]);

  const supportEntries: NonNullable<MenuProps["items"]> = useMemo(
    () => [
      {
        key: "/suporte",
        icon: <CustomerServiceOutlined />,
        title: "Suporte",
        label: (
          <Badge count={ticketsUnread} size="small" offset={[10, 0]}>
            <span>Suporte</span>
          </Badge>
        ),
      },
      ...(user?.isManager
        ? [{ key: "/gestao", icon: <CrownOutlined />, label: "Gestão" }]
        : []),
    ],
    [ticketsUnread, user?.isManager],
  );

  const masterMenu: MenuProps["items"] = useMemo(
    () => [
      menuGroup("Visão geral", [
        { key: "/dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
        { key: "/workspaces", icon: <AppstoreOutlined />, label: "Espaços" },
      ]),
      menuGroup("Operações", [
        {
          key: "/transactions",
          icon: <TransactionOutlined />,
          label: "Lançamentos",
        },
        {
          key: "/contas",
          icon: <AccountBookOutlined />,
          label: "Contas a pagar",
        },
      ]),
      menuGroup("Patrimônio", [
        {
          key: "/investments",
          icon: <LineChartOutlined />,
          label: "Investimentos",
        },
        { key: "/economias", icon: <TrophyOutlined />, label: "Economias" },
        {
          key: "/seguros",
          icon: <SafetyCertificateOutlined />,
          label: "Seguros",
        },
        {
          key: "/documentos",
          icon: <FolderOpenOutlined />,
          label: "Documentos",
        },
      ]),
      menuGroup("Configuração", [
        { key: "/categories", icon: <TagsOutlined />, label: "Categorias" },
        { key: "/users", icon: <TeamOutlined />, label: "Usuários cliente" },
        {
          key: "/configuracoes",
          icon: <SettingOutlined />,
          label: "Configurações",
        },
        {
          key: "/assinatura",
          icon: <CreditCardOutlined />,
          label: "Assinatura",
        },
      ]),
      menuGroup("Ajuda", supportEntries),
    ],
    [supportEntries],
  );

  const clientMenu: MenuProps["items"] = useMemo(
    () => [
      menuGroup("Visão geral", [
        { key: "/dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
      ]),
      menuGroup("Operações", [
        {
          key: "/transactions",
          icon: <TransactionOutlined />,
          label: "Lançamentos",
        },
        {
          key: "/contas",
          icon: <AccountBookOutlined />,
          label: "Contas a pagar",
        },
      ]),
      menuGroup("Patrimônio", [
        {
          key: "/investments",
          icon: <LineChartOutlined />,
          label: "Investimentos",
        },
        { key: "/economias", icon: <TrophyOutlined />, label: "Economias" },
        {
          key: "/seguros",
          icon: <SafetyCertificateOutlined />,
          label: "Seguros",
        },
        {
          key: "/documentos",
          icon: <FolderOpenOutlined />,
          label: "Documentos",
        },
      ]),
      menuGroup("Ajuda", supportEntries),
    ],
    [supportEntries],
  );

  const menuItems = user?.role === "MASTER" ? masterMenu : clientMenu;

  const menuKeys = useMemo(() => {
    const keys: string[] = [];
    for (const item of menuItems ?? []) {
      if (!item || !("children" in item) || !item.children) continue;
      for (const child of item.children) {
        if (child && "key" in child && child.key != null) {
          keys.push(String(child.key));
        }
      }
    }
    return keys;
  }, [menuItems]);

  const selectedKeys = useMemo(() => {
    const path = location.pathname;
    const hit = menuKeys
      .filter((k) => k && (path === k || path.startsWith(`${k}/`)))
      .sort((a, b) => b.length - a.length)[0];
    return hit ? [hit] : ["/dashboard"];
  }, [location.pathname, menuKeys]);

  const menuLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of menuItems ?? []) {
      if (!item || !("children" in item) || !item.children) continue;
      for (const child of item.children) {
        if (!child || !("key" in child) || child.key == null) continue;
        // `title` cobre os itens cujo label é um nó React (ex.: badge de não lidos).
        const title =
          "title" in child && typeof child.title === "string"
            ? child.title
            : "label" in child && typeof child.label === "string"
              ? child.label
              : null;
        if (title) {
          map.set(String(child.key), title);
        }
      }
    }
    return map;
  }, [menuItems]);

  const currentPageLabel =
    menuLabels.get(selectedKeys[0] ?? "") ?? "Financeiro";

  const onMenuClick: MenuProps["onClick"] = ({ key }) => {
    navigate(String(key));
    setMobileOpen(false);
    if (!isMobile) {
      setCollapsed(true);
    }
  };

  const accountMenuItems: MenuProps["items"] = [
    {
      key: "toggle-theme",
      icon: mode === "dark" ? <SunOutlined /> : <MoonOutlined />,
      label: mode === "dark" ? "Tema claro" : "Tema escuro",
    },
    ...(user?.role === "MASTER"
      ? [
          {
            key: "subscription",
            icon: <CreditCardOutlined />,
            label: "Assinatura",
          },
          {
            key: "settings",
            icon: <SettingOutlined />,
            label: "Configurações",
          },
        ]
      : []),
    {
      key: "support",
      icon: <CustomerServiceOutlined />,
      label: "Suporte",
    },
    ...(user?.isManager
      ? [{ key: "manager", icon: <CrownOutlined />, label: "Gestão" }]
      : []),
    {
      key: "change-password",
      icon: <LockOutlined />,
      label: "Mudar senha",
    },
    { type: "divider" as const },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Sair",
      danger: true,
    },
  ];

  const onAccountMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "toggle-theme") {
      toggleMode();
      return;
    }
    if (key === "subscription") {
      navigate("/assinatura");
      setMobileOpen(false);
      return;
    }
    if (key === "settings") {
      navigate("/configuracoes");
      setMobileOpen(false);
      return;
    }
    if (key === "support") {
      navigate("/suporte");
      setMobileOpen(false);
      return;
    }
    if (key === "manager") {
      navigate("/gestao");
      setMobileOpen(false);
      return;
    }
    if (key === "change-password") {
      message.info("Em breve: alteração de senha estará disponível.");
      return;
    }
    if (key === "logout") {
      logout();
      navigate("/login", { replace: true });
    }
  };

  const activeWsName = workspaces.find((w) => w.id === activeWorkspaceId)?.name;
  const sideCollapsed = !isMobile && collapsed;
  const roleLabel = user?.role === "MASTER" ? "Administrador" : "Cliente";

  const sideMenu = (
    <SideShell $collapsed={sideCollapsed}>
      {!isMobile && (
        <CollapseBar>
          <CollapseBtn
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            {!sideCollapsed ? "Recolher" : null}
          </CollapseBtn>
        </CollapseBar>
      )}

      <Brand $collapsed={sideCollapsed}>
        <BrandMark aria-hidden>F</BrandMark>
        {(!sideCollapsed || isMobile) && (
          <BrandText>
            <BrandTitle>Financeiro</BrandTitle>
            <BrandSub>Gestão do dia a dia</BrandSub>
          </BrandText>
        )}
        {isMobile && (
          <DrawerClose
            type="text"
            icon={<CloseOutlined />}
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            style={{ position: "absolute", top: 8, right: 8 }}
          />
        )}
      </Brand>

      {user?.role === "MASTER" && (!sideCollapsed || isMobile) && (
        <WorkspaceChip $collapsed={false}>
          <WorkspaceLabel>Espaço ativo</WorkspaceLabel>
          {isMobile ? (
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Selecionar espaço"
              size="small"
              style={{ width: "100%" }}
              options={workspaces.map((w) => ({ value: w.id, label: w.name }))}
              value={activeWorkspaceId ?? undefined}
              onChange={(v) => setActiveWorkspace(v ?? null)}
            />
          ) : (
            <WorkspaceName title={activeWsName ?? undefined}>
              {activeWsName ?? "Nenhum selecionado"}
            </WorkspaceName>
          )}
        </WorkspaceChip>
      )}
      {user?.role === "MASTER" && sideCollapsed && !isMobile && (
        <Tooltip
          title={activeWsName ?? "Nenhum espaço ativo"}
          placement="right"
        >
          <WorkspaceChip $collapsed>
            <AppstoreOutlined
              style={{ color: theme.colors.sidebarText, fontSize: 16 }}
            />
          </WorkspaceChip>
        </Tooltip>
      )}

      <NavScroll>
        <Menu
          className="side-nav-menu"
          theme="dark"
          mode="inline"
          inlineCollapsed={sideCollapsed}
          selectedKeys={selectedKeys.length ? selectedKeys : ["/dashboard"]}
          items={menuItems}
          onClick={onMenuClick}
        />
      </NavScroll>

      <SideFooter $collapsed={sideCollapsed}>
        <Dropdown
          menu={{ items: accountMenuItems, onClick: onAccountMenuClick }}
          trigger={["click"]}
          placement={sideCollapsed ? "topRight" : "topLeft"}
        >
          <UserCard
            type="button"
            $collapsed={sideCollapsed}
            aria-label="Conta do usuário"
          >
            <UserAvatar>
              <UserOutlined />
            </UserAvatar>
            {(!sideCollapsed || isMobile) && (
              <>
                <UserMeta>
                  <UserName title={user?.name}>
                    {user?.name?.split(" ")[0]}
                  </UserName>
                  <UserRole>
                    {roleLabel}
                    {user?.role === "MASTER" ? (
                      <Tag
                        color="processing"
                        style={{
                          marginInlineStart: 6,
                          fontSize: 10,
                          lineHeight: "16px",
                          paddingInline: 4,
                          border: "none",
                        }}
                      >
                        MASTER
                      </Tag>
                    ) : null}
                  </UserRole>
                </UserMeta>
                <DownOutlined
                  style={{
                    color: theme.colors.sidebarMuted,
                    fontSize: 10,
                    marginLeft: "auto",
                    flexShrink: 0,
                  }}
                />
              </>
            )}
          </UserCard>
        </Dropdown>
      </SideFooter>
    </SideShell>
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
            width={248}
            collapsedWidth={76}
            style={{
              background: theme.colors.sidebarBgDeep,
              overflow: "hidden",
              height: "100vh",
              position: "sticky",
              top: 0,
              left: 0,
            }}
          >
            {sideMenu}
          </Sider>
        ) : (
          <Drawer
            placement="left"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            size="min(290px, 85vw)"
            styles={{
              body: { padding: 0, height: "100%" },
              header: { display: "none" },
            }}
          >
            {sideMenu}
          </Drawer>
        )}
        <Layout
          style={{
            minWidth: 0,
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <AppHeader $mobile={isMobile}>
            {isMobile ? (
              <>
                <HeaderSide style={{ flex: 1, minWidth: 0 }}>
                  <Button
                    type="text"
                    icon={<MenuOutlined />}
                    onClick={() => setMobileOpen(true)}
                    aria-label="Abrir menu"
                  />
                  <HeaderTitle>
                    <HeaderTitleMain>{currentPageLabel}</HeaderTitleMain>
                    {user?.role === "MASTER" ? (
                      <HeaderTitleSub>
                        {activeWsName ?? "Nenhum espaço ativo"}
                      </HeaderTitleSub>
                    ) : null}
                  </HeaderTitle>
                </HeaderSide>
                <HeaderSide style={{ flexShrink: 0 }}>
                  <InsuranceAlertsBell />
                  <BillsAlertsBell />
                  <Dropdown
                    menu={{
                      items: accountMenuItems,
                      onClick: onAccountMenuClick,
                    }}
                    trigger={["click"]}
                  >
                    <Button
                      type="text"
                      icon={<UserOutlined />}
                      aria-label="Conta do usuário"
                    />
                  </Dropdown>
                </HeaderSide>
              </>
            ) : (
              <>
                <Space wrap style={{ flex: 1, minWidth: 0 }} size="small">
                  {user?.role === "MASTER" && (
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder="Espaço ativo"
                      style={{ minWidth: 220, maxWidth: 320 }}
                      options={workspaces.map((w) => ({
                        value: w.id,
                        label: w.name,
                      }))}
                      value={activeWorkspaceId ?? undefined}
                      onChange={(v) => setActiveWorkspace(v ?? null)}
                    />
                  )}
                  {user?.role === "MASTER" && activeWsName ? (
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      Trabalhando em <strong>{activeWsName}</strong>
                    </Typography.Text>
                  ) : null}
                </Space>
                <Space size="small" style={{ flexShrink: 0 }}>
                  <Tooltip
                    title={mode === "dark" ? "Tema claro" : "Tema escuro"}
                  >
                    <Button
                      type="text"
                      aria-label={
                        mode === "dark"
                          ? "Ativar tema claro"
                          : "Ativar tema escuro"
                      }
                      icon={
                        mode === "dark" ? <SunOutlined /> : <MoonOutlined />
                      }
                      onClick={() => toggleMode()}
                    />
                  </Tooltip>
                  <InsuranceAlertsBell />
                  <BillsAlertsBell />
                  <UserEmail type="secondary">{user?.email}</UserEmail>
                  <Dropdown
                    menu={{
                      items: accountMenuItems,
                      onClick: onAccountMenuClick,
                    }}
                  >
                    <Button type="primary" ghost>
                      {user?.name?.split(" ")[0] ?? "Conta"}
                    </Button>
                  </Dropdown>
                </Space>
              </>
            )}
          </AppHeader>
          <LicenseBanner />
          <ContentWrap>
            <Outlet />
          </ContentWrap>
          <FooterStripe>
            <AppFooter />
          </FooterStripe>
        </Layout>
      </Shell>
      <DailyMotivationModal />
      <WorkspacePickerModal />
    </>
  );
}
